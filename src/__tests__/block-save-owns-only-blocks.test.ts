import { describe, expect, it, vi } from "vitest";

import { createMcpWorkspaceOps } from "../ai-tools-ops.js";
import type { CmssyClient } from "../graphql-client.js";

type Sent = { document: string; variables: Record<string, unknown> };

function pageClient() {
  const sent: Sent[] = [];
  const query = vi.fn(async (document: string, variables?: unknown) => {
    sent.push({
      document,
      variables: (variables ?? {}) as Record<string, unknown>,
    });
    if (document.includes("query SiteConfig")) {
      return {
        siteConfig: {
          get: { defaultLanguage: "en", enabledLanguages: ["en"] },
        },
      };
    }
    if (document.includes("mutation SavePage")) {
      return { page: { save: { id: "p1", blockWarnings: null } } };
    }
    return {
      page: {
        get: {
          id: "p1",
          name: "Stale name",
          slug: "/parent/stale-slug",
          parentId: "parent-1",
          version: 3,
          blocks: [
            {
              id: "b1",
              type: "hero",
              content: { title: "Hi" },
              translations: {},
            },
          ],
          layoutBlocks: [],
        },
      },
    };
  });
  return { client: { query } as unknown as CmssyClient, sent };
}

function saveInput(sent: Sent[]) {
  const write = sent.find((s) => s.document.includes("mutation SavePage"));
  expect(write, "the tool saved the page").toBeDefined();
  return write!.variables.input as Record<string, unknown>;
}

const WRITES: Array<
  [string, (ops: ReturnType<typeof createMcpWorkspaceOps>) => Promise<unknown>]
> = [
  [
    "updateBlocks",
    (ops) =>
      ops.pages.updateBlocks("p1", [
        { id: "b1", type: "hero", content: { title: "New" } },
      ]),
  ],
  [
    "addBlock",
    (ops) =>
      ops.pages.addBlock("p1", { type: "text", content: { body: "x" } }),
  ],
  [
    "updateBlock",
    (ops) => ops.pages.updateBlock("p1", "b1", { title: "New" }),
  ],
  ["removeBlock", (ops) => ops.pages.removeBlock("p1", "b1")],
];

describe("a block write saves only the blocks it owns (CMS-2393)", () => {
  it.each(WRITES)(
    "%s sends no name, slug or parent read from the page",
    async (_name, write) => {
      const { client, sent } = pageClient();

      await write(createMcpWorkspaceOps(client));

      const input = saveInput(sent);
      expect(
        Object.keys(input).sort(),
        "Re-sending the name, slug or parent the tool read a moment ago reverts a rename or move that landed in between. The server keeps what a save leaves out.",
      ).toEqual(["blocks", "expectedVersion", "id"]);
      expect(input.expectedVersion).toBe(3);
    },
  );
});

describe("a block write sends no block defaultLanguage (CMS-2397)", () => {
  it.each(WRITES)("%s", async (_name, write) => {
    const { client, sent } = pageClient();

    await write(createMcpWorkspaceOps(client));

    const blocks = saveInput(sent).blocks as Array<Record<string, unknown>>;
    expect(
      blocks.filter((block) => Object.hasOwn(block, "defaultLanguage")),
      "the backend refuses a block defaultLanguage: a block's source language is the workspace default",
    ).toEqual([]);
  });
});
