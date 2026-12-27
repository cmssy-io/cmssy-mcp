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
  visibility: "private" | "public";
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
  let visibility: ResolvedUpload["visibility"];
  try {
    assertUnchanged(await probe.stat(), info);
    const header = Buffer.alloc(Math.min(info.size, HEADER_SIZE));
    const { bytesRead } = await probe.read(header, 0, header.length, 0);
    if (bytesRead !== header.length) throw new Error("Incomplete file header");
    visibility = uploadVisibility(mimeType, header, []);
  } finally {
    await probe.close();
  }
  return {
    visibility,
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

const HEADER_SIZE = 4096;

// Only auto-publish when the declared type and a known file signature agree.
// Unknown formats can still be uploaded privately.
function matchesMediaHeader(mime: string, header: Buffer): boolean {
  const magic = header.subarray(0, 16).toString("hex");
  const tag = (offset: number, value: string) =>
    header.toString("latin1", offset, offset + value.length) === value;
  switch (mime) {
    case "image/png": return magic === "89504e470d0a1a0a0000000d49484452";
    case "image/jpeg": return magic.startsWith("ffd8ff");
    case "image/gif": return tag(0, "GIF87a") || tag(0, "GIF89a");
    case "image/webp": return tag(0, "RIFF") && tag(8, "WEBPVP8");
    case "image/avif": return tag(4, "ftypavif") || tag(4, "ftypavis");
    case "image/x-icon": return magic.startsWith("00000100") && header.length >= 22 && header.readUInt16LE(4) > 0;
    case "video/mp4": return tag(4, "ftyp") && /^(isom|iso[2-9]|mp4[12]|avc1|M4V )$/.test(header.toString("latin1", 8, 12));
    case "video/quicktime": return tag(4, "ftypqt  ") || tag(4, "moov") || tag(4, "mdat");
    case "video/webm": return magic.startsWith("1a45dfa3") && header.includes("webm");
    case "audio/mpeg": return (header.length >= 10 && tag(0, "ID3") && header[3] >= 2 && header[3] <= 4) ||
      (header.length >= 4 && header[0] === 0xff && (header[1] & 0xe6) === 0xe2);
    case "audio/ogg": return tag(0, "OggS");
    case "audio/wav": return tag(0, "RIFF") && tag(8, "WAVE");
    default: return false;
  }
}

function uploadVisibility(
  mimeType: string,
  bytes: Buffer,
  names: string[],
): ResolvedUpload["visibility"] {
  if (mediaTypeFromMime(mimeType) === "document") return "private";
  const documentName = names.some((name) => {
    const mime = mimeFromFilename(name.trim());
    return mime && mediaTypeFromMime(mime) === "document";
  });
  const header = bytes.subarray(0, HEADER_SIZE);
  const prefix = header.subarray(0, 8).toString("hex");
  const matches = matchesMediaHeader(mimeType, header);
  // A PDF can follow a preamble, even one resembling a media signature.
  // Distinguish PDF structure from a literal "%PDF-" in media metadata.
  const pdfOffset = header.indexOf("%PDF-");
  const pdf = pdfOffset >= 0 && (
    !matches ||
    /(?:%PDF-\d\.\d[ \t]*[\r\n]|\bendobj\b|%%EOF)/.test(header.toString("latin1", pdfOffset))
  );
  if (
    documentName ||
    pdf ||
    prefix === "d0cf11e0a1b11ae1" || // Word and Excel binary formats
    prefix.startsWith("504b0304") // ZIP, including DOCX and XLSX
  ) {
    throw new Error(
      "Document content or filename conflicts with the media type. Supply a matching document type and filename.",
    );
  }
  return matches ? "public" : "private";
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
  return {
    visibility: uploadVisibility(mimeType, bytes, []),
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
  const visibility = uploadVisibility(mimeType, bytes, names);
  return { bytes, filename, mimeType, visibility };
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
