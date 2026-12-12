import { describe, expect, it, vi } from "vitest";

import { createMcpWorkspaceOps } from "../ai-tools-ops.js";
import type { CmssyClient } from "../graphql-client.js";

type Sent = { document: string; variables: Record<string, unknown> };

const ROWS = Array.from({ length: 120 }, (_, i) => ({
  id: `p${i}`,
  name: `Page ${i}`,
  slug: `/page-${i}`,
  published: i % 2 === 0,
}));

function clientAnswering(rows: typeof ROWS) {
  const sent: Sent[] = [];
  const query = vi.fn(async (document: string, variables?: unknown) => {
    sent.push({
      document,
      variables: (variables ?? {}) as Record<string, unknown>,
    });
    return { page: { list: rows } };
  });
  return { client: { query } as unknown as CmssyClient, sent };
}

const summary = (i: number) => ({
  id: `p${i}`,
  name: `Page ${i}`,
  slug: `/page-${i}`,
  published: i % 2 === 0,
});

describe("pages.list window (CMS-2424)", () => {
  it("returns the first 50 rows with the total when no window is given", async () => {
    const { client } = clientAnswering(ROWS);

    const out = await createMcpWorkspaceOps(client).pages.list();

    expect(out.items).toStrictEqual(
      Array.from({ length: 50 }, (_, i) => summary(i)),
    );
    expect(out.total).toBe(120);
    expect(out.hasMore).toBe(true);
  });

  it("windows by skip and limit and reports hasMore false on the last page", async () => {
    const { client } = clientAnswering(ROWS);
    const ops = createMcpWorkspaceOps(client).pages;

    const middle = await ops.list({ skip: 50, limit: 20 });
    expect(middle.items.map((p) => p.id)).toStrictEqual(
      Array.from({ length: 20 }, (_, i) => `p${50 + i}`),
    );
    expect(middle.hasMore).toBe(true);

    const last = await ops.list({ skip: 100, limit: 50 });
    expect(last.items.map((p) => p.id)).toStrictEqual(
      Array.from({ length: 20 }, (_, i) => `p${100 + i}`),
    );
    expect(last).toMatchObject({ total: 120, hasMore: false });
  });

  it("returns nothing past the end", async () => {
    const { client } = clientAnswering(ROWS);

    const out = await createMcpWorkspaceOps(client).pages.list({ skip: 500 });

    expect(out).toStrictEqual({ items: [], total: 120, hasMore: false });
  });

  it("clamps the limit to 100 and refuses a skip above 10000", async () => {
    const { client } = clientAnswering(ROWS);
    const ops = createMcpWorkspaceOps(client).pages;

    expect((await ops.list({ limit: 500 })).items).toHaveLength(100);
    await expect(ops.list({ skip: 10_001 })).rejects.toThrow(
      "skip cannot exceed 10000",
    );
  });

  it("forwards the search to page.list and sends no search when none is given", async () => {
    const { client, sent } = clientAnswering([]);
    const ops = createMcpWorkspaceOps(client).pages;

    await ops.list({ search: "blog" });
    await ops.list({});

    expect(sent[0].document).toMatch(/page\s*\{\s*list/);
    expect(sent[0].variables).toStrictEqual({ search: "blog" });
    expect(sent[1].variables).toStrictEqual({});
  });
});
