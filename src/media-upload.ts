import { constants, type Stats } from "node:fs";
import { open, realpath, stat } from "node:fs/promises";
import { basename } from "node:path";
import { unescape as decodePath } from "node:querystring";
import type { MediaUploadInput } from "@cmssy/ai-tools";
import { guardedFetch } from "./upload-fetch.js";

// Only URL and base64 inputs are buffered. Direct uploads use the plan limit.
export const MAX_UPLOAD_SIZE = 50 * 1024 * 1024;
export const MAX_UPLOAD_SIZE_MB = MAX_UPLOAD_SIZE / (1024 * 1024);

const MIME_BY_EXTENSION: Record<string, string> = {
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  ico: "image/x-icon",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export function mimeFromFilename(filename: string): string | undefined {
  const extension = filename.split(".").pop()?.toLowerCase();
  return extension && Object.hasOwn(MIME_BY_EXTENSION, extension)
    ? MIME_BY_EXTENSION[extension]
    : undefined;
}

export function mediaTypeFromMime(
  mimeType: string,
): "image" | "video" | "audio" | "document" {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  return "document";
}

export interface StreamedFile {
  byteLength: number;
  stream(): { body: ReadableStream<Uint8Array>; close(): Promise<void> };
}

export interface ResolvedUpload {
  bytes: Buffer | StreamedFile;
  filename: string;
  mimeType: string;
}

function assertSize(bytes: Buffer, source: string): void {
  if (bytes.byteLength === 0) {
    throw new Error(`${source} is empty`);
  }
  if (bytes.byteLength > MAX_UPLOAD_SIZE) {
    throw new Error(
      `${source} is ${Math.round(bytes.byteLength / (1024 * 1024))}MB - the upload limit is ${MAX_UPLOAD_SIZE_MB}MB`,
    );
  }
}

async function resolveFromFile(
  filePath: string,
  filenameOverride?: string,
): Promise<ResolvedUpload> {
  const mimeType = mimeFromFilename(basename(filePath));
  if (!mimeType) {
    throw new Error(
      `Cannot infer a mime type for "${filePath}" - only image, video, audio and document files with a known extension can be uploaded`,
    );
  }
  const filename = filenameOverride ?? basename(filePath);
  if (mimeFromFilename(filename) !== mimeType) {
    throw new Error(
      `The filename "${filename}" changes the type of "${filePath}" - keep its extension`,
    );
  }
  let target: string;
  try {
    target = await realpath(filePath);
  } catch (err) {
    throw new Error(
      `Cannot read file "${filePath}": ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  if (mimeFromFilename(basename(target)) !== mimeType) {
    throw new Error(
      `"${filePath}" links to "${target}", which is not a file of the same type`,
    );
  }
  const info = await stat(target);
  if (!info.isFile()) throw new Error("Expected a regular file");
  if (!info.size) throw new Error(`File "${filePath}" is empty`);
  if (info.size > 2147483647)
    throw new Error("File exceeds the upload size supported by the API");
  // Check read permission before the API reserves the organization's quota.
  const probe = await open(target, READ_FLAGS);
  try {
    assertUnchanged(await probe.stat(), info);
  } finally {
    await probe.close();
  }
  return {
    bytes: {
      byteLength: info.size,
      stream: () => fileStream(target, info),
    },
    filename,
    mimeType,
  };
}

const READ_FLAGS =
  constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

function assertUnchanged(current: Stats, expected: Stats) {
  if (
    current.ino !== expected.ino ||
    current.dev !== expected.dev ||
    current.size !== expected.size ||
    current.mtimeMs !== expected.mtimeMs ||
    current.ctimeMs !== expected.ctimeMs
  ) {
    throw new Error("File changed after upload preparation");
  }
}

function fileStream(path: string, info: Stats) {
  const chunks = readChunks(path, info);
  const close = async () => {
    await chunks.return(undefined);
  };
  const body = new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        const chunk = await chunks.next();
        if (chunk.done) controller.close();
        else controller.enqueue(chunk.value);
      },
      cancel: close,
    },
    { highWaterMark: 0 },
  );
  return { body, close };
}

// A retry must read the same file from byte zero, even after a partial send.
async function* readChunks(path: string, expected: Stats) {
  const file = await open(path, READ_FLAGS);
  try {
    assertUnchanged(await file.stat(), expected);
    let remaining = expected.size;
    while (remaining > 0) {
      const buffer = Buffer.allocUnsafe(Math.min(256 * 1024, remaining));
      const { bytesRead } = await file.read(buffer);
      if (!bytesRead) throw new Error("Unexpected end of file");
      remaining -= bytesRead;
      // Withhold the final chunk until the complete read has been verified.
      if (remaining === 0) assertUnchanged(await file.stat(), expected);
      yield buffer.subarray(0, bytesRead);
    }
  } finally {
    await file.close();
  }
}

function tooLarge(source: string): Error {
  return new Error(
    `${source} exceeds the upload limit of ${MAX_UPLOAD_SIZE_MB}MB`,
  );
}

async function readCapped(response: Response, source: string): Promise<Buffer> {
  const declared = Number(response.headers.get("content-length"));
  if (declared > MAX_UPLOAD_SIZE) throw tooLarge(source);
  if (!response.body) return Buffer.alloc(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_UPLOAD_SIZE) {
      await reader.cancel();
      throw tooLarge(source);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

// A remote Content-Type can lie. Reject conflicting document signals
// before requesting a public upload, even after a redirect or rename.
function rejectDisguisedDocument(
  mimeType: string,
  bytes: Buffer,
  names: string[],
): void {
  if (mediaTypeFromMime(mimeType) === "document") return;
  const documentName = names.some((name) => {
    const mime = mimeFromFilename(name.trim());
    return mime && mediaTypeFromMime(mime) === "document";
  });
  const prefix = bytes.subarray(0, 8).toString("hex");
  if (
    documentName ||
    bytes.subarray(0, 1024).toString("utf8").trimStart().startsWith("%PDF-") ||
    prefix === "d0cf11e0a1b11ae1" || // Word and Excel binary formats
    prefix.startsWith("504b0304") // ZIP, including DOCX and XLSX
  ) {
    throw new Error(
      "Document content or filename conflicts with the media type. Supply a matching document type and filename.",
    );
  }
}

function resolveEmbeddedFile(url: string, filename?: string): ResolvedUpload {
  const header = /^data:([^;,]{1,128});base64,/i.exec(url);
  const mimeType = header?.[1]?.toLowerCase();
  const extension = Object.keys(MIME_BY_EXTENSION).find(
    (key) => MIME_BY_EXTENSION[key] === mimeType,
  );
  if (!header || !mimeType || !extension || mimeType === "image/svg+xml") {
    throw new Error("Invalid embedded file format");
  }
  if (filename && mimeFromFilename(filename) !== mimeType) {
    throw new Error("Filename extension must match the embedded file type");
  }
  const maxEncodedLength = 4 * Math.ceil(MAX_UPLOAD_SIZE / 3);
  let payload = url.slice(header[0].length);
  // Escapes count towards the transport limit, before decoding allocates a copy.
  if (payload.length > maxEncodedLength) throw tooLarge("Embedded file");
  if (payload.includes("%")) {
    try {
      payload = decodeURIComponent(payload);
    } catch {
      throw new Error("Invalid embedded file encoding");
    }
  }
  const bytes = Buffer.from(payload, "base64");
  if (bytes.toString("base64") !== payload) {
    throw new Error("Invalid embedded file encoding");
  }
  assertSize(bytes, "Embedded file");
  rejectDisguisedDocument(mimeType, bytes, []);
  return {
    bytes,
    filename: filename || `upload.${extension}`,
    mimeType,
  };
}

async function resolveFromUrl(
  url: string,
  filenameOverride: string | undefined,
  fetchUrl: FetchUrl,
): Promise<ResolvedUpload> {
  const response = await fetchUrl(url);
  if (!response.ok) {
    throw new Error(`Fetching "${url}" failed with HTTP ${response.status}`);
  }
  const bytes = await readCapped(response, `Content of "${url}"`);
  assertSize(bytes, `Content of "${url}"`);
  const filename =
    filenameOverride || basename(new URL(url).pathname) || "download";
  const headerMime = response.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  const mimeType =
    headerMime && headerMime !== "application/octet-stream"
      ? headerMime
      : mimeFromFilename(filename);
  if (!mimeType) {
    throw new Error(
      `Cannot determine the mime type of "${url}" - pass a filename with a known extension`,
    );
  }
  // Decode encoded extensions even when another segment contains a literal %.
  const names = [filename, decodePath(new URL(url).pathname)];
  if (response.url) names.push(decodePath(new URL(response.url).pathname));
  rejectDisguisedDocument(mimeType, bytes, names);
  return { bytes, filename, mimeType };
}

export type FetchUrl = (url: string) => Promise<Response>;

export interface UploadSourcePolicy {
  allowFilePath: boolean;
  fetchUrl: FetchUrl;
}

export const LOCAL_UPLOAD_POLICY: UploadSourcePolicy = {
  allowFilePath: true,
  fetchUrl: (url) => guardedFetch(url),
};

export async function resolveUploadSource(
  input: MediaUploadInput,
  policy: UploadSourcePolicy = LOCAL_UPLOAD_POLICY,
): Promise<ResolvedUpload> {
  if (input.filePath) {
    if (!policy.allowFilePath) {
      throw new Error(
        "This server cannot read local files - pass a public url instead",
      );
    }
    return resolveFromFile(input.filePath, input.filename);
  }
  if (input.url) {
    if (/^data:/i.test(input.url)) {
      return resolveEmbeddedFile(input.url, input.filename);
    }
    return resolveFromUrl(input.url, input.filename, policy.fetchUrl);
  }
  throw new Error("Provide exactly one of filePath or url");
}
