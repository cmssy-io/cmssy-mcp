import { rm, mkdtemp, symlink, truncate, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const { openSpy } = vi.hoisted(() => ({ openSpy: vi.fn() }));
const { undiciFetch } = vi.hoisted(() => ({ undiciFetch: vi.fn() }));

vi.mock("undici", async (importOriginal) => ({
  ...(await importOriginal<typeof import("undici")>()),
  fetch: undiciFetch,
}));

vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  openSpy.mockImplementation(actual.open);
  return { ...actual, open: openSpy };
});
import {
  mediaTypeFromMime,
  mimeFromFilename,
  resolveUploadSource,
} from "../media-upload.js";
import { putObject } from "../put-object.js";
import { UploadUrlRefusedError } from "../upload-fetch.js";

function fetchResponding(init: {
  ok?: boolean;
  status?: number;
  contentType?: string | null;
  body?: Uint8Array;
}) {
  const body = init.body ?? new TextEncoder().encode("<svg/>");
  const status = init.status ?? (init.ok === false ? 404 : 200);
  return vi.fn().mockResolvedValue(
    new Response(body, {
      status,
      headers:
        init.contentType === null ? {} : { "content-type": init.contentType! },
    }),
  );
}

describe("mimeFromFilename", () => {
  it("maps known extensions case-insensitively", () => {
    expect(mimeFromFilename("logo.SVG")).toBe("image/svg+xml");
    expect(mimeFromFilename("doc.pdf")).toBe("application/pdf");
  });

  it("returns undefined for unknown extensions", () => {
    expect(mimeFromFilename("archive.tar.zst")).toBeUndefined();
  });
});

describe("mediaTypeFromMime", () => {
  it("buckets mime types like the backend", () => {
    expect(mediaTypeFromMime("image/png")).toBe("image");
    expect(mediaTypeFromMime("video/mp4")).toBe("video");
    expect(mediaTypeFromMime("audio/ogg")).toBe("audio");
    expect(mediaTypeFromMime("application/pdf")).toBe("document");
  });
});

describe("resolveUploadSource - filePath", () => {
  it("reads the file and infers mime from the name", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "mark.svg");
    await writeFile(filePath, "<svg/>");

    const result = await resolveUploadSource({ filePath });

    expect(result.filename).toBe("mark.svg");
    expect(result.mimeType).toBe("image/svg+xml");
    if (Buffer.isBuffer(result.bytes)) throw Error("not streamed");
    expect(await new Response(result.bytes.stream().body).text()).toBe("<svg/>");
  });

  it("inspects local bytes before authorizing a renamed document", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "cover.png");
    try {
      await writeFile(filePath, "%export\n%PDF-1.4");
      await expect(resolveUploadSource({ filePath })).rejects.toThrow(/document/i);
      await writeFile(filePath, "opaque");
      expect(await resolveUploadSource({ filePath })).toMatchObject({ visibility: "private" });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("lets the filename rename the file, keeping its type", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "IMG_0001.jpg");
    await writeFile(filePath, "data");

    const result = await resolveUploadSource({
      filePath,
      filename: "hero.jpeg",
    });

    expect(result.filename).toBe("hero.jpeg");
    expect(result.mimeType).toBe("image/jpeg");
  });

  it("refuses a filename that would turn another file into media (CMS-2341)", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "download.bin");
    await writeFile(filePath, "data");

    await expect(
      resolveUploadSource({ filePath, filename: "photo.png" }),
    ).rejects.toThrow("Cannot infer a mime type");
  });

  it("refuses a filename that changes the media type (CMS-2341)", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "notes.pdf");
    await writeFile(filePath, "data");

    await expect(
      resolveUploadSource({ filePath, filename: "notes.png" }),
    ).rejects.toThrow("changes the type");
  });

  it("refuses a media-named link to a file of another type (CMS-2341)", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    await writeFile(join(dir, "id_rsa"), "-----BEGIN OPENSSH PRIVATE KEY-----");
    await symlink(join(dir, "id_rsa"), join(dir, "cat.png"));

    await expect(
      resolveUploadSource({ filePath: join(dir, "cat.png") }),
    ).rejects.toThrow("not a file of the same type");
  });

  it("follows a link to a file of the same type", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    await writeFile(join(dir, "original.png"), "png-bytes");
    await symlink(join(dir, "original.png"), join(dir, "alias.png"));

    const result = await resolveUploadSource({
      filePath: join(dir, "alias.png"),
    });

    if (Buffer.isBuffer(result.bytes)) throw Error("not streamed");
    expect(await new Response(result.bytes.stream().body).text()).toBe("png-bytes");
  });

  it("streams a file above 50 MiB with a fresh body for each PUT attempt", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "big.pdf");
    const size = 51 * 1024 * 1024;
    try {
      await writeFile(filePath, "%PDF");
      await truncate(filePath, size);
      const file = await resolveUploadSource({ filePath });
      const totals: number[] = [];
      const send = async (_url: unknown, init?: RequestInit) => {
        expect(new Headers(init?.headers).get("Content-Length")).toBe(
          String(size),
        );
        const body = init?.body;
        if (!(body instanceof ReadableStream)) throw Error("not streamed");
        let total = 0;
        const reader = body.getReader();
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          if (!total)
            expect(Buffer.from(chunk.value).subarray(0, 4).toString()).toBe(
              "%PDF",
            );
          total += chunk.value.length;
          if (!totals.length) {
            await reader.cancel();
            break;
          }
        }
        totals.push(total);
        return new Response(null, { status: totals.length === 1 ? 503 : 200 });
      };
      await putObject(
        "https://storage.example/put",
        file.bytes,
        file.mimeType,
        send,
      );
      expect(totals[0]).toBeLessThan(size);
      expect(totals[1]).toBe(size);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("refuses an oversize file from its size, before reading it", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "huge.mov");
    await writeFile(filePath, "");
    await truncate(filePath, 2147483648);
    openSpy.mockClear();

    await expect(resolveUploadSource({ filePath })).rejects.toThrow(
      "exceeds the upload size supported by the API",
    );
    expect(openSpy).not.toHaveBeenCalled();
  });

  it("refuses a file without a media extension before reading it (CMS-2341)", async () => {
    await expect(
      resolveUploadSource({
        filePath: "/nope/.ssh/id_rsa",
        filename: "key.png",
      }),
    ).rejects.toThrow("Cannot infer a mime type");
  });

  it("fails loudly on a missing file", async () => {
    await expect(
      resolveUploadSource({ filePath: "/nope/missing.png" }),
    ).rejects.toThrow('Cannot read file "/nope/missing.png"');
  });

  it("rejects an empty file", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "empty.png");
    await writeFile(filePath, "");

    await expect(resolveUploadSource({ filePath })).rejects.toThrow("is empty");
  });

  it("rejects an unknown extension", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "blob.weird");
    await writeFile(filePath, "data");

    await expect(resolveUploadSource({ filePath })).rejects.toThrow(
      "Cannot infer a mime type",
    );
  });
});

describe("resolveUploadSource - url", () => {
  afterEach(() => {
    undiciFetch.mockReset();
  });

  it("fetches the url and uses the content-type header", async () => {
    undiciFetch.mockImplementation(fetchResponding({ contentType: "image/svg+xml" }));

    const result = await resolveUploadSource({
      url: "https://example.com/brand/logo.svg?v=2",
    });

    expect(result.filename).toBe("logo.svg");
    expect(result.mimeType).toBe("image/svg+xml");
  });

  it("lowercases the content-type header, which the backend accepts only in lowercase", async () => {
    undiciFetch.mockImplementation(
      fetchResponding({ contentType: "Image/JPEG; charset=binary" }),
    );

    const result = await resolveUploadSource({
      url: "https://example.com/photo.jpg",
    });

    expect(result.mimeType).toBe("image/jpeg");
  });

  it("falls back to extension inference on an upper-case octet-stream", async () => {
    undiciFetch.mockImplementation(
      fetchResponding({ contentType: "Application/Octet-Stream" }),
    );

    const result = await resolveUploadSource({
      url: "https://example.com/logo.svg",
    });

    expect(result.mimeType).toBe("image/svg+xml");
  });

  it("falls back to extension inference on octet-stream", async () => {
    undiciFetch.mockImplementation(
      fetchResponding({ contentType: "application/octet-stream" }),
    );

    const result = await resolveUploadSource({
      url: "https://example.com/logo.svg",
    });

    expect(result.mimeType).toBe("image/svg+xml");
  });

  it("refuses a private address without fetching it (CMS-2341)", async () => {
    const fetchSpy = fetchResponding({ contentType: "image/png" });
    undiciFetch.mockImplementation(fetchSpy);

    await expect(
      resolveUploadSource({ url: "http://169.254.169.254/latest/meta-data" }),
    ).rejects.toThrow("Refusing to fetch");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("names the refusal when the connection is refused for its resolved address (CMS-2341)", async () => {
    const refusal = new UploadUrlRefusedError(
      "uploads.example.com",
      "it resolves to 10.0.0.1",
    );
    undiciFetch.mockRejectedValue(
      new TypeError("fetch failed", { cause: refusal }),
    );

    await expect(
      resolveUploadSource({ url: "https://uploads.example.com/a.png" }),
    ).rejects.toBe(refusal);
  });

  it("passes other network errors on as they are", async () => {
    const failure = new TypeError("fetch failed", {
      cause: new Error("ECONNRESET"),
    });
    undiciFetch.mockRejectedValue(failure);

    await expect(
      resolveUploadSource({ url: "https://example.com/a.png" }),
    ).rejects.toBe(failure);
  });

  it("fetches through the guarded dispatcher without following redirects itself (CMS-2341)", async () => {
    const fetchSpy = fetchResponding({ contentType: "image/png" });
    undiciFetch.mockImplementation(fetchSpy);

    await resolveUploadSource({ url: "https://example.com/a.png" });

    expect(fetchSpy).toHaveBeenCalledWith(
      "https://example.com/a.png",
      expect.objectContaining({
        redirect: "manual",
        dispatcher: expect.anything(),
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it("fails loudly on a non-2xx response", async () => {
    undiciFetch.mockImplementation(fetchResponding({ ok: false, status: 404 }));

    await expect(
      resolveUploadSource({ url: "https://example.com/missing.png" }),
    ).rejects.toThrow("HTTP 404");
  });
});

describe("resolveUploadSource - hosted policy (CMS-2095)", () => {
  afterEach(() => {
    undiciFetch.mockReset();
  });

  it("refuses a filePath when the policy forbids local files, even for a file that exists", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
    const filePath = join(dir, "logo.png");
    await writeFile(filePath, "png-bytes");
    const fetchUrl = vi.fn();

    await expect(
      resolveUploadSource({ filePath }, { allowFilePath: false, fetchUrl }),
    ).rejects.toThrow("cannot read local files");
    await expect(
      resolveUploadSource({ filePath }, { allowFilePath: true, fetchUrl }),
    ).resolves.toMatchObject({ filename: "logo.png" });
    expect(fetchUrl).not.toHaveBeenCalled();
  });

  it("fetches a url through the policy's fetch, not the default one", async () => {
    const fetchUrl = vi.fn(() => Promise.reject(new Error("blocked by host")));

    await expect(
      resolveUploadSource(
        { url: "http://10.0.0.1/a.png" },
        { allowFilePath: false, fetchUrl },
      ),
    ).rejects.toThrow("blocked by host");
    expect(fetchUrl).toHaveBeenCalledWith("http://10.0.0.1/a.png");
    expect(undiciFetch).not.toHaveBeenCalled();
  });
});

describe("resolveUploadSource - size cap while reading (CMS-2095)", () => {
  const limit = 50 * 1024 * 1024;

  it("refuses a declared content-length over the limit without reading the body", async () => {
    const pull = vi.fn();
    const response = new Response(new ReadableStream({ pull }, { highWaterMark: 0 }), {
      headers: { "content-length": String(limit + 1) },
    });

    await expect(
      resolveUploadSource(
        { url: "https://example.com/huge.bin" },
        { allowFilePath: false, fetchUrl: () => Promise.resolve(response) },
      ),
    ).rejects.toThrow("exceeds the upload limit");
    expect(pull).not.toHaveBeenCalled();
  });

  it("stops reading an undeclared stream as soon as it passes the limit", async () => {
    const chunk = new Uint8Array(8 * 1024 * 1024);
    let served = 0;
    const response = new Response(
      new ReadableStream({
        pull(controller) {
          served += chunk.byteLength;
          controller.enqueue(chunk);
        },
      }),
    );

    await expect(
      resolveUploadSource(
        { url: "https://example.com/endless.bin" },
        { allowFilePath: false, fetchUrl: () => Promise.resolve(response) },
      ),
    ).rejects.toThrow("exceeds the upload limit");
    expect(served).toBeLessThanOrEqual(limit + 2 * chunk.byteLength);
  });
});

describe("embedded files", () => {
  it.each(["%export\n", "GIF89a"])(
    "refuses embedded PDFs even with a %s prefix",
    async (prefix) => {
      const payload = Buffer.from(prefix + "%PDF-1.4\n1 0 obj\n<< >>\nendobj\n%%EOF").toString("base64");
      const url = `data:image/gif;base64,${payload}`;
      await expect(resolveUploadSource({ url })).rejects.toThrow(/document/i);
    },
  );

  it("keeps a mismatched media signature private", async () => {
    const url = "data:image/png;base64,R0lGODlh";
    expect(await resolveUploadSource({ url })).toMatchObject({ visibility: "private" });
  });

  it("decodes a WebP for Media without fetching or using its payload as a name", async () => {
    const fetchUrl = vi.fn();
    const result = await resolveUploadSource(
      { url: "data:image/webp;base64,UklGRg==" },
      { allowFilePath: false, fetchUrl },
    );
    expect(result).toEqual({
      filename: "upload.webp",
      mimeType: "image/webp",
      bytes: Buffer.from("RIFF"),
      visibility: "private",
    });
    expect(fetchUrl).not.toHaveBeenCalled();
  });

  it("decodes escaped base64 characters in a data URL", async () => {
    const result = await resolveUploadSource({
      url: "data:image/gif;base64,R0lGODlh%2F%2Bw%3D",
    });
    expect(result.bytes).toEqual(Buffer.from([71, 73, 70, 56, 57, 97, 255, 236]));
  });

  it("bounds the wire payload before attempting percent decoding", async () => {
    const maxLength = 4 * Math.ceil((50 * 1024 * 1024) / 3);
    const url = "data:image/png;base64," + "A".repeat(maxLength) + "%ZZ";
    await expect(resolveUploadSource({ url })).rejects.toThrow("exceeds the upload limit");
  });

  it("rejects a conflicting filename", async () => {
    await expect(
      resolveUploadSource({ url: "data:image/webp;base64,UklGRg==", filename: "post.pdf" }),
    ).rejects.toThrow("Filename extension");
  });

  it.each(["data:image/svg+xml;base64,AAAA", "data:image/png;base64,!?", "data:image/png;base64,%ZZ"])(
    "refuses invalid image input %s",
    async (url) => {
      await expect(resolveUploadSource({ url })).rejects.toThrow("Invalid embedded file");
    },
  );
});

it("refuses an unreadable local file before reserving storage", async () => {
  const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
  const filePath = join(dir, "unreadable.pdf");
  try {
    await writeFile(filePath, "%PDF");
    openSpy.mockRejectedValueOnce(new Error("EACCES"));
    await expect(resolveUploadSource({ filePath })).rejects.toThrow("EACCES");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("rejects a same-size in-place edit after the first read", async () => {
  const dir = await mkdtemp(join(tmpdir(), "cmssy-upload-"));
  const filePath = join(dir, "changing.pdf");
  try {
    await writeFile(filePath, Buffer.alloc(4 * 1024 * 1024));
    const { bytes } = await resolveUploadSource({ filePath });
    if (Buffer.isBuffer(bytes)) throw Error("not streamed");
    const reader = bytes.stream().body.getReader();
    expect((await reader.read()).done).toBe(false);
    await writeFile(filePath, Buffer.alloc(bytes.byteLength, 1));
    await expect(
      (async () => {
        while (!(await reader.read()).done) {
          /* consume the remaining body */
        }
      })(),
    ).rejects.toThrow("File changed");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
