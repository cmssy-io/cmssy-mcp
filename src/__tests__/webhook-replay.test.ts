import { expect, it, vi } from "vitest";
import type { CmssyApi } from "../graphql-client.js";
import { createHostedServer } from "../hosted-server.js";
import { createServer } from "../server.js";
import { connectServer } from "./mcp-harness.js";

it.each(["hosted", "stdio"])(
  "%s previews without sending and relays only a confirmed version",
  async (mode) => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({
        webhook: { replayTarget: { changed: true, version: "v1" } },
      })
      .mockRejectedValueOnce(new Error("VERSION_CONFLICT"));
    const api: CmssyApi = {
      workspaceId: "ws",
      query,
      buildSelectionSet: vi.fn(),
    };
    const server =
      mode === "stdio"
        ? createServer(api)
        : createHostedServer({
            listWorkspaces: vi.fn(async () => []),
            resolveWorkspace: vi.fn(async () => ({ client: api })),
            fetchUrl: vi.fn(),
          });
    const client = await connectServer(server);
    const call = (options: Record<string, unknown>) =>
      client.callTool({
        name: "redeliver_webhook_delivery",
        arguments: {
          ...(mode === "hosted" ? { workspace: "cmssy/test" } : {}),
          deliveryId: "delivery",
          ...options,
        },
      });
    const preview = await call({ previewOnly: true });
    expect(preview.isError).toBeFalsy();
    expect(query).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("replayTarget("),
      { deliveryId: "delivery" },
    );
    expect(JSON.stringify(preview.content)).toContain("v1");
    const conflict = await call({ targetVersion: "v1" });
    expect(conflict.isError).toBe(true);
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("targetVersion: $targetVersion"),
      { deliveryId: "delivery", targetVersion: "v1" },
    );
    expect(query).toHaveBeenCalledTimes(2);
  },
);

it("keeps unchanged deliveries on the original path without assuming confirmation", async () => {
  const query = vi
    .fn()
    .mockResolvedValue({ webhook: { redeliver: { id: "copy" } } });
  const client = await connectServer(
    createServer({ workspaceId: "ws", query, buildSelectionSet: vi.fn() }),
  );
  const result = await client.callTool({
    name: "redeliver_webhook_delivery",
    arguments: { deliveryId: "original" },
  });
  expect(result.isError).toBeFalsy();
  expect(query).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining("mutation RedeliverWebhookDelivery"),
    { deliveryId: "original" },
  );
  expect(JSON.stringify(result.content)).toContain("copy");
});
