import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMcpWorkspaceOps } from "../ai-tools-ops.js";

async function svgFile(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "cms-1166-"));
  const path = join(dir, "logo.svg");
  await writeFile(path, "<svg/>");
  return path;
}

function recordingClient() {
  const registrations: Array<Record<string, unknown>> = [];
  const query = vi.fn(async (document: string, variables?: unknown) => {
    if (document.includes("authorizeUpload")) {
      return {
        media: {
          authorizeUpload: {
            pathname: "ws/logo.svg",
            uploadUrl: "https://upload.test/put",
          },
        },
      };
    }
    if (document.includes("upload(")) {
      registrations.push(variables as Record<string, unknown>);
      return {
        media: {
          upload: {
            id: "68b0a1c2d3e4f5061728394a",
            url: "https://assets.test/ws/logo.svg",
            filename: "logo.svg",
            type: "image",
            mimeType: "image/svg+xml",
            size: 6,
          },
        },
      };
    }
    throw new Error(`unexpected document: ${document.slice(0, 40)}`);
  });
  return { client: { query } as never, registrations, query };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("upload_media registers alt in the site default language", () => {
  it.each(["Logo firmy", undefined])(
    "sends %s with the initial upload",
    async (alt) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({ ok: true, status: 200 }),
      );
      const { client, registrations, query } = recordingClient();
      const ops = createMcpWorkspaceOps(client);
      await ops.media.upload({ filePath: await svgFile(), alt });
      expect(registrations).toHaveLength(1);
      const input = registrations[0].input;
      if (alt) expect(input).toMatchObject({ alt });
      else expect(input).not.toHaveProperty("alt");
      expect(query).toHaveBeenCalledTimes(2);
    },
  );
});
