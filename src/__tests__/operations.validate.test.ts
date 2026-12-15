import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, it, expect } from "vitest";
import {
  buildSchema,
  coerceInputValue,
  isInputObjectType,
  parse,
  TypeInfo,
  validate,
  visit,
  visitWithTypeInfo,
  type GraphQLSchema,
} from "graphql";
import { fetchAllCmssyPageSummaries } from "@cmssy/core";
import * as operations from "../queries.js";

// schema.graphql is a committed copy of the backend's canonical SDL
// (`pnpm --filter backend print-schema` in the cmssy repo). Refresh it whenever
// the backend schema changes so this harness validates against the live surface.
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SDL_PATH = join(
  REPO_ROOT,
  process.env.CMSSY_SCHEMA_FILE ?? "schema.graphql",
);
const schema = buildSchema(readFileSync(SDL_PATH, "utf8"));

const ops = Object.entries(operations).flatMap(([name, op]) =>
  typeof op === "string" ? [[name, op] as [string, string]] : [],
);

describe("MCP operations validate against the backend SDL", () => {
  it("validates the Next scaffold's route query and cursor against the SDL", async () => {
    const cursors: (string | null)[] = [];
    const pages = await fetchAllCmssyPageSummaries(
      { org: "example", workspaceSlug: "shop" },
      {
        verifyRoutes: true,
        retry: "build",
        fetch: async (_url, init) => {
          const { query, variables } = JSON.parse(init.body);
          expect(validate(schema, parse(query)).map((error) => error.message)).toEqual([]);
          const after = variables.after ?? null;
          cursors.push(after);
          const id = after ? "last" : "first";
          const listPage = {
            items: [{ id, slug: "/" + id, publishedAt: "2026-12-01", updatedAt: null, order: 0 }],
            hasMore: !after,
            nextCursor: after ? null : "more",
          };
          return Response.json({ data: { public: { page: { listPage } } } });
        },
      },
    );
    expect(cursors).toEqual([null, "more", null, "more"]);
    expect(pages.map((page) => page.slug)).toEqual(["/first", "/last"]);
  });

  it("exports at least one operation", () => {
    expect(ops.length).toBeGreaterThan(0);
  });

  it.each(ops)("%s is valid", (_name, op) => {
    const errors = validate(schema, parse(op));
    expect(errors.map((e) => e.message)).toEqual([]);
  });

  function selectionsDeprecatedIn(
    against: GraphQLSchema,
    op: string,
  ): string[] {
    const typeInfo = new TypeInfo(against);
    const hits: string[] = [];
    visit(
      parse(op),
      visitWithTypeInfo(typeInfo, {
        Field(node) {
          const def = typeInfo.getFieldDef();
          if (def?.deprecationReason) {
            hits.push(`${typeInfo.getParentType()?.name}.${node.name.value}`);
          }
        },
      }),
    );
    return hits;
  }

  it("sees a deprecated selection, and only that one", () => {
    const fixture = buildSchema(`
      type Query { thing: Thing }
      type Thing { old: Boolean @deprecated(reason: "read new") new: Boolean }
    `);

    expect(selectionsDeprecatedIn(fixture, "{ thing { old new } }")).toEqual([
      "Thing.old",
    ]);
    expect(selectionsDeprecatedIn(fixture, "{ thing { new } }")).toEqual([]);
  });

  it.each(ops)("%s selects nothing the backend has deprecated", (_name, op) => {
    expect(selectionsDeprecatedIn(schema, op)).toEqual([]);
  });
});

// Validating the document alone proves nothing about what goes inside an input
// object variable: a required field the backend adds, or one this client stops
// sending, is invisible to `validate`. These coerce the payloads the tools
// actually build.
const mediaInput = {
  pathname: "ws/8f3a1c2b-photo.png",
  filename: "photo.png",
  type: "image",
  mimeType: "image/png",
  size: 1024,
};
const PAYLOADS: Array<[string, string, Record<string, unknown>]> = [
  ["UploadMediaInput", "UploadMediaInput", mediaInput],
  [
    "UploadMediaInput with metadata",
    "UploadMediaInput",
    { ...mediaInput, alt: "Annual report", folderId: "folder", tags: ["report"] },
  ],
  [
    "UpdatePageLayoutInput (region settings)",
    "UpdatePageLayoutInput",
    {
      pageId: "p1",
      expectedVersion: 7,
      layoutRegionSettings: [{ region: "sidebar", values: { width: "wide" } }],
    },
  ],
  [
    "SetProductVariantsInput",
    "SetProductVariantsInput",
    {
      recordId: "r1",
      variants: [
        {
          selections: { size: "M" },
          sku: "TEE-M",
          price: 4900,
          inventory: 3,
          tiers: [{ minQty: 10, price: 4500 }],
        },
        { selections: { size: "L" }, sku: null, price: 5200, inventory: null },
      ],
    },
  ],
  [
    "MarkOrderPaidInput with paidAt (CMS-2309)",
    "MarkOrderPaidInput",
    {
      orderId: "o1",
      amount: 100,
      reference: "r1",
      provider: "manual",
      paidAt: "2026-11-20T09:30:00.000Z",
    },
  ],
  [
    "RecordOrderPaymentInput with paidAt (CMS-2309)",
    "RecordOrderPaymentInput",
    {
      orderId: "o1",
      amount: 100,
      reference: "r1",
      paidAt: "2026-11-20T09:30:00.000Z",
    },
  ],
  [
    "RecordOrderInvoiceInput with issuedAt (CMS-2309)",
    "RecordOrderInvoiceInput",
    {
      orderId: "o1",
      number: "FV/1/2026",
      issuedAt: "2026-11-20T09:30:00.000Z",
    },
  ],
  [
    "CreateShipmentInput with shippedAt and deliveredAt (CMS-2309)",
    "CreateShipmentInput",
    {
      orderId: "o1",
      status: "delivered",
      shippedAt: "2026-11-20T09:30:00.000Z",
      deliveredAt: "2026-11-22T14:00:00.000Z",
    },
  ],
  [
    "UpdateShipmentInput with shippedAt and deliveredAt (CMS-2309)",
    "UpdateShipmentInput",
    {
      orderId: "o1",
      shipmentId: "s1",
      status: "delivered",
      shippedAt: "2026-11-20T09:30:00.000Z",
      deliveredAt: "2026-11-22T14:00:00.000Z",
    },
  ],
];

describe("MCP variable payloads satisfy the backend SDL", () => {
  it.each(PAYLOADS)("%s is complete", (_name, typeName, payload) => {
    const type = schema.getType(typeName);
    if (!type || !isInputObjectType(type)) {
      throw new Error(`${typeName} is not an input object in the SDL`);
    }

    const errors: string[] = [];
    coerceInputValue(payload, type, (path, _value, error) => {
      errors.push(`${path.join(".")}: ${error.message}`);
    });

    expect(errors).toEqual([]);
  });
});
