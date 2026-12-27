import { z } from "zod";
import type { AiTool } from "@cmssy/ai-tools";
import type { CmssyApi } from "./graphql-client.js";
import { mediaTypeFromMime, mimeFromFilename } from "./media-upload.js";
import {
  AUTHORIZE_MEDIA_UPLOAD_MUTATION,
  REGISTER_MEDIA_UPLOAD_MUTATION,
} from "./queries.js";

const fileSchema = z.strictObject({
  filename: z
    .string()
    .trim()
    .min(1)
    .regex(/^[^/\\\p{Cc}]+$/u)
    .describe("File basename with its original extension"),
  size: z
    .number()
    .int()
    .positive()
    .max(2147483647)
    .describe("Exact file length in bytes"),
});
const prepareSchema = fileSchema.extend({
  visibility: z.enum(["private", "public"]).optional().describe(
    "Final visibility. Documents default to private, images, audio and video to public. Confirm before making a document public.",
  ),
});
const registrationSchema = fileSchema.extend({
  pathname: z
    .string()
    .min(1)
    .describe("Exact pathname returned by prepare_media_upload"),
  folderId: z.string().min(1).optional(),
  tags: z.array(z.string()).optional(),
  alt: z.string().optional(),
});
type FileDetails = z.infer<typeof fileSchema>;
type Registration = z.infer<typeof registrationSchema>;
interface Ticket {
  pathname: string;
  uploadUrl: string;
  validUntil: string;
  maximumSizeInBytes: number;
}
interface Asset extends FileDetails {
  visibility: string;
  id: string;
  url: string | null;
  type: string;
  mimeType: string | null;
}

function directMime(filename: string): string {
  const mime = mimeFromFilename(filename);
  if (!filename.includes(".") || !mime || mime === "image/svg+xml") {
    throw new Error(
      "Use a supported raster image, audio, video, PDF, Word or Excel filename",
    );
  }
  return mime;
}

export async function authorizeMediaUpload(
  client: CmssyApi,
  file: z.infer<typeof prepareSchema>,
  mimeType: string,
) {
  const { media } = await client.query<{ media: { authorizeUpload: Ticket } }>(
    AUTHORIZE_MEDIA_UPLOAD_MUTATION,
    {
      filename: file.filename, size: file.size, mimeType,
      visibility: file.visibility ?? (mediaTypeFromMime(mimeType) === "document" ? "private" : "public"),
    },
  );
  return media.authorizeUpload;
}

export async function registerMediaUpload(
  client: CmssyApi,
  input: Registration,
  mimeType: string,
): Promise<Asset> {
  const { pathname, filename, size, folderId, tags, alt } = input;
  const { media } = await client.query<{ media: { upload: Asset } }>(
    REGISTER_MEDIA_UPLOAD_MUTATION,
    {
      input: {
        pathname,
        filename,
        size,
        mimeType,
        type: mediaTypeFromMime(mimeType),
        ...(alt ? { alt } : {}),
        ...(folderId ? { folderId } : {}),
        ...(tags?.length ? { tags } : {}),
      },
    },
  );
  return media.upload;
}

export function createPrepareMediaUploadTool(
  client: CmssyApi,
): AiTool<z.infer<typeof prepareSchema>, unknown> {
  return {
    name: "prepare_media_upload",
    description:
      "Reserve space for a Media file up to the organization limit. Use for large local files when the caller can send HTTP PUT. Send the exact binary bytes directly to uploadUrl with the returned headers before validUntil. Keep this temporary URL private. Retry interrupted PUTs from the start using the same URL. After success pass registration to complete_media_upload in this workspace.",
    inputSchema: prepareSchema,
    requiredPermissions: ["media:upload"],
    execute: async (file) => {
      const mime = directMime(file.filename);
      const ticket = await authorizeMediaUpload(client, file, mime);
      return {
        ...ticket,
        method: "PUT",
        headers: { "Content-Type": mime, "Content-Length": String(file.size) },
        registration: {
          filename: file.filename,
          size: file.size,
          pathname: ticket.pathname,
        },
      };
    },
  };
}

export function createCompleteMediaUploadTool(
  client: CmssyApi,
): AiTool<Registration, Asset> {
  return {
    name: "complete_media_upload",
    description:
      "Register a Media file after a successful direct PUT. Pass the fields of registration from prepare_media_upload unchanged in the same workspace. Only public files have a permanent public URL. Check visibility before linking. If the result is uncertain check list_media before starting over.",
    inputSchema: registrationSchema,
    requiredPermissions: ["media:upload"],
    execute: async (input) => {
      if (
        !input.pathname.startsWith(client.workspaceId.toLowerCase() + "/") ||
        !/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(
          input.pathname.slice(client.workspaceId.length + 1),
        )
      ) {
        throw new Error("This upload belongs to a different workspace");
      }
      return registerMediaUpload(client, input, directMime(input.filename));
    },
  };
}
