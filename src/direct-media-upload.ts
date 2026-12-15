import { z } from "zod";
import type { AiTool } from "@cmssy/ai-tools";
import type { CmssyApi } from "./graphql-client.js";
import { mediaTypeFromMime, mimeFromFilename } from "./media-upload.js";
import {
  AUTHORIZE_MEDIA_UPLOAD_MUTATION,
  REGISTER_MEDIA_UPLOAD_MUTATION,
  SITE_DEFAULT_LANGUAGE_QUERY,
  UPDATE_MEDIA_MUTATION,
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
  id: string;
  url: string | null;
  type: string;
  mimeType: string | null;
  warning?: string;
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
  file: FileDetails,
  mimeType: string,
) {
  const { media } = await client.query<{ media: { authorizeUpload: Ticket } }>(
    AUTHORIZE_MEDIA_UPLOAD_MUTATION,
    { filename: file.filename, size: file.size, mimeType },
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
        ...(folderId ? { folderId } : {}),
        ...(tags?.length ? { tags } : {}),
      },
    },
  );
  const asset = media.upload;
  if (!alt) return asset;
  // Registration committed already. Retrying it cannot repair a metadata failure.
  try {
    const config = await client.query<{
      siteConfig: { get: { defaultLanguage?: string } | null };
    }>(SITE_DEFAULT_LANGUAGE_QUERY);
    const locale = config.siteConfig.get?.defaultLanguage ?? "en";
    const updated = await client.query<{
      media: { update: { id: string } | null };
    }>(UPDATE_MEDIA_MUTATION, {
      id: asset.id,
      input: { alt: { [locale]: alt } },
    });
    if (updated.media.update) return asset;
  } catch {
    // Return the committed asset with guidance below.
  }
  return {
    ...asset,
    warning:
      "Uploaded. Alt text was not confirmed. Check it in Media before retrying the metadata edit.",
  };
}

export function createPrepareMediaUploadTool(
  client: CmssyApi,
): AiTool<FileDetails, unknown> {
  return {
    name: "prepare_media_upload",
    description:
      "Reserve space for a public Media file up to the organization limit. Use for large local files when the caller can send HTTP PUT. Send the exact binary bytes directly to uploadUrl with the returned headers before validUntil. Keep this temporary URL private. Retry interrupted PUTs from the start using the same URL. After success pass registration to complete_media_upload in this workspace.",
    inputSchema: fileSchema,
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
      "Register a public Media file after a successful direct PUT. Pass the fields of registration from prepare_media_upload unchanged in the same workspace. Use the returned asset url in content. If the result is uncertain check list_media before starting over.",
    inputSchema: registrationSchema,
    requiredPermissions: ["media:upload"],
    execute: async (input) => {
      if (
        !input.pathname.startsWith(client.workspaceId + "/") ||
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
