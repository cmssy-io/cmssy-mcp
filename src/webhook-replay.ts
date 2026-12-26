import { redeliverWebhookDeliveryTool, type AiTool } from "@cmssy/ai-tools";
import { z } from "zod";
import type { CmssyApi } from "./graphql-client.js";
import {
  WEBHOOK_REPLAY_TARGET_QUERY,
  REDELIVER_WEBHOOK_DELIVERY_MUTATION,
} from "./queries.js";

const inputSchema = z.strictObject({
  deliveryId: z.string().min(1),
  previewOnly: z
    .boolean()
    .optional()
    .describe("Read the current destination without sending."),
  targetVersion: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe("Version from the preview explicitly confirmed by the operator."),
});

export function createWebhookReplayTool(
  client: CmssyApi,
): AiTool<z.infer<typeof inputSchema>> {
  return {
    ...redeliverWebhookDeliveryTool,
    inputSchema,
    description:
      redeliverWebhookDeliveryTool.description +
      " Use previewOnly to check the destination. If changed, show both labels and ask the operator before sending with targetVersion, even if labels look identical. On VERSION_CONFLICT, preview again and get fresh confirmation. Never retry automatically.",
    async execute({ deliveryId, previewOnly, targetVersion }, ops) {
      if (previewOnly) {
        const result = await client.query<{
          webhook: { replayTarget: unknown };
        }>(WEBHOOK_REPLAY_TARGET_QUERY, { deliveryId });
        return result.webhook.replayTarget;
      }
      if (!targetVersion) return ops.webhooks.redeliver(deliveryId);
      const result = await client.query<{ webhook: { redeliver: unknown } }>(
        REDELIVER_WEBHOOK_DELIVERY_MUTATION,
        { deliveryId, targetVersion },
      );
      return result.webhook.redeliver;
    },
  };
}
