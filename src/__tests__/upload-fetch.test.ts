import type { LookupAddress } from "node:dns";
import { createServer } from "node:http";
import type { AddressInfo, LookupFunction } from "node:net";
import { Agent } from "undici";
import { describe, expect, it, vi } from "vitest";
import {
  MAX_UPLOAD_REDIRECTS,
  UploadUrlRefusedError,
  assertFetchableUrl,
  createGuardedDispatcher,
  guardedFetch,
  guardedLookup,
  isBlockedAddress,
  type AddressResolver,
} from "../upload-fetch.js";

describe("isBlockedAddress (CMS-2341)", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "240.0.0.1",
    "192.0.0.8",
    "192.0.2.1",
    "198.51.100.1",
    "203.0.113.1",
    "198.18.0.1",
    "198.19.255.1",
    "::7f00:1",
    "::ffff:0:7f00:1",
    "64:ff9b::c0a8:101",
    "64:ff9b:1::1",
    "2002:7f00:1::1",
    "fec0::1",
    "::1",
    "::",
    "fd00::1",
    "fc00::1",
    "fe80::1",
    "febf::1",
    "::ffff:127.0.0.1",
    "::ffff:a9fe:a9fe",
    "[::1]",
    "not-an-ip",
  ])("refuses %s", (address) => {
    expect(isBlockedAddress(address)).toBe(true);
  });

  it.each(["93.184.216.34", "172.32.0.1", "100.128.0.1", "198.20.0.1", "2606:4700::1", "::ffff:5db8:d822"])(
    "allows %s",
    (address) => {
      expect(isBlockedAddress(address)).toBe(false);
    },
  );
});

describe("assertFetchableUrl (CMS-2341)", () => {
  it.each([
    ["file:///etc/passwd", "only http and https"],
    ["ftp://example.com/a.png", "only http and https"],
    ["http://localhost:3000/a.png", "a local host name"],
    ["http://app.localhost/a.png", "a local host name"],
    ["http://printer.local/a.png", "a local host name"],
    ["http://metadata.google.internal/a", "a local host name"],
    ["http://localhost./a.png", "a local host name"],
    ["http://127.0.0.1/a.png", "private"],
    ["http://[::1]/a.png", "private"],
    ["http://10.0.0.5/a.png", "private"],
    ["not a url", "not a valid URL"],
  ])("refuses %s", (url, reason) => {
    expect(() => assertFetchableUrl(url)).toThrow(reason);
  });

  it("accepts a public https url", () => {
    expect(assertFetchableUrl("https://example.com/a.png").hostname).toBe(
      "example.com",
    );
  });
});

function resolverTo(addresses: LookupAddress[]): AddressResolver {
  return (_host, callback) => callback(null, addresses);
}

function lookupThrough(resolve: AddressResolver, all = false) {
  return new Promise<{ err: Error | null; address: unknown; family?: number }>(
    (done) =>
      guardedLookup(resolve)("example.com", { all }, (err, address, family) =>
        done({ err, address, family }),
      ),
  );
}

describe("guardedLookup (CMS-2341)", () => {
  it("connects to a public address", async () => {
    const result = await lookupThrough(
      resolverTo([{ address: "93.184.216.34", family: 4 }]),
    );

    expect(result).toEqual({ err: null, address: "93.184.216.34", family: 4 });
  });

  it("refuses a name that resolves to a private address, at connect time", async () => {
    const result = await lookupThrough(
      resolverTo([
        { address: "93.184.216.34", family: 4 },
        { address: "10.0.0.7", family: 4 },
      ]),
    );

    expect(result.err?.message).toContain("10.0.0.7");
  });

  it("refuses a name that resolves to nothing", async () => {
    const result = await lookupThrough(resolverTo([]));

    expect(result.err?.message).toContain("Refusing to fetch");
  });

  it("passes a resolver error on", async () => {
    const failure = Object.assign(new Error("ENOTFOUND"), { code: "ENOTFOUND" });
    const result = await lookupThrough((_host, callback) => callback(failure, []));

    expect(result.err).toBe(failure);
  });

  it("answers every address when asked for all", async () => {
    const addresses = [
      { address: "93.184.216.34", family: 4 },
      { address: "2606:4700::1", family: 6 },
    ];
    const result = await lookupThrough(resolverTo(addresses), true);

    expect(result).toMatchObject({ err: null, address: addresses });
  });
});

function redirectTo(location: string): Response {
  return new Response(null, { status: 302, headers: { location } });
}

describe("guardedFetch (CMS-2341)", () => {
  it("follows a redirect to a public address itself", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(redirectTo("/b.png"))
      .mockResolvedValueOnce(new Response("png"));

    const response = await guardedFetch("https://example.com/a.png", fetchImpl);

    expect(await response.text()).toBe("png");
    expect(fetchImpl).toHaveBeenLastCalledWith(
      "https://example.com/b.png",
      expect.objectContaining({ redirect: "manual" }),
    );
  });

  it("refuses a redirect to a private address", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(redirectTo("http://169.254.169.254/latest"));

    await expect(
      guardedFetch("https://example.com/a.png", fetchImpl),
    ).rejects.toThrow("private");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("stops after too many redirects", async () => {
    const fetchImpl = vi.fn(async () => redirectTo("/again"));

    await expect(
      guardedFetch("https://example.com/a.png", fetchImpl),
    ).rejects.toThrow("redirects");
    expect(fetchImpl).toHaveBeenCalledTimes(MAX_UPLOAD_REDIRECTS + 1);
  });

  it("hands back a 3xx without a location as it is", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 304 }));

    expect((await guardedFetch("https://example.com/a.png", fetchImpl)).status).toBe(304);
  });
});

describe("the guarded dispatcher, against a real connection (CMS-2341)", () => {
  async function localServer() {
    const hits: string[] = [];
    const server = createServer((req, res) => {
      hits.push(req.url ?? "");
      res.end("png");
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const { port } = server.address() as AddressInfo;
    return { hits, port, close: () => new Promise((done) => server.close(done)) };
  }

  it("refuses a public-looking name that resolves to loopback, and the server never sees the request", async () => {
    const { hits, port, close } = await localServer();
    const dispatcher = createGuardedDispatcher(
      resolverTo([{ address: "127.0.0.1", family: 4 }]),
    );

    try {
      await expect(
        guardedFetch(`http://uploads.example.com:${port}/a.png`, undefined, dispatcher),
      ).rejects.toBeInstanceOf(UploadUrlRefusedError);
      expect(hits).toEqual([]);
    } finally {
      await dispatcher.close();
      await close();
    }
  });

  it("reaches the same server through an unguarded agent, so the refusal above is the guard's", async () => {
    const { hits, port, close } = await localServer();
    const unguarded = new Agent({
      connect: {
        lookup: ((_host, options, callback) =>
          options.all
            ? callback(null, [{ address: "127.0.0.1", family: 4 }])
            : callback(null, "127.0.0.1", 4)) as LookupFunction,
      },
    });

    try {
      const response = await guardedFetch(
        `http://uploads.example.com:${port}/a.png`,
        undefined,
        unguarded,
      );
      expect(await response.text()).toBe("png");
      expect(hits).toEqual(["/a.png"]);
    } finally {
      await unguarded.close();
      await close();
    }
  });
});
