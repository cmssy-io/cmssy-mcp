import { parse, visit, type FieldNode } from "graphql";
import { describe, expect, it, vi } from "vitest";

import { createMcpWorkspaceOps } from "../ai-tools-ops.js";
import type { CmssyClient } from "../graphql-client.js";
import * as queries from "../queries.js";
import {
  ACTIVE_CUSTOMER_ANONYMIZATION_JOB_QUERY,
  ANONYMIZE_ORDER_MUTATION,
  CANCEL_CUSTOMER_ANONYMIZATION_MUTATION,
  CUSTOMER_ANONYMIZATION_JOB_QUERY,
  DELETE_JUNK_ORDER_MUTATION,
  LATEST_CUSTOMER_ANONYMIZATION_JOB_QUERY,
  ORDER_BY_ID_QUERY,
  ORDERS_QUERY,
  RESUME_CUSTOMER_ANONYMIZATION_MUTATION,
  START_CUSTOMER_ANONYMIZATION_MUTATION,
} from "../queries.js";

function selectedUnder(document: string, parent: string): string[] {
  const names: string[] = [];
  visit(parse(document), {
    Field(node: FieldNode) {
      if (node.name.value !== parent || !node.selectionSet) return;
      for (const sel of node.selectionSet.selections) {
        if (sel.kind === "Field") names.push(sel.name.value);
      }
    },
  });
  return names.sort();
}

const JOB_FIELDS = [
  "anonymized",
  "createdAt",
  "customerId",
  "error",
  "failureReason",
  "finishedAt",
  "id",
  "processed",
  "resumable",
  "skipped",
  "skippedCount",
  "status",
  "total",
];

const job = {
  id: "j1",
  customerId: "c1",
  status: "queued",
  total: 3,
  processed: 0,
  anonymized: 0,
  skippedCount: 0,
  skipped: [],
  error: null,
  failureReason: null,
  resumable: false,
  createdAt: "2026-12-12T00:00:00.000Z",
  finishedAt: null,
};

function opsAnswering(...responses: unknown[]) {
  const query = vi.fn();
  for (const response of responses) query.mockResolvedValueOnce(response);
  const ops = createMcpWorkspaceOps({ query } as unknown as CmssyClient);
  return { query, ops };
}

describe("order anonymization ops (CMS-2415)", () => {
  it("anonymizes one order and returns its id and number", async () => {
    const { query, ops } = opsAnswering({
      order: { anonymize: { id: "o1", orderNumber: 1042 } },
    });

    expect(await ops.orders.anonymize("o1")).toEqual({
      id: "o1",
      orderNumber: 1042,
    });
    expect(query.mock.calls).toEqual([
      [ANONYMIZE_ORDER_MUTATION, { orderId: "o1" }],
    ]);
  });

  it("reads a missing order number as null", async () => {
    const { ops } = opsAnswering({ order: { anonymize: { id: "o1" } } });

    expect(await ops.orders.anonymize("o1")).toEqual({
      id: "o1",
      orderNumber: null,
    });
  });

  it("deletes a junk order and returns the deleted id", async () => {
    const { query, ops } = opsAnswering({ order: { deleteJunk: "o2" } });

    expect(await ops.orders.deleteJunk("o2")).toBe("o2");
    expect(query.mock.calls).toEqual([
      [DELETE_JUNK_ORDER_MUTATION, { orderId: "o2" }],
    ]);
  });

  it("starts a customer anonymization and returns the job", async () => {
    const { query, ops } = opsAnswering({
      order: { startCustomerAnonymization: job },
    });

    expect(await ops.orders.startCustomerAnonymization("c1")).toBe(job);
    expect(query.mock.calls).toEqual([
      [START_CUSTOMER_ANONYMIZATION_MUTATION, { customerId: "c1" }],
    ]);
  });

  it("reads a job by id, the customer's active job and its latest job", async () => {
    const { query, ops } = opsAnswering(
      { order: { customerAnonymizationJob: job } },
      { order: { activeCustomerAnonymizationJob: null } },
      { order: { latestCustomerAnonymizationJob: job } },
    );

    expect(await ops.orders.customerAnonymizationJob("j1")).toBe(job);
    expect(await ops.orders.activeCustomerAnonymizationJob("c1")).toBeNull();
    expect(await ops.orders.latestCustomerAnonymizationJob("c2")).toBe(job);
    expect(query.mock.calls).toEqual([
      [CUSTOMER_ANONYMIZATION_JOB_QUERY, { id: "j1" }],
      [ACTIVE_CUSTOMER_ANONYMIZATION_JOB_QUERY, { customerId: "c1" }],
      [LATEST_CUSTOMER_ANONYMIZATION_JOB_QUERY, { customerId: "c2" }],
    ]);
  });

  it("cancels and resumes a job by id", async () => {
    const failed = { ...job, status: "failed", failureReason: "cancelled" };
    const { query, ops } = opsAnswering(
      { order: { cancelCustomerAnonymization: failed } },
      { order: { resumeCustomerAnonymization: job } },
    );

    expect(await ops.orders.cancelCustomerAnonymization("j1")).toBe(failed);
    expect(await ops.orders.resumeCustomerAnonymization("j2")).toBe(job);
    expect(query.mock.calls).toEqual([
      [CANCEL_CUSTOMER_ANONYMIZATION_MUTATION, { id: "j1" }],
      [RESUME_CUSTOMER_ANONYMIZATION_MUTATION, { id: "j2" }],
    ]);
  });

  it.each([
    ["customerAnonymizationJob", "Anonymization not found"],
    [
      "startCustomerAnonymization",
      "An anonymization is already running for this customer: j9",
    ],
    [
      "resumeCustomerAnonymization",
      "This anonymization can no longer be resumed",
    ],
  ] as const)("%s surfaces the backend's refusal %j", async (op, message) => {
    const query = vi.fn().mockRejectedValue(new Error(message));
    const ops = createMcpWorkspaceOps({ query } as unknown as CmssyClient);

    await expect(ops.orders[op]("x1")).rejects.toThrow(message);
  });

  it.each([
    [START_CUSTOMER_ANONYMIZATION_MUTATION, "startCustomerAnonymization"],
    [CUSTOMER_ANONYMIZATION_JOB_QUERY, "customerAnonymizationJob"],
    [ACTIVE_CUSTOMER_ANONYMIZATION_JOB_QUERY, "activeCustomerAnonymizationJob"],
    [LATEST_CUSTOMER_ANONYMIZATION_JOB_QUERY, "latestCustomerAnonymizationJob"],
    [CANCEL_CUSTOMER_ANONYMIZATION_MUTATION, "cancelCustomerAnonymization"],
    [RESUME_CUSTOMER_ANONYMIZATION_MUTATION, "resumeCustomerAnonymization"],
  ])("%#: %s selects every job field and nothing else", (doc, parent) => {
    expect(selectedUnder(doc, parent)).toEqual(JOB_FIELDS);
    expect(selectedUnder(doc, "skipped")).toEqual(["orderId", "orderNumber"]);
  });

  it("reaches the operations namespace the SDL validation reads", () => {
    expect(Object.keys(queries)).toEqual(
      expect.arrayContaining([
        "ANONYMIZE_ORDER_MUTATION",
        "DELETE_JUNK_ORDER_MUTATION",
        "START_CUSTOMER_ANONYMIZATION_MUTATION",
        "CANCEL_CUSTOMER_ANONYMIZATION_MUTATION",
        "RESUME_CUSTOMER_ANONYMIZATION_MUTATION",
        "CUSTOMER_ANONYMIZATION_JOB_QUERY",
        "ACTIVE_CUSTOMER_ANONYMIZATION_JOB_QUERY",
        "LATEST_CUSTOMER_ANONYMIZATION_JOB_QUERY",
      ]),
    );
  });
});

describe("an anonymized order says so in list_orders and get_order (CMS-2415)", () => {
  const erasedAt = "2026-12-01T10:00:00.000Z";

  it("selects anonymizedAt in both documents", () => {
    expect(selectedUnder(ORDERS_QUERY, "items")).toContain("anonymizedAt");
    expect(selectedUnder(ORDER_BY_ID_QUERY, "get")).toContain("anonymizedAt");
  });

  it("maps anonymizedAt on a list item, null when the order was never erased", async () => {
    const { ops } = opsAnswering({
      order: {
        list: {
          items: [{ id: "o1", anonymizedAt: erasedAt }, { id: "o2" }],
          total: 2,
          hasMore: false,
        },
      },
    });

    const { items } = await ops.orders.list();

    expect(items.map((o) => o.anonymizedAt)).toEqual([erasedAt, null]);
  });

  it("maps anonymizedAt on the order detail, null when the order was never erased", async () => {
    const { ops } = opsAnswering(
      { order: { get: { id: "o1", anonymizedAt: erasedAt } } },
      { order: { get: { id: "o2" } } },
    );

    expect((await ops.orders.get("o1"))?.anonymizedAt).toBe(erasedAt);
    expect((await ops.orders.get("o2"))?.anonymizedAt).toBeNull();
  });
});
