import { parse, visit, type FieldNode } from "graphql";
import { describe, expect, it, vi } from "vitest";
import { listOrdersTool, salesReportTool } from "@cmssy/ai-tools";

import { createMcpWorkspaceOps } from "../ai-tools-ops.js";
import type { CmssyClient } from "../graphql-client.js";
import {
  CLOSE_ORDER_MUTATION,
  APPROVE_RETURN_MUTATION,
  CANCEL_RETURN_MUTATION,
  COMPLETE_RETURN_MUTATION,
  CREATE_RETURN_MUTATION,
  CREATE_SHIPMENT_MUTATION,
  RECEIVE_RETURN_MUTATION,
  REFUND_RETURN_MUTATION,
  REJECT_RETURN_MUTATION,
  UPDATE_RETURN_TRACKING_MUTATION,
  ORDER_BY_ID_QUERY,
  ORDERS_QUERY,
  SALES_REPORT_QUERY,
  RECORD_ORDER_INVOICE_CORRECTION_MUTATION,
  RECORD_ORDER_INVOICE_MUTATION,
  REOPEN_ORDER_MUTATION,
  UPDATE_SHIPMENT_MUTATION,
} from "../queries.js";
import {
  callBound,
  connectBound,
  validationRefusal,
  visitorContentJson,
} from "./mcp-harness.js";

interface Sent {
  document: string;
  variables: Record<string, unknown>;
}

function clientAnswering(answers: unknown[]) {
  const sent: Sent[] = [];
  const query = vi.fn(async (document: string, variables?: unknown) => {
    sent.push({
      document,
      variables: (variables ?? {}) as Record<string, unknown>,
    });
    return answers.shift();
  });
  return { client: { query } as unknown as CmssyClient, sent };
}

function selectedUnder(document: string, parent: string): Set<string> {
  const names = new Set<string>();
  visit(parse(document), {
    Field(node: FieldNode) {
      if (node.name.value !== parent || !node.selectionSet) return;
      for (const sel of node.selectionSet.selections) {
        if (sel.kind === "Field") names.add(sel.name.value);
      }
    },
  });
  return names;
}

const ATTRIBUTION = ["customerId", "companyId", "companyName"] as const;

const rawSummary = {
  id: "o-1",
  orderNumber: 11,
  customerId: "c-1",
  customerEmail: "ann@acme.test",
  companyId: "co-1",
  companyName: "Acme",
  poNumber: "PO-7",
  paymentStatus: "paid",
  fulfillmentStatus: "partially_fulfilled",
  deliveryStatus: "in_transit",
  state: "open",
  total: 602700,
  currency: "USD",
  createdAt: "2026-09-21T08:00:00.000Z",
};

describe("orders ops (CMS-1915)", () => {
  it("list and get select the customer and company attribution", () => {
    for (const [name, document, parent] of [
      ["list", ORDERS_QUERY, "items"],
      ["get", ORDER_BY_ID_QUERY, "get"],
    ] as const) {
      const selected = selectedUnder(document, parent);
      expect(
        ATTRIBUTION.filter((k) => !selected.has(k)),
        name,
      ).toEqual([]);
    }
  });

  it("list forwards the companyId filter and maps the attribution", async () => {
    const { client, sent } = clientAnswering([
      { order: { list: { items: [rawSummary], total: 1, hasMore: false } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    const result = await ops.orders.list({ companyId: "co-1", limit: 5 });

    expect(sent[0]!.document).toBe(ORDERS_QUERY);
    expect(sent[0]!.variables).toMatchObject({ companyId: "co-1", limit: 5 });
    expect(result.items[0]).toMatchObject({
      id: "o-1",
      customerId: "c-1",
      companyId: "co-1",
      companyName: "Acme",
    });
  });

  it("list maps a guest order's attribution to null, not undefined", async () => {
    const { client } = clientAnswering([
      {
        order: {
          list: {
            items: [
              {
                ...rawSummary,
                customerId: null,
                companyId: null,
                companyName: null,
              },
            ],
            total: 1,
            hasMore: false,
          },
        },
      },
    ]);
    const ops = createMcpWorkspaceOps(client);

    const [item] = (await ops.orders.list()).items;

    expect(item).toMatchObject({
      customerId: null,
      companyId: null,
      companyName: null,
    });
    expect(Object.keys(item!)).toEqual(
      expect.arrayContaining([...ATTRIBUTION]),
    );
  });

  it("get maps the customer and company attribution", async () => {
    const { client, sent } = clientAnswering([
      { order: { get: { ...rawSummary, items: [], payments: [] } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    const order = await ops.orders.get("o-1");

    expect(sent[0]!.document).toBe(ORDER_BY_ID_QUERY);
    expect(order).toMatchObject({
      id: "o-1",
      customerEmail: "ann@acme.test",
      customerId: "c-1",
      companyId: "co-1",
      companyName: "Acme",
    });
  });
});

describe("order price list (CMS-2111)", () => {
  it("get selects priceListName and maps it, null when no list priced the order", async () => {
    expect(selectedUnder(ORDER_BY_ID_QUERY, "get").has("priceListName")).toBe(true);
    const { client } = clientAnswering([
      { order: { get: { ...rawSummary, priceListName: "Gold" } } },
      { order: { get: { ...rawSummary } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect((await ops.orders.get("o-1"))?.priceListName).toBe("Gold");
    expect((await ops.orders.get("o-1"))?.priceListName).toBeNull();
  });
});

describe("order refunds", () => {
  it("get selects and maps how much was refunded, when and under which references", async () => {
    const fields = selectedUnder(ORDER_BY_ID_QUERY, "get");
    for (const field of ["refundedAmount", "refundedAt", "refundReferences"]) {
      expect(fields.has(field), `get_order does not select ${field}`).toBe(true);
    }
    const { client } = clientAnswering([
      {
        order: {
          get: {
            ...rawSummary,
            amountPaid: 602700,
            balanceDue: 0,
            refundedAmount: 602700,
            refundedAt: "2026-10-24T12:13:14.000Z",
            refundReferences: ["rf-1", "rf-2"],
          },
        },
      },
      { order: { get: { ...rawSummary } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(await ops.orders.get("o-1")).toMatchObject({
      amountPaid: 602700,
      balanceDue: 0,
      refundedAmount: 602700,
      refundedAt: "2026-10-24T12:13:14.000Z",
      refundReferences: ["rf-1", "rf-2"],
    });
    expect(await ops.orders.get("o-1")).toMatchObject({
      refundedAmount: null,
      refundedAt: null,
      refundReferences: [],
    });
  });
});

describe("order invoices", () => {
  it("get selects and maps every invoice and correction, keeping the legacy invoice fields", async () => {
    const fields = selectedUnder(ORDER_BY_ID_QUERY, "get");
    for (const field of [
      "invoices",
      "invoiceNumber",
      "invoiceUrl",
      "invoiceProvider",
      "invoicedAt",
    ]) {
      expect(fields.has(field), `get_order does not select ${field}`).toBe(
        true,
      );
    }
    expect([...selectedUnder(ORDER_BY_ID_QUERY, "invoices")].sort()).toEqual([
      "issuedAt",
      "kind",
      "number",
      "provider",
      "recordedAt",
      "url",
    ]);
    const invoices = [
      {
        kind: "invoice",
        number: "FV/1/2026",
        url: "https://invoices.example.com/fv-1",
        provider: "fakturownia",
        issuedAt: "2026-10-26T10:00:00.000Z",
      },
      {
        kind: "correction",
        number: "FK/1/2026",
        url: null,
        provider: null,
        issuedAt: "2026-10-27T10:00:00.000Z",
      },
    ];
    const { client } = clientAnswering([
      { order: { get: { ...rawSummary, invoices } } },
      { order: { get: { ...rawSummary } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(await ops.orders.get("o-1")).toMatchObject({ invoices });
    expect(await ops.orders.get("o-1")).toMatchObject({ invoices: [] });
  });

  it("records a correction through recordInvoiceCorrection and the invoice through recordInvoice", async () => {
    const { client, sent } = clientAnswering([
      { order: { recordInvoiceCorrection: { id: "o-1", orderNumber: 11 } } },
      { order: { recordInvoice: { id: "o-1", orderNumber: 11 } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(
      await ops.orders.recordInvoiceCorrection("o-1", {
        number: "FK/1/2026",
        url: "https://invoices.example.com/fk-1",
        provider: "fakturownia",
      }),
    ).toEqual({ id: "o-1", orderNumber: 11 });
    expect(
      await ops.orders.recordInvoice("o-1", { number: "FV/1/2026" }),
    ).toEqual({ id: "o-1", orderNumber: 11 });

    expect(sent).toEqual([
      {
        document: RECORD_ORDER_INVOICE_CORRECTION_MUTATION,
        variables: {
          input: {
            orderId: "o-1",
            number: "FK/1/2026",
            url: "https://invoices.example.com/fk-1",
            provider: "fakturownia",
          },
        },
      },
      {
        document: RECORD_ORDER_INVOICE_MUTATION,
        variables: {
          input: {
            orderId: "o-1",
            number: "FV/1/2026",
            url: undefined,
            provider: undefined,
          },
        },
      },
    ]);
  });
});

describe("order sales channel and pricing chain (CMS-2123)", () => {
  const REF = ["deleted", "id", "name"];

  it("get selects the channel, the list refs with deleted, the source and each line's list", () => {
    const fields = selectedUnder(ORDER_BY_ID_QUERY, "get");
    for (const f of ["channel", "priceList", "priceListSource", "pricingChain"]) {
      expect(fields.has(f), f).toBe(true);
    }
    expect([...selectedUnder(ORDER_BY_ID_QUERY, "channel")].sort()).toEqual([
      "id",
      "key",
      "name",
    ]);
    expect([...selectedUnder(ORDER_BY_ID_QUERY, "priceList")].sort()).toEqual(
      REF,
    );
    expect([...selectedUnder(ORDER_BY_ID_QUERY, "pricingChain")].sort()).toEqual(
      ["buyer", "channelBase", "channelDated"],
    );
    for (const link of ["buyer", "channelDated", "channelBase"]) {
      expect([...selectedUnder(ORDER_BY_ID_QUERY, link)].sort(), link).toEqual(
        REF,
      );
    }
    const items = selectedUnder(ORDER_BY_ID_QUERY, "items");
    expect(items.has("priceListId")).toBe(true);
    expect(items.has("priceListSource")).toBe(true);
  });

  it("get maps the channel, the list, its source, the chain and each line's list; null when none", async () => {
    const channelBase = { id: "pl-2", name: "Retail", deleted: true };
    const priceList = { id: "pl-1", name: "Spring", deleted: false };
    const items = [
      { id: "i-1", priceListId: "pl-1", priceListSource: "CHANNEL" },
      { id: "i-2", priceListId: null, priceListSource: null },
    ];
    const { client } = clientAnswering([
      {
        order: {
          get: {
            ...rawSummary,
            channel: { id: "ch-1", key: "horeca", name: "HoReCa" },
            priceList,
            priceListName: "Spring",
            priceListSource: "CHANNEL",
            pricingChain: { buyer: null, channelDated: priceList, channelBase },
            items,
          },
        },
      },
      { order: { get: { ...rawSummary } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(await ops.orders.get("o-1")).toMatchObject({
      channel: { id: "ch-1", key: "horeca", name: "HoReCa" },
      priceList,
      priceListSource: "CHANNEL",
      pricingChain: { buyer: null, channelDated: priceList, channelBase },
      items,
    });
    expect(await ops.orders.get("o-1")).toMatchObject({
      channel: null,
      priceList: null,
      priceListSource: null,
      pricingChain: null,
    });
  });
});

describe("order net/gross amounts (CMS-2117)", () => {
  const taxed = (net: number, tax: number) => ({ net, tax, gross: net + tax });
  const amounts = {
    subtotal: taxed(10000, 2300),
    discount: taxed(1000, 230),
    shipping: taxed(500, 115),
    total: taxed(9500, 2185),
  };

  it("get selects displayMode, taxRoundingMethod and net/tax/gross of every amount", () => {
    const fields = selectedUnder(ORDER_BY_ID_QUERY, "get");
    expect(fields.has("displayMode")).toBe(true);
    expect(fields.has("taxRoundingMethod")).toBe(true);
    for (const part of ["subtotal", "discount", "shipping", "total"]) {
      expect(selectedUnder(ORDER_BY_ID_QUERY, part)).toEqual(
        new Set(["net", "tax", "gross"]),
      );
    }
  });

  it("get maps the mode, the rounding and the amounts", async () => {
    const { client } = clientAnswering([
      {
        order: {
          get: {
            ...rawSummary,
            displayMode: "net",
            taxRoundingMethod: "per_rate",
            amounts,
          },
        },
      },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(await ops.orders.get("o-1")).toMatchObject({
      displayMode: "net",
      taxRoundingMethod: "per_rate",
      amounts,
    });
  });
});

describe("order status axes (CMS-2102)", () => {
  const AXES = [
    "paymentStatus",
    "fulfillmentStatus",
    "deliveryStatus",
    "state",
  ];

  it("list and get select the four axes and never the collapsed status", () => {
    for (const [name, document, parent] of [
      ["list", ORDERS_QUERY, "items"],
      ["get", ORDER_BY_ID_QUERY, "get"],
    ] as const) {
      const selected = selectedUnder(document, parent);
      expect(
        AXES.filter((k) => !selected.has(k)),
        name,
      ).toEqual([]);
      expect(selected.has("status"), name).toBe(false);
      expect(selected.has("displayStatus"), name).toBe(false);
    }
    expect(
      [...selectedUnder(ORDER_BY_ID_QUERY, "get")]
        .filter((k) => ["fulfilledAt", "deliveredAt", "closedAt"].includes(k))
        .sort(),
    ).toEqual(["closedAt", "deliveredAt", "fulfilledAt"]);
  });

  it("list forwards the delivery and state filters and maps each axis", async () => {
    const { client, sent } = clientAnswering([
      { order: { list: { items: [rawSummary], total: 1, hasMore: false } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    const result = await ops.orders.list({
      deliveryStatus: "exception",
      state: "closed",
    });

    expect(sent[0]!.variables).toMatchObject({
      deliveryStatus: "exception",
      state: "closed",
    });
    expect(result.items[0]).toMatchObject({
      paymentStatus: "paid",
      fulfillmentStatus: "partially_fulfilled",
      deliveryStatus: "in_transit",
      state: "open",
    });
  });

  it("get maps the axes and their timestamps, null when the API sends none", async () => {
    const { client } = clientAnswering([
      {
        order: {
          get: {
            ...rawSummary,
            fulfilledAt: "2026-10-02T10:00:00.000Z",
            deliveredAt: "2026-10-03T10:00:00.000Z",
            closedAt: "2026-10-04T10:00:00.000Z",
          },
        },
      },
      { order: { get: { id: "o-2" } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(await ops.orders.get("o-1")).toMatchObject({
      deliveryStatus: "in_transit",
      state: "open",
      fulfilledAt: "2026-10-02T10:00:00.000Z",
      deliveredAt: "2026-10-03T10:00:00.000Z",
      closedAt: "2026-10-04T10:00:00.000Z",
    });
    expect(await ops.orders.get("o-2")).toMatchObject({
      deliveryStatus: null,
      state: null,
      fulfilledAt: null,
      deliveredAt: null,
      closedAt: null,
    });
  });

  it("close and reopen send only the order", async () => {
    const ack = { id: "o-1", orderNumber: 11 };
    const { client, sent } = clientAnswering([
      { order: { close: ack } },
      { order: { reopen: ack } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(await ops.orders.close("o-1")).toEqual(ack);
    expect(await ops.orders.reopen("o-1")).toEqual(ack);
    expect(sent).toEqual([
      {
        document: CLOSE_ORDER_MUTATION,
        variables: { input: { orderId: "o-1" } },
      },
      {
        document: REOPEN_ORDER_MUTATION,
        variables: { input: { orderId: "o-1" } },
      },
    ]);
  });
});

describe("order warehouse queue", () => {
  it("list declares and forwards the queue as the API's OrderQueue enum", async () => {
    const { client, sent } = clientAnswering([
      { order: { list: { items: [], total: 0, hasMore: false } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    await ops.orders.list({ queue: "shipping_problem" });

    expect(ORDERS_QUERY).toMatch(/\$queue: OrderQueue\b/);
    expect(ORDERS_QUERY).toMatch(/queue: \$queue/);
    expect(sent[0]!.variables).toMatchObject({ queue: "shipping_problem" });
  });
});

describe("order custom fields ops", () => {
  it("get selects and hands back the custom fields, and {} when the API sends none", async () => {
    const { client } = clientAnswering([
      {
        order: { get: { ...rawSummary, customFields: { giftMessage: "Hi" } } },
      },
      { order: { get: { ...rawSummary, customFields: null } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(selectedUnder(ORDER_BY_ID_QUERY, "get").has("customFields")).toBe(
      true,
    );
    expect((await ops.orders.get("o-1"))!.customFields).toEqual({
      giftMessage: "Hi",
    });
    expect((await ops.orders.get("o-1"))!.customFields).toEqual({});
  });

  it("updateDetails sends the custom field patch with nulls intact", async () => {
    const { client, sent } = clientAnswering([
      { order: { updateDetails: { id: "o-1", orderNumber: 11 } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    await ops.orders.updateDetails("o-1", {
      customFields: { internalRef: "X-9", giftMessage: null },
    });

    expect(sent[0]!.variables).toEqual({
      input: {
        orderId: "o-1",
        customFields: { internalRef: "X-9", giftMessage: null },
      },
    });
  });
});

describe("order shipments ops", () => {
  const ack = { id: "o-1", orderNumber: 11 };
  const parcel = {
    id: "s-1",
    carrier: "InPost",
    trackingNumber: "620",
    trackingUrl: null,
    labelUrl: "https://labels.example/620.pdf",
    status: "in_transit",
    items: [{ itemId: "line-1", quantity: 2 }],
    shippedAt: "2026-10-01T10:00:00.000Z",
    deliveredAt: null,
    events: [
      { status: "in_transit", at: "2026-10-01T10:00:00.000Z", note: null },
    ],
    createdAt: "2026-10-01T10:00:00.000Z",
    updatedAt: "2026-10-01T10:00:00.000Z",
  };

  it("get selects every parcel field and no longer reads tracking off the order", () => {
    const parcelFields = selectedUnder(ORDER_BY_ID_QUERY, "shipments");
    const orderFields = selectedUnder(ORDER_BY_ID_QUERY, "get");

    expect([...parcelFields].sort()).toEqual(
      [
        "carrier",
        "createdAt",
        "deliveredAt",
        "events",
        "id",
        "items",
        "labelUrl",
        "shippedAt",
        "status",
        "trackingNumber",
        "trackingUrl",
        "updatedAt",
      ].sort(),
    );
    expect(orderFields.has("trackingNumber")).toBe(false);
    expect(orderFields.has("trackingCarrier")).toBe(false);
  });

  it("get hands back the parcels, and an empty list for an order the API sends none for", async () => {
    const { client } = clientAnswering([
      { order: { get: { ...rawSummary, shipments: [parcel] } } },
      { order: { get: { ...rawSummary, shipments: null } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect((await ops.orders.get("o-1"))!.shipments).toEqual([parcel]);
    expect((await ops.orders.get("o-1"))!.shipments).toEqual([]);
  });

  it("createShipment sends the parcel with its order and the lines it carries", async () => {
    const { client, sent } = clientAnswering([
      { order: { createShipment: ack } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    const result = await ops.orders.createShipment("o-1", {
      carrier: "InPost",
      status: "in_transit",
      items: [{ itemId: "line-1", quantity: 2 }],
    });

    expect(sent[0]).toEqual({
      document: CREATE_SHIPMENT_MUTATION,
      variables: {
        input: {
          orderId: "o-1",
          carrier: "InPost",
          status: "in_transit",
          items: [{ itemId: "line-1", quantity: 2 }],
        },
      },
    });
    expect(result).toEqual(ack);
  });

  it("updateShipment sends a cleared field as null and leaves out what it keeps", async () => {
    const { client, sent } = clientAnswering([
      { order: { updateShipment: ack } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    await ops.orders.updateShipment("o-1", "s-1", {
      trackingUrl: null,
      status: "delivered",
    });

    expect(sent[0]).toEqual({
      document: UPDATE_SHIPMENT_MUTATION,
      variables: {
        input: {
          orderId: "o-1",
          shipmentId: "s-1",
          trackingUrl: null,
          status: "delivered",
        },
      },
    });
  });

  it("get hands back the returns, and an empty list for an order the API sends none for", async () => {
    const ret = { id: "r-1", number: 1, status: "approved", lines: [] };
    const { client } = clientAnswering([
      { order: { get: { ...rawSummary, returns: [ret] } } },
      { order: { get: { ...rawSummary, returns: null } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect((await ops.orders.get("o-1"))!.returns).toEqual([ret]);
    expect((await ops.orders.get("o-1"))!.returns).toEqual([]);
  });

  it("return writes send the order, the return and their input", async () => {
    const { client, sent } = clientAnswering([
      { order: { createReturn: ack } },
      { order: { approveReturn: ack } },
      { order: { receiveReturn: ack } },
      { order: { refundReturn: ack } },
      { order: { updateReturnTracking: ack } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    await ops.orders.createReturn("o-1", {
      lines: [{ itemId: "line-1", quantity: 1, reason: "damaged" }],
    });
    await ops.orders.approveReturn("o-1", "r-1", "ok");
    await ops.orders.receiveReturn("o-1", "r-1", {
      lines: [{ itemId: "line-1", receivedQuantity: 1, restockQuantity: 0 }],
    });
    const result = await ops.orders.refundReturn("o-1", "r-1", {
      reference: "re_1",
      amount: 500,
    });
    await ops.orders.updateReturnTracking("o-1", "r-1", { carrier: null });

    expect(sent).toEqual([
      {
        document: CREATE_RETURN_MUTATION,
        variables: {
          input: {
            orderId: "o-1",
            lines: [{ itemId: "line-1", quantity: 1, reason: "damaged" }],
          },
        },
      },
      {
        document: APPROVE_RETURN_MUTATION,
        variables: { input: { orderId: "o-1", returnId: "r-1", note: "ok" } },
      },
      {
        document: RECEIVE_RETURN_MUTATION,
        variables: {
          input: {
            orderId: "o-1",
            returnId: "r-1",
            lines: [
              { itemId: "line-1", receivedQuantity: 1, restockQuantity: 0 },
            ],
          },
        },
      },
      {
        document: REFUND_RETURN_MUTATION,
        variables: {
          input: {
            orderId: "o-1",
            returnId: "r-1",
            reference: "re_1",
            amount: 500,
          },
        },
      },
      {
        document: UPDATE_RETURN_TRACKING_MUTATION,
        variables: {
          input: { orderId: "o-1", returnId: "r-1", carrier: null },
        },
      },
    ]);
    expect(result).toEqual(ack);
  });

  it("reject, cancel and complete send the return and its note to their own mutation", async () => {
    const { client, sent } = clientAnswering([
      { order: { rejectReturn: ack } },
      { order: { cancelReturn: ack } },
      { order: { completeReturn: ack } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    await ops.orders.rejectReturn("o-1", "r-1", "worn");
    await ops.orders.cancelReturn("o-1", "r-2");
    const result = await ops.orders.completeReturn("o-1", "r-3", "credit");

    expect(sent).toEqual([
      {
        document: REJECT_RETURN_MUTATION,
        variables: { input: { orderId: "o-1", returnId: "r-1", note: "worn" } },
      },
      {
        document: CANCEL_RETURN_MUTATION,
        variables: {
          input: { orderId: "o-1", returnId: "r-2", note: undefined },
        },
      },
      {
        document: COMPLETE_RETURN_MUTATION,
        variables: {
          input: { orderId: "o-1", returnId: "r-3", note: "credit" },
        },
      },
    ]);
    expect(result).toEqual(ack);
  });
});

describe("list_orders currency filter and paging (CMS-2143)", () => {
  const emptyPage = {
    order: { list: { items: [], total: 0, hasMore: false } },
  };

  it("declares the currency variable and forwards it as the API's String", async () => {
    const { client, sent } = clientAnswering([emptyPage]);

    await createMcpWorkspaceOps(client).orders.list({ currency: "EUR" });

    expect(ORDERS_QUERY).toMatch(/\$currency: String\b/);
    expect(ORDERS_QUERY).toMatch(/currency: \$currency/);
    expect(sent[0]!.variables).toMatchObject({ currency: "EUR" });
  });

  it("pages end to end: the bound tool's skip and limit reach the API's skip and limit", async () => {
    const { client, sent } = clientAnswering([emptyPage]);
    const mcp = await connectBound(
      [listOrdersTool],
      createMcpWorkspaceOps(client),
    );

    const result = await callBound(mcp, "list_orders", {
      skip: 40,
      limit: 20,
      currency: "SEK",
    });

    expect(result.isError).toBeFalsy();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.variables).toMatchObject({
      skip: 40,
      limit: 20,
      currency: "SEK",
    });
  });

  it("refuses offset, a page over the API's cap and a lowercase currency before calling the API", async () => {
    const { client, sent } = clientAnswering([]);
    const mcp = await connectBound(
      [listOrdersTool],
      createMcpWorkspaceOps(client),
    );

    for (const args of [{ offset: 20 }, { limit: 101 }, { currency: "eur" }]) {
      expect(
        validationRefusal(await callBound(mcp, "list_orders", args)),
        JSON.stringify(args),
      ).not.toBeNull();
    }
    expect(sent).toEqual([]);
  });
});

describe("sales_report over order.salesReport (CMS-2310)", () => {
  const report = {
    order: {
      salesReport: {
        rows: [
          {
            key: "SKU-1",
            label: "Widget",
            currency: "PLN",
            quantity: 12,
            netAmount: 120000,
            orderCount: 3,
          },
          {
            key: null,
            label: null,
            currency: "EUR",
            quantity: 1,
            netAmount: 500,
            orderCount: 1,
          },
        ],
        total: 7,
        hasMore: true,
      },
    },
  };

  it("sends every filter as its own variable of the salesReport query", async () => {
    const { client, sent } = clientAnswering([report]);

    await createMcpWorkspaceOps(client).orders.salesReport({
      groupBy: "COMPANY",
      sortBy: "QUANTITY",
      dateFrom: "2026-01-01T00:00:00.000Z",
      dateTo: "2026-06-30T23:59:59.999Z",
      state: "closed",
      paymentStatus: "paid",
      fulfillmentStatus: "fulfilled",
      currency: "PLN",
      companyId: "c-1",
      customerId: "cu-1",
      sku: "SKU-1",
      skip: 50,
      limit: 25,
    });

    expect(sent).toHaveLength(1);
    expect(sent[0]!.document).toBe(SALES_REPORT_QUERY);
    expect(sent[0]!.variables).toEqual({
      groupBy: "COMPANY",
      sortBy: "QUANTITY",
      dateFrom: "2026-01-01T00:00:00.000Z",
      dateTo: "2026-06-30T23:59:59.999Z",
      state: "closed",
      paymentStatus: "paid",
      fulfillmentStatus: "fulfilled",
      currency: "PLN",
      companyId: "c-1",
      customerId: "cu-1",
      sku: "SKU-1",
      skip: 50,
      limit: 25,
    });
  });

  it("selects every row field and the paging fields", () => {
    expect(selectedUnder(SALES_REPORT_QUERY, "rows")).toEqual(
      new Set(["key", "label", "currency", "quantity", "netAmount", "orderCount"]),
    );
    expect(selectedUnder(SALES_REPORT_QUERY, "salesReport")).toEqual(
      new Set(["rows", "total", "hasMore"]),
    );
  });

  it("returns rows, total and hasMore, with a missing key or label as null", async () => {
    const { client } = clientAnswering([
      {
        order: {
          salesReport: {
            rows: [
              { currency: "PLN", quantity: 2, netAmount: 10, orderCount: 1 },
            ],
            total: 1,
            hasMore: false,
          },
        },
      },
    ]);

    const result = await createMcpWorkspaceOps(client).orders.salesReport({
      groupBy: "SKU",
    });

    expect(result).toEqual({
      rows: [
        {
          key: null,
          label: null,
          currency: "PLN",
          quantity: 2,
          netAmount: 10,
          orderCount: 1,
        },
      ],
      total: 1,
      hasMore: false,
    });
  });

  it("answers the bound tool with the API's rows, total and hasMore, the default page of 50 included", async () => {
    const { client, sent } = clientAnswering([report]);
    const mcp = await connectBound(
      [salesReportTool],
      createMcpWorkspaceOps(client),
    );

    const result = await callBound(mcp, "sales_report", { groupBy: "SKU" });

    expect(result.isError).toBeFalsy();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.variables).toMatchObject({ groupBy: "SKU", limit: 50 });
    const text = (result.content as Array<{ type: string; text: string }>)[0]!
      .text;
    expect(visitorContentJson(text)).toMatchObject({
      count: 2,
      total: 7,
      hasMore: true,
      rows: report.order.salesReport.rows,
    });
  });

  it("refuses a missing groupBy, a page over the API's cap and a lowercase currency before calling the API", async () => {
    const { client, sent } = clientAnswering([]);
    const mcp = await connectBound(
      [salesReportTool],
      createMcpWorkspaceOps(client),
    );

    for (const args of [
      {},
      { groupBy: "SKU", limit: 101 },
      { groupBy: "SKU", currency: "pln" },
    ]) {
      expect(
        validationRefusal(await callBound(mcp, "sales_report", args)),
        JSON.stringify(args),
      ).not.toBeNull();
    }
    expect(sent).toEqual([]);
  });
});

describe("occurrence dates (CMS-2309)", () => {
  const done = { id: "o-1", orderNumber: 11 };
  const at = "2026-11-20T09:30:00.000Z";
  const later = "2026-11-22T14:00:00.000Z";

  type Case = {
    name: string;
    dates: Record<string, string>;
    write: (
      ops: ReturnType<typeof createMcpWorkspaceOps>,
      dates: Record<string, string>,
    ) => Promise<unknown>;
  };

  const cases: Case[] = [
    {
      name: "markPaid",
      dates: { paidAt: at },
      write: (ops, d) =>
        ops.orders.markPaid("o-1", { amount: 100, reference: "r-1", ...d }),
    },
    {
      name: "recordPayment",
      dates: { paidAt: at },
      write: (ops, d) =>
        ops.orders.recordPayment("o-1", {
          amount: 100,
          reference: "r-1",
          ...d,
        }),
    },
    {
      name: "recordInvoice",
      dates: { issuedAt: at },
      write: (ops, d) =>
        ops.orders.recordInvoice("o-1", { number: "FV/1/2026", ...d }),
    },
    {
      name: "recordInvoiceCorrection",
      dates: { issuedAt: at },
      write: (ops, d) =>
        ops.orders.recordInvoiceCorrection("o-1", {
          number: "FK/1/2026",
          ...d,
        }),
    },
    {
      name: "createShipment",
      dates: { shippedAt: at, deliveredAt: later },
      write: (ops, d) =>
        ops.orders.createShipment("o-1", { status: "delivered", ...d }),
    },
    {
      name: "updateShipment",
      dates: { shippedAt: at, deliveredAt: later },
      write: (ops, d) =>
        ops.orders.updateShipment("o-1", "s-1", {
          status: "delivered",
          ...d,
        }),
    },
  ];

  for (const c of cases) {
    it(`${c.name} forwards the dates it is given and leaves them out when omitted`, async () => {
      const { client, sent } = clientAnswering([
        { order: { [c.name]: done } },
        { order: { [c.name]: done } },
      ]);
      const ops = createMcpWorkspaceOps(client);

      await c.write(ops, c.dates);
      await c.write(ops, {});

      const [given, omitted] = sent.map(
        (s) => s.variables.input as Record<string, unknown>,
      );
      expect(given).toMatchObject(c.dates);
      for (const key of Object.keys(c.dates)) {
        expect(Object.keys(omitted!)).not.toContain(key);
      }
    });
  }
});

describe("get_order recorded and paid dates (CMS-2309)", () => {
  it("selects recordedAt on every payment and invoice, and the order's paidAt", () => {
    expect([...selectedUnder(ORDER_BY_ID_QUERY, "payments")].sort()).toEqual([
      "amount",
      "at",
      "provider",
      "recordedAt",
      "reference",
    ]);
    expect(selectedUnder(ORDER_BY_ID_QUERY, "invoices").has("recordedAt")).toBe(
      true,
    );
    expect(selectedUnder(ORDER_BY_ID_QUERY, "get").has("paidAt")).toBe(true);
  });

  it("hands back paidAt and each entry's recordedAt, and null paidAt with no payments when the API sends neither", async () => {
    const payments = [
      {
        amount: 100,
        reference: "r-1",
        provider: "manual",
        at: "2026-11-20T09:30:00.000Z",
        recordedAt: "2026-11-22T08:00:00.000Z",
      },
    ];
    const invoices = [
      {
        kind: "invoice",
        number: "FV/1/2026",
        url: null,
        provider: null,
        issuedAt: "2026-11-20T10:00:00.000Z",
        recordedAt: "2026-11-22T08:05:00.000Z",
      },
    ];
    const { client } = clientAnswering([
      {
        order: {
          get: {
            ...rawSummary,
            paidAt: "2026-11-20T09:30:00.000Z",
            payments,
            invoices,
          },
        },
      },
      { order: { get: { ...rawSummary } } },
    ]);
    const ops = createMcpWorkspaceOps(client);

    expect(await ops.orders.get("o-1")).toMatchObject({
      paidAt: "2026-11-20T09:30:00.000Z",
      payments,
      invoices,
    });
    expect(await ops.orders.get("o-1")).toMatchObject({
      paidAt: null,
      payments: [],
    });
  });
});
