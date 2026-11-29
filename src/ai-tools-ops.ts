import { putObject } from "./put-object.js";
import type { CmssyApi } from "./graphql-client.js";
import {
  LOCAL_UPLOAD_POLICY,
  mediaTypeFromMime,
  resolveUploadSource,
  type UploadSourcePolicy,
} from "./media-upload.js";
import type {
  RegionSettingsEntry,
  ResolvedRegion,
  Workspace,
} from "./types.js";
import type {
  BlockTypeDefinition,
  BlockUsageReport,
  ModelDetail,
  ImportResult,
  RecordBulkUpdateResult,
  ModelSummary,
  ProductBulkDeleteResult,
  ProductBulkJob,
  RecordImportJob,
  RecordImportRowPage,
  PageRestored,
  TrashedPageSummary,
  ProposedField,
  ProposedFieldOption,
  FieldText,
  WorkspaceOps,
  MediaTrashListResult,
  CustomerSummary,
  CustomerAccountRequestResult,
  OrderShipment,
  OrderReturn,
  OrderInvoice,
  OrderPayment,
  PriceListSummary,
  PriceListEntry,
  CompanyTaxPreferences,
  PriceDisplayMode,
  TaxRoundingMethod,
  TaxBreakdown,
  PriceListChannel,
  PriceListCurrencyCount,
  CurrencyAmount,
  CurrencyPrice,
  VariantCurrencyPrices,
  PriceListSource,
  SalesChannelPriceList,
  SalesChannelSummary,
  ChannelPriceAccess,
  OrderChannel,
  OrderPriceListRef,
  OrderPricingChain,
  CompanyVatProfile,
  OrderTaxTreatment,
} from "@cmssy/ai-tools";
import {
  BLOCK_USAGE_QUERY,
  MODEL_DEFINITION_BY_ID_QUERY,
  MODEL_LOOKUP_BY_ID_QUERY,
  MODEL_DEFINITIONS_BY_SLUG_INDEX_QUERY,
  MODEL_DEFINITIONS_QUERY,
  MODEL_RECORDS_QUERY,
  MEDIA_ASSETS_QUERY,
  AUTHORIZE_MEDIA_UPLOAD_MUTATION,
  REGISTER_MEDIA_UPLOAD_MUTATION,
  UPDATE_MEDIA_MUTATION,
  MEDIA_FOLDERS_QUERY,
  CREATE_MEDIA_FOLDER_MUTATION,
  UPDATE_MEDIA_FOLDER_MUTATION,
  DELETE_MEDIA_FOLDER_MUTATION,
  DELETE_MEDIA_MUTATION,
  MEDIA_TRASH_QUERY,
  RESTORE_MEDIA_MUTATION,
  MEMBERS_QUERY,
  ROLES_QUERY,
  CUSTOMERS_QUERY,
  CUSTOMER_BY_ID_QUERY,
  SUSPEND_CUSTOMER_MUTATION,
  UNSUSPEND_CUSTOMER_MUTATION,
  SET_CUSTOMER_COMPANY_ROLE_MUTATION,
  SEND_CUSTOMER_PASSWORD_RESET_MUTATION,
  RESEND_CUSTOMER_VERIFICATION_MUTATION,
  UNLOCK_CUSTOMER_MUTATION,
  FORMS_QUERY,
  ORDERS_QUERY,
  SALES_REPORT_QUERY,
  DISCOUNTS_QUERY,
  CREATE_MODEL_RECORD_MUTATION,
  CREATE_DISCOUNT_MUTATION,
  SAVE_PAGE_MUTATION,
  CREATE_FORM_MUTATION,
  CREATE_MODEL_DEFINITION_MUTATION,
  UPDATE_MODEL_DEFINITION_MUTATION,
  MODEL_RECORD_BY_ID_QUERY,
  PATCH_MODEL_RECORD_MUTATION,
  UPDATE_MODEL_RECORD_STATUS_MUTATION,
  SET_MODEL_RECORD_PUBLISHED_MUTATION,
  DELETE_MODEL_DEFINITION_MUTATION,
  DELETE_MODEL_RECORD_MUTATION,
  IMPORT_MODEL_RECORDS_MUTATION,
  BULK_UPDATE_MODEL_RECORDS_MUTATION,
  PAGES_QUERY,
  PAGE_BY_ID_QUERY,
  PAGE_PUBLISHED_QUERY,
  PAGE_RESOLVED_LAYOUTS_QUERY,
  PAGE_VERSION_QUERY,
  PAGE_TYPES_QUERY,
  CREATE_PAGE_TYPE_MUTATION,
  PAGE_TYPE_QUERY,
  UPDATE_PAGE_TYPE_MUTATION,
  DELETE_PAGE_TYPE_MUTATION,
  UPDATE_PAGE_SETTINGS_MUTATION,
  UPDATE_PAGE_LAYOUT_MUTATION,
  DEV_DRAFT_QUERY,
  SAVE_DEV_DRAFT_MUTATION,
  PROMOTE_DEV_DRAFT_MUTATION,
  PUBLISH_PAGE_CONTENT_MUTATION,
  PUBLISH_PAGE_LAYOUT_MUTATION,
  TAKE_OVER_PAGE_LOCK_MUTATION,
  TOGGLE_PUBLISH_MUTATION,
  REVERT_CONTENT_TO_PUBLISHED_MUTATION,
  REVERT_LAYOUT_TO_PUBLISHED_MUTATION,
  REMOVE_PAGE_MUTATION,
  PAGE_TRASH_QUERY,
  RESTORE_PAGE_MUTATION,
  PATCH_BLOCK_CONTENT_MUTATION,
  SITE_CONFIG_QUERY,
  SITE_DEFAULT_LANGUAGE_QUERY,
  BLOCK_MANIFEST_QUERY,
  CURRENT_WORKSPACE_QUERY,
  FORM_BY_ID_QUERY,
  UPDATE_FORM_MUTATION,
  DELETE_FORM_MUTATION,
  FORM_SUBMISSIONS_QUERY,
  FORM_SUBMISSION_BY_ID_QUERY,
  UPDATE_FORM_SUBMISSION_STATUS_MUTATION,
  DELETE_FORM_SUBMISSION_MUTATION,
  ORDER_BY_ID_QUERY,
  ORDER_PIPELINE_QUERY,
  CREATE_MANUAL_ORDER_MUTATION,
  EDIT_ORDER_MUTATION,
  UPDATE_ORDER_DETAILS_MUTATION,
  MARK_ORDER_PAID_MUTATION,
  RECORD_ORDER_PAYMENT_MUTATION,
  REFUND_ORDER_MUTATION,
  CANCEL_ORDER_MUTATION,
  CLOSE_ORDER_MUTATION,
  REOPEN_ORDER_MUTATION,
  CREATE_SHIPMENT_MUTATION,
  CREATE_RETURN_MUTATION,
  APPROVE_RETURN_MUTATION,
  REJECT_RETURN_MUTATION,
  CANCEL_RETURN_MUTATION,
  RECEIVE_RETURN_MUTATION,
  REFUND_RETURN_MUTATION,
  COMPLETE_RETURN_MUTATION,
  UPDATE_RETURN_TRACKING_MUTATION,
  UPDATE_SHIPMENT_MUTATION,
  SET_ORDER_PIPELINE_STAGE_MUTATION,
  RECORD_ORDER_INVOICE_MUTATION,
  RECORD_ORDER_INVOICE_CORRECTION_MUTATION,
  DISCOUNT_BY_ID_QUERY,
  UPDATE_DISCOUNT_MUTATION,
  SET_DISCOUNT_ENABLED_MUTATION,
  EMAIL_CONFIGURATIONS_QUERY,
  WEBHOOK_ENDPOINTS_QUERY,
  WEBHOOK_DELIVERIES_QUERY,
  WEBHOOK_EVENT_TYPES_QUERY,
  CREATE_WEBHOOK_ENDPOINT_MUTATION,
  UPDATE_WEBHOOK_ENDPOINT_MUTATION,
  REDELIVER_WEBHOOK_DELIVERY_MUTATION,
  ROTATE_WEBHOOK_SECRET_MUTATION,
  DELETE_WEBHOOK_ENDPOINT_MUTATION,
  ADMIN_CARTS_QUERY,
  PRODUCT_CATALOG_QUERY,
  BULK_UPDATE_PRODUCT_RECORDS_MUTATION,
  BULK_DELETE_PRODUCT_RECORDS_MUTATION,
  START_PRODUCT_BULK_DELETE_MUTATION,
  START_PRODUCT_BULK_UPDATE_MUTATION,
  PRODUCT_BULK_JOB_QUERY,
  ACTIVE_PRODUCT_BULK_JOB_QUERY,
  LATEST_PRODUCT_BULK_JOB_QUERY,
  CANCEL_PRODUCT_BULK_JOB_MUTATION,
  RESUME_PRODUCT_BULK_JOB_MUTATION,
  CREATE_RECORD_IMPORT_MUTATION,
  APPEND_RECORD_IMPORT_ROWS_MUTATION,
  START_RECORD_IMPORT_MUTATION,
  CONFIRM_RECORD_IMPORT_MUTATION,
  CANCEL_RECORD_IMPORT_MUTATION,
  RESUME_RECORD_IMPORT_MUTATION,
  RECORD_IMPORT_JOB_QUERY,
  ACTIVE_RECORD_IMPORT_QUERY,
  LATEST_RECORD_IMPORT_QUERY,
  RECORD_IMPORT_ROWS_QUERY,
  SET_PRODUCT_TIERS_MUTATION,
  SET_PRODUCT_CURRENCY_PRICES_MUTATION,
  SET_PRODUCT_VARIANTS_MUTATION,
  UPDATE_CART_CONFIG_MUTATION,
  CLEAR_CART_CONFIG_MUTATION,
  SET_CUSTOMER_PRICE_LIST_MUTATION,
  PRICE_LISTS_QUERY,
  PRICE_LIST_BY_ID_QUERY,
  PRICE_LIST_ENTRIES_QUERY,
  CREATE_PRICE_LIST_MUTATION,
  UPDATE_PRICE_LIST_MUTATION,
  DELETE_PRICE_LIST_MUTATION,
  DELETE_CARTS_MUTATION,
  SET_PRICE_LIST_ENTRY_MUTATION,
  SET_PRICE_LIST_ENTRIES_MUTATION,
  REMOVE_PRICE_LIST_ENTRIES_MUTATION,
  SET_RECORD_PRICE_LIST_MUTATION,
  SET_RECORD_PRICE_DISPLAY_MODE_MUTATION,
  SET_RECORD_TAX_ROUNDING_METHOD_MUTATION,
  SALES_CHANNELS_QUERY,
  SALES_CHANNEL_BY_ID_QUERY,
  CREATE_SALES_CHANNEL_MUTATION,
  UPDATE_SALES_CHANNEL_MUTATION,
  DELETE_SALES_CHANNEL_MUTATION,
  SET_RECORD_VAT_ID_MUTATION,
  SET_RECORD_VAT_VERIFIED_MUTATION,
  SET_RECORD_TAX_EXEMPTION_MUTATION,
} from "./queries.js";

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

interface CompanyTaxPreferencesRow {
  id: string;
  priceDisplayMode?: PriceDisplayMode | null;
  taxRoundingMethod?: TaxRoundingMethod | null;
}

function toCompanyTaxPreferences(
  row: CompanyTaxPreferencesRow,
): CompanyTaxPreferences {
  return {
    id: row.id,
    priceDisplayMode: row.priceDisplayMode ?? null,
    taxRoundingMethod: row.taxRoundingMethod ?? null,
  };
}

interface CompanyVatRow {
  vatId?: string | null;
  vatCountry?: string | null;
  vatVerifiedAt?: string | null;
  vatVerifiedBy?: string | null;
  taxExemptReason?: string | null;
}

function toCompanyVat(row: CompanyVatRow): Omit<CompanyVatProfile, "id"> {
  return {
    vatId: row.vatId ?? null,
    vatCountry: row.vatCountry ?? null,
    vatVerifiedAt: row.vatVerifiedAt ?? null,
    vatVerifiedBy: row.vatVerifiedBy ?? null,
    taxExemptReason: row.taxExemptReason ?? null,
  };
}

function toCompanyVatProfile(
  row: CompanyVatRow & { id: string },
): CompanyVatProfile {
  return { id: row.id, ...toCompanyVat(row) };
}

interface ProposedFieldLike {
  type: string;
  relationTo?: string;
  fields?: ProposedFieldLike[];
  itemFields?: ProposedFieldLike[];
}

export function toPropertyFields<T extends ProposedFieldLike>(
  fields: T[],
): T[] {
  return fields.map((field) => ({
    ...field,
    ...(field.relationTo
      ? { relationTo: `model:${field.relationTo.replace(/^model:/, "")}` }
      : {}),
    ...(field.fields !== undefined
      ? { fields: toPropertyFields(field.fields) }
      : {}),
    ...(field.itemFields !== undefined
      ? { itemFields: toPropertyFields(field.itemFields) }
      : {}),
  }));
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/^[0-9]/, "m$&");
  return slug || "model";
}

const isEmpty = (obj: unknown) =>
  obj == null ||
  (typeof obj === "object" && Object.keys(obj as object).length === 0);

function toRelativeSlug(slug: string): string {
  if (slug === "/") return "/";
  return "/" + slug.split("/").filter(Boolean).pop();
}

function expectedVersionOf(page: {
  version?: string | number | null;
}): number | undefined {
  return page?.version != null ? Number(page.version) : undefined;
}

function withBlockWarnings<T extends object>(
  base: T,
  warnings: string[] | null | undefined,
): T & { blockWarnings?: string[] } {
  return warnings && warnings.length
    ? { ...base, blockWarnings: warnings }
    : base;
}

interface WarnedWrite {
  blockWarnings?: string[] | null;
}

function applyBlockUpdate(
  block: Record<string, unknown> & { id: string },
  content: Record<string, unknown>,
  settings: Record<string, unknown> | undefined,
  mode: "merge" | "replace",
): Record<string, unknown> & { id: string } {
  const updated = { ...block };
  if (mode === "replace") {
    updated.content = content;
  } else {
    const mergedContent = {
      ...((updated.content as Record<string, unknown>) ?? {}),
    };
    for (const [lang, langContent] of Object.entries(content)) {
      if (
        typeof langContent === "object" &&
        langContent !== null &&
        typeof mergedContent[lang] === "object" &&
        mergedContent[lang] !== null
      ) {
        mergedContent[lang] = {
          ...(mergedContent[lang] as Record<string, unknown>),
          ...(langContent as Record<string, unknown>),
        };
      } else {
        mergedContent[lang] = langContent;
      }
    }
    updated.content = mergedContent;
  }
  if (settings) {
    updated.settings =
      mode === "replace"
        ? settings
        : {
            ...((updated.settings as Record<string, unknown>) ?? {}),
            ...settings,
          };
  }
  const trans = updated.translations as
    Record<string, { status: string }> | undefined;
  if (trans) {
    for (const lang of Object.keys(content)) {
      if (trans[lang]) trans[lang] = { status: "completed" };
    }
  }
  return updated;
}

interface PageDoc {
  id: string;
  name: string;
  slug: string;
  published?: boolean;
  pageType?: string | null;
  parentId?: string | null;
  blocks?: Array<Record<string, unknown> & { id: string }>;
  layoutBlocks?: Array<Record<string, unknown> & { id: string }>;
  layoutRegionSettings?: RegionSettingsEntry[] | null;
  customFields?: unknown;
  displayName?: Record<string, string> | null;
  seoTitle?: Record<string, string> | null;
  seoDescription?: Record<string, string> | null;
  seoKeywords?: string[] | null;
  version?: number | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

async function loadPage(
  client: CmssyApi,
  pageId: string,
): Promise<PageDoc | null> {
  const data = await client.query<{ page: { get: PageDoc | null } }>(
    PAGE_BY_ID_QUERY,
    { pageId },
  );
  return data.page.get;
}

async function loadResolvedRegions(
  client: CmssyApi,
  pageId: string,
): Promise<ResolvedRegion[]> {
  const data = await client.query<{
    page: { resolvedLayouts: ResolvedRegion[] };
  }>(PAGE_RESOLVED_LAYOUTS_QUERY, { pageId });
  return data.page.resolvedLayouts;
}

// Lightweight read for version-only guards - skips the full blocks/layout
// payload PAGE_BY_ID_QUERY pulls in.
async function loadPageVersion(
  client: CmssyApi,
  pageId: string,
): Promise<{ id: string; version?: number | null } | null> {
  const data = await client.query<{
    page: { get: { id: string; version?: number | null } | null };
  }>(PAGE_VERSION_QUERY, { pageId });
  return data.page.get;
}

interface ResolvedModel {
  id: string;
  name: string;
  displayField: string | null;
}

async function fetchModelById(
  client: CmssyApi,
  id: string,
): Promise<ResolvedModel | null> {
  const data = await client.query<{
    model: {
      get: {
        id: string;
        name: string;
        displayField?: string | null;
      } | null;
    };
  }>(MODEL_LOOKUP_BY_ID_QUERY, { id });
  if (!data.model.get) return null;
  return {
    id: data.model.get.id,
    name: data.model.get.name,
    displayField: data.model.get.displayField ?? null,
  };
}

// Discounts are addressed by CODE far more often than by id - a code is what
// the shopper types and what every tool description promises. The backend only
// takes an id, so resolve the code here rather than returning "not found" for
// a discount that plainly exists.
async function resolveDiscountId(
  client: CmssyApi,
  idOrSlug: string,
): Promise<string | null> {
  if (OBJECT_ID_RE.test(idOrSlug)) return idOrSlug;
  const res = await client.query<{
    discount: { list: { items: Array<{ id: string; code: string }> } };
  }>(DISCOUNTS_QUERY, { search: idOrSlug, limit: 50, offset: 0 });
  const match = res.discount.list.items.find(
    (d) => d.code.toLowerCase() === idOrSlug.toLowerCase(),
  );
  return match?.id ?? null;
}

async function resolveModel(
  client: CmssyApi,
  idOrSlug: string,
): Promise<ResolvedModel | null> {
  if (OBJECT_ID_RE.test(idOrSlug)) {
    const byId = await fetchModelById(client, idOrSlug);
    if (byId) return byId;
  }
  const index = await client.query<{
    model: { list: Array<{ id: string; slug: string }> };
  }>(MODEL_DEFINITIONS_BY_SLUG_INDEX_QUERY);
  const match = index.model.list.find((m) => m.slug === idOrSlug);
  if (!match) return null;
  return fetchModelById(client, match.id);
}

interface RawModelDefinition {
  id: string;
  urlPattern?: string | null;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  displayField: string | null;
  recordCount: number | null;
  defaultSort: { field: string; direction: "asc" | "desc" } | null;
  statusField: {
    enabled?: boolean;
    values?: string[];
    defaultValue?: string | null;
    transitions?: Array<{ from: string; to: string[] }>;
  } | null;
  fields: RawPropertyField[] | null;
  product: ModelDetail["product"];
  auth: ModelDetail["auth"];
  company?: ModelDetail["company"];
  uniqueFields?: string[] | null;
  updatedAt: string | null;
}

/** What list_models fetches: auth without its heavy email settings. */
interface RawModelListItem extends Omit<RawModelDefinition, "auth"> {
  auth: Omit<NonNullable<ModelDetail["auth"]>, "email"> | null;
}

interface RawCustomer {
  id: string;
  modelId: string;
  modelSlug: string;
  modelName: string;
  identity: string;
  displayName: string;
  status: CustomerSummary["status"];
  verified: boolean;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  company: { id: string; name: string | null } | null;
  companyRole: string | null;
  priceList?: CustomerSummary["priceList"];
  effectivePriceList?: CustomerSummary["effectivePriceList"];
  orderStats: CustomerSummary["orderStats"];
  createdAt: string | null;
  updatedAt: string | null;
}

interface RawAccountRequestResult {
  endpointSubscribed: boolean;
  emailDelivery: CustomerAccountRequestResult["emailDelivery"];
  customer: RawCustomer;
}

function toAccountRequestResult(
  raw: RawAccountRequestResult,
): CustomerAccountRequestResult {
  return {
    customer: toCustomerSummary(raw.customer),
    endpointSubscribed: raw.endpointSubscribed,
    emailDelivery: {
      status: raw.emailDelivery.status,
      error: raw.emailDelivery.error ?? null,
    },
  };
}

function toCustomerSummary(c: RawCustomer): CustomerSummary {
  return {
    id: c.id,
    modelId: c.modelId,
    modelSlug: c.modelSlug,
    modelName: c.modelName,
    identity: c.identity,
    displayName: c.displayName,
    status: c.status,
    verified: c.verified,
    lockedUntil: c.lockedUntil ?? null,
    lastLoginAt: c.lastLoginAt ?? null,
    company: c.company ?? null,
    companyRole: c.companyRole ?? null,
    priceList: c.priceList ?? null,
    effectivePriceList: c.effectivePriceList ?? null,
    orderStats: c.orderStats ?? null,
    createdAt: c.createdAt ?? null,
    updatedAt: c.updatedAt ?? null,
  };
}

interface RawPriceList {
  id: string;
  name: string;
  percentOff: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  overrideCount: number;
  overrideCountByCurrency?: PriceListCurrencyCount[] | null;
  assignedCount: number;
  channels?: PriceListChannel[] | null;
  createdAt: string | null;
  updatedAt: string | null;
}

function toPriceListSummary(p: RawPriceList): PriceListSummary {
  return {
    id: p.id,
    name: p.name,
    percentOff: p.percentOff,
    startsAt: p.startsAt ?? null,
    endsAt: p.endsAt ?? null,
    active: p.active,
    overrideCount: p.overrideCount,
    overrideCountByCurrency: p.overrideCountByCurrency ?? [],
    assignedCount: p.assignedCount,
    channels: p.channels ?? [],
    createdAt: p.createdAt ?? null,
    updatedAt: p.updatedAt ?? null,
  };
}

interface RawSalesChannelPriceList {
  id: string;
  name: string;
  startsAt?: string | null;
  endsAt?: string | null;
  active: boolean;
}

function toSalesChannelPriceList(
  p: RawSalesChannelPriceList,
): SalesChannelPriceList {
  return {
    id: p.id,
    name: p.name,
    startsAt: p.startsAt ?? null,
    endsAt: p.endsAt ?? null,
    active: p.active,
  };
}

interface RawSalesChannel {
  id: string;
  key: string;
  name: string;
  currency: string;
  displayMode: PriceDisplayMode;
  priceAccess: ChannelPriceAccess;
  activeCartCount: number;
  activePriceList?: RawSalesChannelPriceList | null;
  priceLists?: RawSalesChannelPriceList[] | null;
  nextChangeAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

function toSalesChannelSummary(c: RawSalesChannel): SalesChannelSummary {
  return {
    id: c.id,
    key: c.key,
    name: c.name,
    currency: c.currency,
    displayMode: c.displayMode,
    priceAccess: c.priceAccess,
    activeCartCount: c.activeCartCount,
    activePriceList: c.activePriceList
      ? toSalesChannelPriceList(c.activePriceList)
      : null,
    priceLists: (c.priceLists ?? []).map(toSalesChannelPriceList),
    nextChangeAt: c.nextChangeAt ?? null,
    createdAt: c.createdAt ?? null,
    updatedAt: c.updatedAt ?? null,
  };
}

interface RawPriceListEntry {
  id: string;
  priceListId: string;
  recordId: string;
  variantKey: string | null;
  price: number;
  tiers: PriceListEntry["tiers"] | null;
  minQuantity: number | null;
  maxQuantity: number | null;
  currency: string | null;
  recordMissing: boolean;
}

function toPriceListEntry(e: RawPriceListEntry): PriceListEntry {
  return {
    id: e.id,
    priceListId: e.priceListId,
    recordId: e.recordId,
    variantKey: e.variantKey ?? null,
    price: e.price,
    tiers: e.tiers ?? [],
    minQuantity: e.minQuantity ?? null,
    maxQuantity: e.maxQuantity ?? null,
    currency: e.currency ?? null,
    recordMissing: e.recordMissing,
  };
}

interface RawPropertyField {
  key: string;
  label: FieldText;
  type: string;
  required: boolean | null;
  hidden?: boolean | null;
  memberCanSet?: boolean | null;
  localized?: boolean | null;
  description?: FieldText | null;
  defaultValue?: string | null;
  options?: ProposedFieldOption[] | null;
  fields?: RawPropertyField[] | null;
  itemType?: string | null;
  itemFields?: RawPropertyField[] | null;
  relationTo?: string | null;
  relationType?: string | null;
  acceptedTypes?: string[] | null;
  multiple?: boolean | null;
  schemaProperty?: string | null;
  minLength?: number | null;
  maxLength?: number | null;
  minValue?: number | null;
  maxValue?: number | null;
  pattern?: string | null;
  minItems?: number | null;
  maxItems?: number | null;
  maxDecimals?: number | null;
  maxSize?: number | null;
  validationMessage?: string | null;
  validation?: StoredFieldValidation | null;
}

interface StoredFieldValidation {
  minLength?: number | null;
  maxLength?: number | null;
  min?: number | null;
  max?: number | null;
  pattern?: string | null;
  minItems?: number | null;
  maxItems?: number | null;
  maxDecimals?: number | null;
  maxSize?: number | null;
  message?: string | null;
}

const FIELD_RULES = [
  ["minLength", "minLength"],
  ["maxLength", "maxLength"],
  ["minValue", "min"],
  ["maxValue", "max"],
  ["pattern", "pattern"],
  ["minItems", "minItems"],
  ["maxItems", "maxItems"],
  ["maxDecimals", "maxDecimals"],
  ["maxSize", "maxSize"],
  ["validationMessage", "message"],
] as const satisfies ReadonlyArray<
  readonly [keyof RawPropertyField, keyof StoredFieldValidation]
>;

function fieldRules(f: RawPropertyField): Partial<ProposedField> {
  const rules: Record<string, unknown> = {};
  for (const [key, storedKey] of FIELD_RULES) {
    const value = f[key] ?? f.validation?.[storedKey];
    if (value != null) rules[key] = value;
  }
  return rules as Partial<ProposedField>;
}

const stripModelPrefix = (target: string) => target.replace(/^model:/, "");
const keepRelationTarget = (target: string) => target;

export function toProposedFields(
  fields: RawPropertyField[],
  relationTarget: (target: string) => string = stripModelPrefix,
): ProposedField[] {
  return fields.map((f) => ({
    key: f.key,
    label: f.label,
    type: f.type as ProposedField["type"],
    required: f.required ?? false,
    ...(f.hidden != null ? { hidden: f.hidden } : {}),
    ...(f.memberCanSet != null ? { memberCanSet: f.memberCanSet } : {}),
    ...(f.description != null ? { description: f.description } : {}),
    ...(f.defaultValue != null ? { defaultValue: f.defaultValue } : {}),
    ...(f.options && f.options.length > 0 ? { options: f.options } : {}),
    ...(f.itemType != null
      ? { itemType: f.itemType as ProposedField["type"] }
      : {}),
    ...(f.relationTo != null
      ? { relationTo: relationTarget(f.relationTo) }
      : {}),
    ...(f.relationType != null
      ? { relationType: f.relationType as ProposedField["relationType"] }
      : {}),
    ...(f.acceptedTypes && f.acceptedTypes.length > 0
      ? { acceptedTypes: f.acceptedTypes }
      : {}),
    ...(f.multiple != null ? { multiple: f.multiple } : {}),
    ...(f.localized ? { localized: true } : {}),
    ...(f.schemaProperty != null ? { schemaProperty: f.schemaProperty } : {}),
    ...fieldRules(f),
    ...(Array.isArray(f.fields) && f.fields.length > 0
      ? { fields: toProposedFields(f.fields, relationTarget) }
      : {}),
    ...(Array.isArray(f.itemFields) && f.itemFields.length > 0
      ? { itemFields: toProposedFields(f.itemFields, relationTarget) }
      : {}),
  }));
}

function toModelSummary(m: RawModelListItem): ModelSummary {
  return {
    id: m.id,
    name: m.name,
    slug: m.slug,
    description: m.description ?? null,
    fieldCount: m.fields?.length ?? 0,
  };
}

function toModelDetail(m: RawModelDefinition): ModelDetail {
  return {
    id: m.id,
    name: m.name,
    slug: m.slug,
    description: m.description ?? null,
    displayField: m.displayField ?? null,
    icon: m.icon ?? null,
    color: m.color ?? null,
    recordCount: m.recordCount ?? null,
    defaultSort: m.defaultSort ?? null,
    statusField: m.statusField
      ? {
          enabled: m.statusField.enabled,
          values: m.statusField.values,
          defaultValue: m.statusField.defaultValue ?? undefined,
          transitions: m.statusField.transitions,
        }
      : null,
    product: m.product ?? null,
    auth: m.auth ?? null,
    company: m.company ?? null,
    uniqueFields: m.uniqueFields ?? [],
    urlPattern: m.urlPattern ?? null,
    fields: toProposedFields(m.fields ?? []),
    updatedAt: m.updatedAt ?? null,
  };
}

export function createMcpWorkspaceOps(
  client: CmssyApi,
  uploadPolicy: UploadSourcePolicy = LOCAL_UPLOAD_POLICY,
): WorkspaceOps {
  const ws = client.workspaceId;
  return {
    models: {
      list: async () => {
        const res = await client.query<{
          model: { list: RawModelListItem[] };
        }>(MODEL_DEFINITIONS_QUERY);
        return res.model.list.map(toModelSummary);
      },
      get: async (idOrSlug) => {
        const resolved = await resolveModel(client, idOrSlug);
        if (!resolved) return null;
        const res = await client.query<{
          model: { get: RawModelDefinition | null };
        }>(MODEL_DEFINITION_BY_ID_QUERY, { id: resolved.id });
        if (!res.model.get) return null;
        return toModelDetail(res.model.get);
      },
      listRecords: async (modelIdOrSlug, options) => {
        const model = await resolveModel(client, modelIdOrSlug);
        if (!model) return null;
        const res = await client.query<{
          record: {
            list: {
              items: Array<{
                id: string;
                modelId: string;
                status?: string | null;
                published: boolean;
                publicUrl?: string | null;
                data?: Record<string, unknown> | null;
                createdAt?: string | null;
                updatedAt?: string | null;
              }>;
              total: number;
              hasMore: boolean;
              nextCursor?: string | null;
            };
          };
        }>(MODEL_RECORDS_QUERY, {
          modelId: model.id,
          filter: options?.filter,
          sort: options?.sort,
          limit: options?.limit,
          offset: options?.offset,
          after: options?.after,
          populate: options?.populate,
          locale: options?.locale,
        });
        return {
          modelId: model.id,
          items: res.record.list.items.map((r) => ({
            id: r.id,
            modelId: r.modelId,
            status: r.status ?? null,
            published: r.published,
            data: r.data ?? {},
            url: r.publicUrl ?? null,
            createdAt: r.createdAt ?? null,
            updatedAt: r.updatedAt ?? null,
          })),
          total: res.record.list.total,
          hasMore: res.record.list.hasMore,
          nextCursor: res.record.list.nextCursor ?? null,
        };
      },
      create: async (input) => {
        const mutationInput: Record<string, unknown> = {
          name: input.name,
          slug: input.slug ?? slugify(input.name),
          fields: toPropertyFields(input.fields),
        };
        if (input.description !== undefined)
          mutationInput.description = input.description;
        if (input.icon !== undefined) mutationInput.icon = input.icon;
        if (input.color !== undefined) mutationInput.color = input.color;
        if (input.displayField !== undefined)
          mutationInput.displayField = input.displayField;
        if (input.defaultSort !== undefined)
          mutationInput.defaultSort = input.defaultSort;
        if (input.statusField !== undefined)
          mutationInput.statusField = input.statusField;
        if (input.product !== undefined) mutationInput.product = input.product;
        if (input.auth !== undefined) mutationInput.auth = input.auth;
        if (input.company !== undefined) mutationInput.company = input.company;
        if (input.uniqueFields !== undefined)
          mutationInput.uniqueFields = input.uniqueFields;
        if (input.deliveryAccess !== undefined)
          mutationInput.deliveryAccess = input.deliveryAccess;
        if (input.urlPattern !== undefined)
          mutationInput.urlPattern = input.urlPattern;
        const res = await client.query<{
          model: {
            create: {
              id: string;
              name: string;
              slug: string;
              fields?: unknown[] | null;
            };
          };
        }>(CREATE_MODEL_DEFINITION_MUTATION, { input: mutationInput });
        const m = res.model.create;
        return {
          id: m.id,
          name: m.name,
          slug: m.slug,
          fieldCount: m.fields?.length ?? 0,
        };
      },
      update: async (idOrSlug, patch) => {
        const model = await resolveModel(client, idOrSlug);
        if (!model) return null;
        const input: Record<string, unknown> = { id: model.id };
        for (const key of [
          "name",
          "slug",
          "description",
          "icon",
          "color",
          "displayField",
          "defaultSort",
          "fields",
          "statusField",
          "product",
          "auth",
          "company",
          "uniqueFields",
          "deliveryAccess",
          "urlPattern",
        ] as const) {
          if (patch[key] !== undefined) input[key] = patch[key];
        }
        if (patch.expectedUpdatedAt != null) {
          input.expectedUpdatedAt = patch.expectedUpdatedAt;
        }
        if (patch.fields !== undefined) {
          input.fields = toPropertyFields(patch.fields);
        }
        const res = await client.query<{
          model: {
            update: {
              id: string;
              name: string;
              slug: string;
              fields?: unknown[] | null;
            } | null;
          };
        }>(UPDATE_MODEL_DEFINITION_MUTATION, { input });
        if (!res.model.update) return null;
        const m = res.model.update;
        return {
          id: m.id,
          name: m.name,
          slug: m.slug,
          fieldCount: m.fields?.length ?? 0,
        };
      },
      updateRecord: async (recordId, { data, status, published }) => {
        const recRes = await client.query<{
          record: {
            get: {
              id: string;
              modelId: string;
              data?: Record<string, unknown> | null;
              publicUrl?: string | null;
            } | null;
          };
        }>(MODEL_RECORD_BY_ID_QUERY, { id: recordId });
        if (!recRes.record.get) return null;
        const rec = recRes.record.get;
        const model = await resolveModel(client, rec.modelId);
        let currentData: Record<string, unknown> = rec.data ?? {};
        let currentUrl: string | null = rec.publicUrl ?? null;
        if (status !== undefined) {
          const res = await client.query<{
            record: {
              setStatus: {
                id: string;
                data?: Record<string, unknown> | null;
                publicUrl?: string | null;
              } | null;
            };
          }>(UPDATE_MODEL_RECORD_STATUS_MUTATION, {
            input: { id: recordId, status },
          });
          if (!res.record.setStatus) return null;
          currentData = res.record.setStatus.data ?? currentData;
          currentUrl = res.record.setStatus.publicUrl ?? null;
        }
        if (data !== undefined) {
          const res = await client.query<{
            record: {
              patch: {
                id: string;
                data?: Record<string, unknown> | null;
                publicUrl?: string | null;
              } | null;
            };
          }>(PATCH_MODEL_RECORD_MUTATION, {
            input: { id: recordId, data },
          });
          if (!res.record.patch) return null;
          currentData = res.record.patch.data ?? currentData;
          currentUrl = res.record.patch.publicUrl ?? null;
        }
        if (published !== undefined) {
          const res = await client.query<{
            record: {
              setPublished: { id: string; publicUrl?: string | null } | null;
            };
          }>(SET_MODEL_RECORD_PUBLISHED_MUTATION, { id: recordId, published });
          if (!res.record.setPublished) return null;
          currentUrl = res.record.setPublished.publicUrl ?? null;
        }
        const display = model?.displayField;
        const label =
          display && typeof currentData[display] === "string"
            ? (currentData[display] as string)
            : (model?.name ?? "Record");
        return {
          id: recordId,
          label,
          modelName: model?.name ?? "Record",
          modelId: rec.modelId,
          url: currentUrl,
        };
      },
      createRecord: async (modelIdOrSlug, data, published) => {
        const model = await resolveModel(client, modelIdOrSlug);
        if (!model) return null;
        const res = await client.query<{
          record: { create: { id: string; publicUrl?: string | null } };
        }>(CREATE_MODEL_RECORD_MUTATION, {
          input: {
            modelId: model.id,
            data,
            ...(published !== undefined ? { published } : {}),
          },
        });
        const display = model.displayField;
        const label =
          display && typeof data[display] === "string"
            ? (data[display] as string)
            : model.name;
        return {
          id: res.record.create.id,
          label,
          modelName: model.name,
          modelId: model.id,
          url: res.record.create.publicUrl ?? null,
        };
      },
      getRecord: async (recordId) => {
        const res = await client.query<{
          record: {
            get:
              | (CompanyVatRow & {
                  id: string;
                  modelId: string;
                  status?: string | null;
                  published: boolean;
                  publicUrl?: string | null;
                  data?: Record<string, unknown> | null;
                  currencyPrices?: CurrencyPrice[] | null;
                  variantCurrencyPrices?: VariantCurrencyPrices[] | null;
                  createdAt?: string | null;
                  updatedAt?: string | null;
                })
              | null;
          };
        }>(MODEL_RECORD_BY_ID_QUERY, { id: recordId });
        const r = res.record.get;
        if (!r) return null;
        return {
          id: r.id,
          modelId: r.modelId,
          status: r.status ?? null,
          published: r.published,
          data: r.data ?? {},
          ...toCompanyVat(r),
          currencyPrices: r.currencyPrices ?? [],
          variantCurrencyPrices: r.variantCurrencyPrices ?? [],
          url: r.publicUrl ?? null,
          createdAt: r.createdAt ?? null,
          updatedAt: r.updatedAt ?? null,
        };
      },
      delete: async (idOrSlug) => {
        const model = await resolveModel(client, idOrSlug);
        if (!model) return { deleted: false };
        const res = await client.query<{
          model: { delete: { deleted: boolean } };
        }>(DELETE_MODEL_DEFINITION_MUTATION, { id: model.id });
        return { deleted: Boolean(res.model.delete.deleted) };
      },
      deleteRecord: async (recordId, options) => {
        const res = await client.query<{
          record: { delete: { deleted: boolean } };
        }>(DELETE_MODEL_RECORD_MUTATION, {
          id: recordId,
          force: options?.force ?? false,
        });
        return { deleted: Boolean(res.record.delete.deleted) };
      },
      importRecords: async (modelIdOrSlug, rows, options) => {
        const model = await resolveModel(client, modelIdOrSlug);
        if (!model) throw new Error(`Model "${modelIdOrSlug}" not found`);
        const res = await client.query<{
          record: { import: ImportResult };
        }>(IMPORT_MODEL_RECORDS_MUTATION, {
          input: {
            modelId: model.id,
            rows,
            ...(options?.upsertKey != null
              ? { upsertKey: options.upsertKey }
              : {}),
          },
        });
        return res.record.import;
      },
      bulkUpdateRecords: async (modelIdOrSlug, selection, patch, cursor) => {
        const model = await resolveModel(client, modelIdOrSlug);
        if (!model) return null;
        const res = await client.query<{
          record: { bulkUpdate: RecordBulkUpdateResult };
        }>(BULK_UPDATE_MODEL_RECORDS_MUTATION, {
          input: {
            modelId: model.id,
            ...selection,
            ...(patch.data !== undefined ? { data: patch.data } : {}),
            ...(patch.status !== undefined ? { status: patch.status } : {}),
            ...(patch.published !== undefined
              ? { published: patch.published }
              : {}),
            ...(cursor !== undefined ? { cursor } : {}),
          },
        });
        return res.record.bulkUpdate;
      },
    },
    recordImports: {
      create: async (modelId, options) => {
        const res = await client.query<{
          recordImport: { create: RecordImportJob };
        }>(CREATE_RECORD_IMPORT_MUTATION, {
          modelId,
          ...(options?.upsertKey != null
            ? { upsertKey: options.upsertKey }
            : {}),
          ...(options?.onInvalid != null
            ? { onInvalid: options.onInvalid }
            : {}),
        });
        return res.recordImport.create;
      },
      appendRows: async (jobId, offset, rows) => {
        const res = await client.query<{
          recordImport: { appendRows: RecordImportJob };
        }>(APPEND_RECORD_IMPORT_ROWS_MUTATION, { jobId, offset, rows });
        return res.recordImport.appendRows;
      },
      start: async (jobId, expectedRows) => {
        const res = await client.query<{
          recordImport: { start: RecordImportJob };
        }>(START_RECORD_IMPORT_MUTATION, { jobId, expectedRows });
        return res.recordImport.start;
      },
      confirm: async (jobId) => {
        const res = await client.query<{
          recordImport: { confirm: RecordImportJob };
        }>(CONFIRM_RECORD_IMPORT_MUTATION, { jobId });
        return res.recordImport.confirm;
      },
      cancel: async (jobId) => {
        const res = await client.query<{
          recordImport: { cancel: RecordImportJob };
        }>(CANCEL_RECORD_IMPORT_MUTATION, { jobId });
        return res.recordImport.cancel;
      },
      resume: async (jobId) => {
        const res = await client.query<{
          recordImport: { resume: RecordImportJob };
        }>(RESUME_RECORD_IMPORT_MUTATION, { jobId });
        return res.recordImport.resume;
      },
      job: async (id) => {
        const res = await client.query<{
          recordImport: { job: RecordImportJob | null };
        }>(RECORD_IMPORT_JOB_QUERY, { id });
        return res.recordImport.job;
      },
      active: async (modelId) => {
        const res = await client.query<{
          recordImport: { active: RecordImportJob | null };
        }>(ACTIVE_RECORD_IMPORT_QUERY, { modelId });
        return res.recordImport.active;
      },
      latest: async (modelId) => {
        const res = await client.query<{
          recordImport: { latest: RecordImportJob | null };
        }>(LATEST_RECORD_IMPORT_QUERY, { modelId });
        return res.recordImport.latest;
      },
      rows: async (jobId, status, options) => {
        const res = await client.query<{
          recordImport: { rows: RecordImportRowPage };
        }>(RECORD_IMPORT_ROWS_QUERY, {
          jobId,
          status,
          ...(options?.after !== undefined ? { after: options.after } : {}),
          ...(options?.limit !== undefined ? { limit: options.limit } : {}),
        });
        return res.recordImport.rows;
      },
    },
    pages: {
      search: async (query) => {
        const res = await client.query<{
          page: {
            list: Array<{
              id: string;
              name: string;
              slug: string;
              published: boolean;
            }>;
          };
        }>(PAGES_QUERY, { search: query });
        return res.page.list.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          published: p.published,
        }));
      },
      create: async (input) => {
        const mutationInput: Record<string, unknown> = {
          name: input.name,
          slug: input.slug,
        };
        if (input.description !== undefined)
          mutationInput.description = input.description;
        if (input.parentId !== undefined)
          mutationInput.parentId = input.parentId;
        if (input.pageType !== undefined)
          mutationInput.pageType = input.pageType;
        if (input.displayName !== undefined)
          mutationInput.displayName = input.displayName;
        if (input.seoTitle !== undefined)
          mutationInput.seoTitle = input.seoTitle;
        if (input.seoDescription !== undefined)
          mutationInput.seoDescription = input.seoDescription;
        if (input.customFields !== undefined)
          mutationInput.customFields = input.customFields;
        const res = await client.query<{
          page: { save: { id: string; name: string } & WarnedWrite };
        }>(SAVE_PAGE_MUTATION, { input: mutationInput });
        return withBlockWarnings(
          { id: res.page.save.id, name: res.page.save.name },
          res.page.save.blockWarnings,
        );
      },
      resolveId: async (idOrSlug) => {
        const page =
          (await loadPageVersion(client, idOrSlug)) ??
          (idOrSlug.startsWith("/")
            ? null
            : await loadPageVersion(client, `/${idOrSlug}`));
        return page?.id ?? null;
      },
      get: async (idOrSlug) => {
        const page = await loadPage(client, idOrSlug);
        if (!page) return null;
        const regions = await loadResolvedRegions(client, page.id);
        const detail = {
          id: page.id,
          name: page.name,
          slug: page.slug,
          published: Boolean(page.published),
          pageType: page.pageType ?? null,
          parentId: page.parentId ?? null,
          blocks: page.blocks ?? null,
          layoutBlocks: page.layoutBlocks ?? null,
          customFields: page.customFields ?? null,
          displayName: page.displayName ?? null,
          seoTitle: page.seoTitle ?? null,
          seoDescription: page.seoDescription ?? null,
          seoKeywords: page.seoKeywords ?? null,
          version: page.version ?? 0,
          regionSettings: page.layoutRegionSettings ?? [],
          resolvedRegions: regions,
          createdAt: page.createdAt ?? null,
          updatedAt: page.updatedAt ?? null,
        };
        return detail;
      },
      list: async (search) => {
        const res = await client.query<{
          page: {
            list: Array<{
              id: string;
              name: string;
              slug: string;
              published?: boolean;
            }>;
          };
        }>(PAGES_QUERY, search ? { search } : {});
        return res.page.list.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          published: Boolean(p.published),
        }));
      },
      listTypes: async () => {
        const res = await client.query<{
          pageType: {
            list: Array<{
              id: string;
              name: string;
              slug: string;
              urlPrefix?: string | null;
              allowChildren?: boolean;
            }>;
          };
        }>(PAGE_TYPES_QUERY);
        return res.pageType.list.map((t) => ({
          id: t.id,
          name: t.name,
          slug: t.slug,
          urlPrefix: t.urlPrefix ?? null,
          allowChildren: Boolean(t.allowChildren),
        }));
      },
      updateBlocks: async (pageId, blocks) => {
        const page = await loadPage(client, pageId);
        if (!page) throw new Error("Page not found");
        const existing = page.blocks ?? [];
        const merged = (
          blocks as Array<Record<string, unknown> & { id: string }>
        ).map((block) => {
          const prev = existing.find((b) => b.id === block.id);
          if (!prev) return block;
          return {
            ...block,
            content: isEmpty(block.content) ? prev.content : block.content,
            settings: isEmpty(block.settings) ? prev.settings : block.settings,
            style: block.style ?? prev.style,
            advanced: block.advanced ?? prev.advanced,
            translations: isEmpty(block.translations)
              ? prev.translations
              : block.translations,
            defaultLanguage: block.defaultLanguage ?? prev.defaultLanguage,
            metadata: block.metadata ?? prev.metadata,
            blockVersion: block.blockVersion ?? prev.blockVersion,
          };
        });
        const res = await client.query<{
          page: { save: { id: string } & WarnedWrite };
        }>(SAVE_PAGE_MUTATION, {
          input: {
            id: pageId,
            name: page.name,
            slug: toRelativeSlug(page.slug),
            parentId: page.parentId ?? undefined,
            blocks: merged,
            expectedVersion: expectedVersionOf(page),
          },
        });
        return withBlockWarnings(
          { id: res.page.save.id },
          res.page.save.blockWarnings,
        );
      },
      updateSettings: async (pageId, settings) => {
        // Read-modify-write: carry the current version as expectedVersion so the
        // write honors the optimistic-concurrency guard (required once the
        // backend's ENFORCE_PAGE_VERSION_GUARD is on). Version-only read.
        const page = await loadPageVersion(client, pageId);
        if (!page) throw new Error("Page not found");
        const input: Record<string, unknown> = { id: pageId };
        for (const key of [
          "name",
          "slug",
          "parentId",
          "order",
          "displayName",
          "seoTitle",
          "seoDescription",
          "seoKeywords",
          "customFields",
        ] as const) {
          if (settings[key] !== undefined) input[key] = settings[key];
        }
        const ev = expectedVersionOf(page);
        if (ev !== undefined) input.expectedVersion = ev;
        const res = await client.query<{
          page: { updateSettings: { id: string } | null };
        }>(UPDATE_PAGE_SETTINGS_MUTATION, { input });
        if (!res.page.updateSettings) throw new Error("Page not found");
        return { id: res.page.updateSettings.id };
      },
      createType: async (input) => {
        const mutationInput: Record<string, unknown> = {
          name: input.name,
          slug: input.slug,
        };
        if (input.description !== undefined)
          mutationInput.description = input.description;
        if (input.icon !== undefined) mutationInput.icon = input.icon;
        if (input.urlPrefix !== undefined)
          mutationInput.urlPrefix = input.urlPrefix;
        if (input.allowChildren !== undefined)
          mutationInput.allowChildren = input.allowChildren;
        if (input.fields !== undefined) mutationInput.fields = input.fields;
        const res = await client.query<{
          pageType: { create: { id: string; name: string; slug: string } };
        }>(CREATE_PAGE_TYPE_MUTATION, { input: mutationInput });
        return {
          id: res.pageType.create.id,
          name: res.pageType.create.name,
          slug: res.pageType.create.slug,
        };
      },
      getType: async (pageTypeId) => {
        const res = await client.query<{
          pageType: {
            get: {
              id: string;
              name: string;
              slug: string;
              description?: string | null;
              icon?: string | null;
              schemaType?: string | null;
              urlPrefix?: string | null;
              allowChildren?: boolean | null;
              allowedChildTypes?: string[] | null;
              defaultPublished?: boolean | null;
              isSystem?: boolean | null;
              fields?: RawPropertyField[] | null;
            } | null;
          };
        }>(PAGE_TYPE_QUERY, { pageTypeId });
        const type = res.pageType.get;
        if (!type) return null;
        return {
          id: type.id,
          name: type.name,
          slug: type.slug,
          description: type.description ?? null,
          icon: type.icon ?? null,
          urlPrefix: type.urlPrefix ?? null,
          allowChildren: Boolean(type.allowChildren),
          allowedChildTypes: type.allowedChildTypes ?? [],
          defaultPublished: Boolean(type.defaultPublished),
          schemaType: type.schemaType ?? null,
          isSystem: Boolean(type.isSystem),
          fields: toProposedFields(type.fields ?? [], keepRelationTarget),
        };
      },
      updateType: async (input) => {
        const mutationInput: Record<string, unknown> = { id: input.pageTypeId };
        if (input.name !== undefined) mutationInput.name = input.name;
        if (input.slug !== undefined) mutationInput.slug = input.slug;
        if (input.description !== undefined)
          mutationInput.description = input.description;
        if (input.icon !== undefined) mutationInput.icon = input.icon;
        if (input.urlPrefix !== undefined)
          mutationInput.urlPrefix = input.urlPrefix;
        if (input.allowChildren !== undefined)
          mutationInput.allowChildren = input.allowChildren;
        if (input.fields !== undefined) mutationInput.fields = input.fields;
        const res = await client.query<{
          pageType: {
            update: { id: string; name: string; slug: string } | null;
          };
        }>(UPDATE_PAGE_TYPE_MUTATION, { input: mutationInput });
        const updated = res.pageType.update;
        if (!updated) throw new Error("Page type not found");
        return {
          id: updated.id,
          name: updated.name,
          slug: updated.slug,
        };
      },
      deleteType: async (pageTypeId) => {
        const res = await client.query<{
          pageType: { delete: { id: string; deleted: boolean } };
        }>(DELETE_PAGE_TYPE_MUTATION, { id: pageTypeId });
        return {
          id: res.pageType.delete.id,
          deleted: res.pageType.delete.deleted,
        };
      },
      publish: async (pageId) => {
        const page = await client.query<{
          page: {
            get: {
              id: string;
              published?: boolean;
              hasUnpublishedContentChanges?: boolean;
              hasUnpublishedLayoutChanges?: boolean;
            } | null;
          };
        }>(PAGE_BY_ID_QUERY, { pageId });
        if (!page.page.get) throw new Error("Page not found");
        if (
          page.page.get.published &&
          !page.page.get.hasUnpublishedContentChanges &&
          !page.page.get.hasUnpublishedLayoutChanges
        ) {
          return { id: pageId };
        }
        await client.query(PUBLISH_PAGE_CONTENT_MUTATION, { id: pageId });
        let res: { page: { publishLayout: { id: string } | null } };
        try {
          res = await client.query<{
            page: { publishLayout: { id: string } | null };
          }>(PUBLISH_PAGE_LAYOUT_MUTATION, { id: pageId });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          throw new Error(
            `Content published, but the layout axis failed and is still unpublished: ${message}. Note: re-running publish also re-publishes the current content draft, so publish any pending content edits first.`,
          );
        }
        if (!res.page.publishLayout) {
          throw new Error(
            "Content published, but the layout axis returned no result and is still unpublished. Note: re-running publish also re-publishes the current content draft, so publish any pending content edits first.",
          );
        }
        return { id: res.page.publishLayout.id };
      },
      unpublish: async (pageId) => {
        const current = await client.query<{
          page: { get: { id: string; published: boolean } | null };
        }>(PAGE_PUBLISHED_QUERY, { pageId });
        if (!current.page.get) throw new Error("Page not found");
        if (!current.page.get.published) return { id: current.page.get.id };
        const res = await client.query<{
          page: { togglePublish: { id: string } | null };
        }>(TOGGLE_PUBLISH_MUTATION, { id: pageId });
        if (!res.page.togglePublish) throw new Error("Page not found");
        return { id: res.page.togglePublish.id };
      },
      takeOverLock: async (pageId) => {
        const res = await client.query<{
          page: {
            takeOverLock: {
              lockHolderId: string | null;
              lockHeldByMe: boolean;
            };
          };
        }>(TAKE_OVER_PAGE_LOCK_MUTATION, { pageId });
        const lock = res.page.takeOverLock;
        return {
          pageId,
          lockHolderId: lock.lockHolderId,
          lockHeldByMe: lock.lockHeldByMe,
        };
      },
      revert: async (pageId) => {
        await client.query(REVERT_CONTENT_TO_PUBLISHED_MUTATION, {
          id: pageId,
        });
        await client.query(REVERT_LAYOUT_TO_PUBLISHED_MUTATION, { id: pageId });
        return { id: pageId };
      },
      deletePage: async (pageId) => {
        const res = await client.query<{
          page: { delete: { deleted: boolean } };
        }>(REMOVE_PAGE_MUTATION, { id: pageId });
        return { deleted: Boolean(res.page.delete.deleted) };
      },
      listTrash: async () => {
        const res = await client.query<{
          page: { trash: TrashedPageSummary[] };
        }>(PAGE_TRASH_QUERY);
        return res.page.trash;
      },
      restore: async (trashId) => {
        const res = await client.query<{
          page: { restore: PageRestored };
        }>(RESTORE_PAGE_MUTATION, { id: trashId });
        return res.page.restore;
      },
      updateLayout: async (pageId, layout) => {
        // Need the version for the guard either way; only pull the full page
        // (heavy) when there are layoutBlocks to merge against the draft. An
        // empty array still clears the layout but needs no merge/full fetch.
        const hasBlocksToMerge = (layout.layoutBlocks?.length ?? 0) > 0;
        const page = hasBlocksToMerge
          ? await loadPage(client, pageId)
          : await loadPageVersion(client, pageId);
        if (!page) throw new Error("Page not found");
        let mergedLayoutBlocks = layout.layoutBlocks;
        if (hasBlocksToMerge && layout.layoutBlocks) {
          const existing = (page as PageDoc).layoutBlocks ?? [];
          mergedLayoutBlocks = layout.layoutBlocks.map((block) => {
            const prev = existing.find(
              (b) => b.id === (block as { id?: string }).id,
            );
            if (!prev) return block;
            return {
              ...block,
              content: isEmpty(block.content) ? prev.content : block.content,
              settings: isEmpty(block.settings)
                ? prev.settings
                : block.settings,
              translations: isEmpty(block.translations)
                ? prev.translations
                : block.translations,
            };
          });
        }
        const input: Record<string, unknown> = { pageId };
        if (mergedLayoutBlocks !== undefined)
          input.layoutBlocks = mergedLayoutBlocks;
        if (layout.layoutOverrides !== undefined)
          input.layoutOverrides = layout.layoutOverrides;
        if (layout.inheritsLayout !== undefined)
          input.inheritsLayout = layout.inheritsLayout;
        const ev = expectedVersionOf(page);
        if (ev !== undefined) input.expectedVersion = ev;
        const res = await client.query<{
          page: { updateLayout: ({ id: string } & WarnedWrite) | null };
        }>(UPDATE_PAGE_LAYOUT_MUTATION, { input });
        if (!res.page.updateLayout) throw new Error("Page not found");
        return withBlockWarnings(
          { id: res.page.updateLayout.id },
          res.page.updateLayout.blockWarnings,
        );
      },
      addBlock: async (pageId, block, layoutRegion, position) => {
        const page = await loadPage(client, pageId);
        if (!page) throw new Error("Page not found");
        const ev = expectedVersionOf(page);
        const configData = await client.query<{
          siteConfig: {
            get: {
              defaultLanguage?: string;
              enabledLanguages?: string[];
            } | null;
          };
        }>(SITE_CONFIG_QUERY);
        const defaultLanguage =
          configData.siteConfig.get?.defaultLanguage ?? "en";
        const enabledLanguages = configData.siteConfig.get
          ?.enabledLanguages ?? [defaultLanguage];
        const content = block.content as Record<string, unknown>;
        const translations: Record<string, { status: string }> = {};
        for (const lang of enabledLanguages) {
          translations[lang] = {
            status: content[lang] ? "completed" : "not_translated",
          };
        }
        const newBlockId = crypto.randomUUID();
        const newBlock = {
          ...block,
          id: newBlockId,
          translations,
          defaultLanguage,
        };
        if (layoutRegion) {
          const existingLayout = page.layoutBlocks ?? [];
          const maxOrder = existingLayout
            .filter((b) => (b as { region?: string }).region === layoutRegion)
            .reduce(
              (max, b) => Math.max(max, (b as { order?: number }).order ?? -1),
              -1,
            );
          const newLayoutBlock = {
            ...newBlock,
            region: layoutRegion,
            order: maxOrder + 1,
            isActive: true,
          };
          const res = await client.query<{
            page: { updateLayout: ({ id: string } & WarnedWrite) | null };
          }>(UPDATE_PAGE_LAYOUT_MUTATION, {
            input: {
              pageId,
              layoutBlocks: [...existingLayout, newLayoutBlock],
              ...(ev !== undefined ? { expectedVersion: ev } : {}),
            },
          });
          if (!res.page.updateLayout) throw new Error("Failed to add block");
          return withBlockWarnings(
            { pageId, blockId: newBlockId },
            res.page.updateLayout.blockWarnings,
          );
        }
        const blocks = [...(page.blocks ?? [])];
        if (
          position !== undefined &&
          position >= 0 &&
          position < blocks.length
        ) {
          blocks.splice(position, 0, newBlock);
        } else {
          blocks.push(newBlock);
        }
        const saved = await client.query<{
          page: { save: WarnedWrite };
        }>(SAVE_PAGE_MUTATION, {
          input: {
            id: pageId,
            name: page.name,
            slug: toRelativeSlug(page.slug),
            parentId: page.parentId ?? undefined,
            blocks,
            expectedVersion: ev,
          },
        });
        return withBlockWarnings(
          { pageId, blockId: newBlockId },
          saved.page.save.blockWarnings,
        );
      },
      getDevDraft: async (pageId) => {
        const page = await loadPageVersion(client, pageId);
        if (!page) throw new Error("Page not found");
        const res = await client.query<{
          page: {
            devDraft: {
              pageId: string;
              updatedAt: string | null;
              blocks: unknown;
            } | null;
          };
        }>(DEV_DRAFT_QUERY, { pageId: page.id });
        const draft = res.page.devDraft;
        if (!draft) return null;
        return {
          pageId: page.id,
          blocks: draft.blocks,
          updatedAt: draft.updatedAt ?? null,
        };
      },
      saveDevDraft: async (pageId, blocks) => {
        const page = await loadPageVersion(client, pageId);
        if (!page) throw new Error("Page not found");
        const res = await client.query<{
          page: { saveDevDraft: WarnedWrite };
        }>(SAVE_DEV_DRAFT_MUTATION, {
          input: { pageId: page.id, blocks },
        });
        return withBlockWarnings(
          { id: page.id },
          res.page.saveDevDraft.blockWarnings,
        );
      },
      promoteDevDraft: async (pageId, options) => {
        const page = await loadPageVersion(client, pageId);
        if (!page) throw new Error("Page not found");
        const res = await client.query<{
          page: { promoteDevDraft: ({ id: string } & WarnedWrite) | null };
        }>(PROMOTE_DEV_DRAFT_MUTATION, {
          input: {
            pageId: page.id,
            ...(expectedVersionOf(page) !== undefined
              ? { expectedVersion: expectedVersionOf(page) }
              : {}),
            ...(options?.force ? { force: true } : {}),
          },
        });
        if (!res.page.promoteDevDraft) {
          throw new Error("No dev draft to promote");
        }
        return withBlockWarnings(
          { id: res.page.promoteDevDraft.id },
          res.page.promoteDevDraft.blockWarnings,
        );
      },
      updateBlock: async (
        pageId,
        blockId,
        content,
        settings,
        mode = "merge",
        target,
      ) => {
        const page = await loadPage(client, pageId);
        if (!page) throw new Error("Page not found");
        if (target === "devDraft") {
          const overlay = await client.query<{
            page: {
              devDraft: {
                blocks: Array<Record<string, unknown> & { id: string }>;
              } | null;
            };
          }>(DEV_DRAFT_QUERY, { pageId: page.id });
          const base = overlay.page.devDraft?.blocks ?? page.blocks ?? [];
          const idx = base.findIndex((b) => b.id === blockId);
          if (idx === -1) {
            throw new Error("Block not found in the dev draft");
          }
          const blocks = [...base];
          blocks[idx] = applyBlockUpdate(
            { ...blocks[idx]! },
            content,
            settings,
            mode,
          );
          const saved = await client.query<{
            page: { saveDevDraft: WarnedWrite };
          }>(SAVE_DEV_DRAFT_MUTATION, {
            input: { pageId: page.id, blocks },
          });
          return withBlockWarnings(
            { pageId: page.id, blockId },
            saved.page.saveDevDraft.blockWarnings,
          );
        }
        const ev = expectedVersionOf(page);
        const contentIdx = (page.blocks ?? []).findIndex(
          (b) => b.id === blockId,
        );
        const layoutIdx =
          contentIdx === -1
            ? (page.layoutBlocks ?? []).findIndex((b) => b.id === blockId)
            : -1;
        if (contentIdx === -1 && layoutIdx === -1) {
          throw new Error("Block not found on page");
        }
        const isLayout = layoutIdx !== -1;
        const targetArray = isLayout
          ? [...(page.layoutBlocks ?? [])]
          : [...(page.blocks ?? [])];
        const targetIndex = isLayout ? layoutIdx : contentIdx;
        targetArray[targetIndex] = applyBlockUpdate(
          { ...targetArray[targetIndex] } as Record<string, unknown> & {
            id: string;
          },
          content,
          settings,
          mode,
        );
        let blockWarnings: string[] | null | undefined;
        if (isLayout) {
          const res = await client.query<{
            page: { updateLayout: ({ id: string } & WarnedWrite) | null };
          }>(UPDATE_PAGE_LAYOUT_MUTATION, {
            input: {
              pageId,
              layoutBlocks: targetArray,
              ...(ev !== undefined ? { expectedVersion: ev } : {}),
            },
          });
          if (!res.page.updateLayout) throw new Error("Failed to update block");
          blockWarnings = res.page.updateLayout.blockWarnings;
        } else {
          const res = await client.query<{
            page: { save: WarnedWrite };
          }>(SAVE_PAGE_MUTATION, {
            input: {
              id: pageId,
              name: page.name,
              slug: toRelativeSlug(page.slug),
              parentId: page.parentId ?? undefined,
              blocks: targetArray,
              expectedVersion: ev,
            },
          });
          blockWarnings = res.page.save.blockWarnings;
        }
        return withBlockWarnings({ pageId, blockId }, blockWarnings);
      },
      patchBlock: async (
        pageId,
        blockId,
        locale,
        operations,
        fieldPath,
        expectedVersion,
      ) => {
        // Read-modify-write fallback: when the caller didn't pin a version,
        // load the current one so the guarded patch still lands (required once
        // the backend's ENFORCE_PAGE_VERSION_GUARD is on).
        let ev = expectedVersion;
        if (ev === undefined) {
          const page = await loadPageVersion(client, pageId);
          if (!page) throw new Error("Page not found");
          ev = expectedVersionOf(page);
        }
        const res = await client.query<{
          page: { patchBlockContent: ({ id: string } & WarnedWrite) | null };
        }>(PATCH_BLOCK_CONTENT_MUTATION, {
          input: {
            pageId,
            blockId,
            locale,
            ...(fieldPath ? { fieldPath } : {}),
            ...(ev !== undefined ? { expectedVersion: ev } : {}),
            operations,
          },
        });
        if (!res.page.patchBlockContent) {
          throw new Error("Page not found or patch failed");
        }
        return withBlockWarnings(
          { pageId, blockId },
          res.page.patchBlockContent.blockWarnings,
        );
      },
      removeBlock: async (pageId, blockId) => {
        const page = await loadPage(client, pageId);
        if (!page) throw new Error("Page not found");
        const ev = expectedVersionOf(page);
        const contentBlocks = (page.blocks ?? []).filter(
          (b) => b.id !== blockId,
        );
        if (contentBlocks.length < (page.blocks ?? []).length) {
          await client.query(SAVE_PAGE_MUTATION, {
            input: {
              id: pageId,
              name: page.name,
              slug: toRelativeSlug(page.slug),
              parentId: page.parentId ?? undefined,
              blocks: contentBlocks,
              expectedVersion: ev,
            },
          });
          return { pageId, blockId };
        }
        const layoutBlocks = (page.layoutBlocks ?? []).filter(
          (b) => b.id !== blockId,
        );
        if (layoutBlocks.length < (page.layoutBlocks ?? []).length) {
          const res = await client.query<{
            page: { updateLayout: { id: string } | null };
          }>(UPDATE_PAGE_LAYOUT_MUTATION, {
            input: {
              pageId,
              layoutBlocks,
              ...(ev !== undefined ? { expectedVersion: ev } : {}),
            },
          });
          if (!res.page.updateLayout) throw new Error("Failed to remove block");
          return { pageId, blockId };
        }
        throw new Error("Block not found on page");
      },
    },
    media: {
      list: async (limit, offset, after) => {
        const res = await client.query<{
          media: {
            list: {
              items: Array<{
                id: string;
                filename: string;
                type: string;
                url?: string | null;
                mimeType?: string | null;
                size?: number | null;
              }>;
              total: number;
              hasMore: boolean;
              nextCursor?: string | null;
            };
          };
        }>(MEDIA_ASSETS_QUERY, { limit, offset, after });
        return {
          items: res.media.list.items.map((m) => ({
            id: m.id,
            filename: m.filename,
            type: m.type,
            url: m.url ?? null,
            mimeType: m.mimeType ?? null,
            size: m.size ?? null,
          })),
          total: res.media.list.total,
          hasMore: res.media.list.hasMore,
          nextCursor: res.media.list.nextCursor ?? null,
        };
      },
      upload: async (input) => {
        const { bytes, filename, mimeType } = await resolveUploadSource(
          input,
          uploadPolicy,
        );
        const auth = await client.query<{
          media: {
            authorizeUpload: { pathname: string; uploadUrl: string };
          };
        }>(AUTHORIZE_MEDIA_UPLOAD_MUTATION, {
          filename,
          mimeType,
          size: bytes.byteLength,
        });
        const { pathname, uploadUrl } = auth.media.authorizeUpload;

        await putObject(uploadUrl, bytes, mimeType);

        const registered = await client.query<{
          media: {
            upload: {
              id: string;
              url: string | null;
              filename: string;
              type: string;
              mimeType: string | null;
              size: number | null;
            };
          };
        }>(REGISTER_MEDIA_UPLOAD_MUTATION, {
          input: {
            pathname,
            filename,
            type: mediaTypeFromMime(mimeType),
            mimeType,
            size: bytes.byteLength,
            ...(input.folderId ? { folderId: input.folderId } : {}),
            ...(input.tags?.length ? { tags: input.tags } : {}),
          },
        });
        const asset = registered.media.upload;

        if (input.alt) {
          const configData = await client.query<{
            siteConfig: { get: { defaultLanguage?: string } | null };
          }>(SITE_DEFAULT_LANGUAGE_QUERY);
          const locale = configData.siteConfig.get?.defaultLanguage ?? "en";
          await client.query<{ media: { update: { id: string } | null } }>(
            UPDATE_MEDIA_MUTATION,
            { id: asset.id, input: { alt: { [locale]: input.alt } } },
          );
        }

        return {
          id: asset.id,
          filename: asset.filename,
          type: asset.type,
          url: asset.url ?? null,
          mimeType: asset.mimeType ?? null,
          size: asset.size ?? null,
        };
      },
      listFolders: async (parentId) => {
        const res = await client.query<{
          media: {
            folders: {
              items: Array<{
                id: string;
                name: string;
                parentId?: string | null;
              }>;
              total: number;
            };
          };
        }>(MEDIA_FOLDERS_QUERY, { parentId: parentId ?? "" });
        return {
          items: res.media.folders.items.map((f) => ({
            id: f.id,
            name: f.name,
            parentId: f.parentId ?? null,
          })),
          total: res.media.folders.total,
        };
      },
      createFolder: async (input) => {
        const res = await client.query<{
          media: {
            createFolder: {
              id: string;
              name: string;
              parentId?: string | null;
            };
          };
        }>(CREATE_MEDIA_FOLDER_MUTATION, {
          input: {
            name: input.name,
            ...(input.parentId ? { parentId: input.parentId } : {}),
          },
        });
        const f = res.media.createFolder;
        return { id: f.id, name: f.name, parentId: f.parentId ?? null };
      },
      updateFolder: async (id, input) => {
        const res = await client.query<{
          media: {
            updateFolder: {
              id: string;
              name: string;
              parentId?: string | null;
            };
          };
        }>(UPDATE_MEDIA_FOLDER_MUTATION, {
          id,
          input: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.parentId !== undefined
              ? { parentId: input.parentId }
              : {}),
          },
        });
        const f = res.media.updateFolder;
        return { id: f.id, name: f.name, parentId: f.parentId ?? null };
      },
      deleteFolder: async (id, deleteContents, force) => {
        const res = await client.query<{
          media: { deleteFolder: { id: string; deleted: boolean } };
        }>(DELETE_MEDIA_FOLDER_MUTATION, {
          id,
          deleteContents: deleteContents ?? false,
          force: force ?? false,
        });
        return {
          id: res.media.deleteFolder.id,
          deleted: res.media.deleteFolder.deleted,
        };
      },
      move: async (ids, folderId) => {
        // The backend moves one asset per update(id, {folderId}); loop the ids.
        for (const id of ids) {
          await client.query<{ media: { update: { id: string } | null } }>(
            UPDATE_MEDIA_MUTATION,
            { id, input: { folderId } },
          );
        }
        return { moved: ids.length, folderId };
      },
      delete: async (ids, force) => {
        const res = await client.query<{
          media: { delete: { deletedCount: number } };
        }>(DELETE_MEDIA_MUTATION, { ids, force: force ?? false });
        return { deleted: res.media.delete.deletedCount };
      },
      listTrash: async (limit, offset, after) => {
        const res = await client.query<{
          media: { trash: MediaTrashListResult };
        }>(MEDIA_TRASH_QUERY, { limit, offset, after });
        return {
          ...res.media.trash,
          nextCursor: res.media.trash.nextCursor ?? null,
        };
      },
      restore: async (ids) => {
        const res = await client.query<{
          media: {
            restore: { restoredCount: number; movedToRootCount: number };
          };
        }>(RESTORE_MEDIA_MUTATION, { ids });
        return {
          restored: res.media.restore.restoredCount,
          movedToRoot: res.media.restore.movedToRootCount,
        };
      },
    },
    forms: {
      list: async (options) => {
        const res = await client.query<{
          form: {
            list: {
              forms: Array<{
                id: string;
                name: string;
                slug?: string | null;
                status: string;
                submissionCount?: number | null;
              }>;
              total: number;
              hasMore: boolean;
            };
          };
        }>(FORMS_QUERY, {
          status: options?.status,
          skip: options?.skip,
          limit: options?.limit,
        });
        return {
          items: res.form.list.forms.map((f) => ({
            id: f.id,
            name: f.name,
            slug: f.slug ?? null,
            status: f.status,
            submissionCount: f.submissionCount ?? null,
          })),
          total: res.form.list.total,
          hasMore: res.form.list.hasMore,
        };
      },
      create: async (input) => {
        const mutationInput: Record<string, unknown> = {
          name: input.name,
          slug: input.slug,
        };
        if (input.description !== undefined)
          mutationInput.description = input.description;
        if (input.fields !== undefined) mutationInput.fields = input.fields;
        if (input.settings !== undefined)
          mutationInput.settings = input.settings;
        const res = await client.query<{
          form: { create: { id: string; name: string } };
        }>(CREATE_FORM_MUTATION, { input: mutationInput });
        return { id: res.form.create.id, name: res.form.create.name };
      },
      get: async (idOrSlug) => {
        const res = await client.query<{
          form: {
            get: {
              id: string;
              name: string;
              slug: string;
              status?: string | null;
              fields?: unknown;
              settings?: unknown;
              submissionCount?: number | null;
            } | null;
          };
        }>(FORM_BY_ID_QUERY, { formId: idOrSlug });
        const f = res.form.get;
        if (!f) return null;
        return {
          id: f.id,
          name: f.name,
          slug: f.slug,
          status: f.status ?? null,
          fields: f.fields ?? null,
          settings: f.settings ?? null,
          submissionCount: f.submissionCount ?? null,
        };
      },
      update: async (idOrSlug, patch) => {
        const input: Record<string, unknown> = {};
        for (const key of [
          "name",
          "slug",
          "description",
          "status",
          "fields",
          "settings",
        ] as const) {
          if (patch[key] !== undefined) input[key] = patch[key];
        }
        const res = await client.query<{
          form: { update: { id: string } | null };
        }>(UPDATE_FORM_MUTATION, { formId: idOrSlug, input });
        return res.form.update ? { id: res.form.update.id } : null;
      },
      delete: async (idOrSlug) => {
        const res = await client.query<{
          form: { delete: { deleted: boolean } };
        }>(DELETE_FORM_MUTATION, { formId: idOrSlug });
        return { deleted: Boolean(res.form.delete.deleted) };
      },
      listSubmissions: async (options) => {
        const res = await client.query<{ form: { submissions: unknown } }>(
          FORM_SUBMISSIONS_QUERY,
          {
            ...(options?.formIdOrSlug ? { formId: options.formIdOrSlug } : {}),
            ...(options?.status ? { status: options.status } : {}),
            skip: options?.skip ?? 0,
            limit: options?.limit ?? 50,
          },
        );
        return res.form.submissions;
      },
      getSubmission: async (submissionId) => {
        const res = await client.query<{ form: { submission: unknown } }>(
          FORM_SUBMISSION_BY_ID_QUERY,
          { submissionId },
        );
        return res.form.submission;
      },
      updateSubmissionStatus: async (submissionId, status) => {
        const res = await client.query<{
          form: { setSubmissionStatus: boolean };
        }>(UPDATE_FORM_SUBMISSION_STATUS_MUTATION, { submissionId, status });
        return { ok: Boolean(res.form.setSubmissionStatus) };
      },
      deleteSubmission: async (submissionId) => {
        const res = await client.query<{
          form: { deleteSubmission: { deleted: boolean } };
        }>(DELETE_FORM_SUBMISSION_MUTATION, { submissionId });
        return { deleted: Boolean(res.form.deleteSubmission.deleted) };
      },
    },
    orders: {
      list: async (options) => {
        const res = await client.query<{
          order: {
            list: {
              items: Array<{
                id: string;
                orderNumber?: number | null;
                customerEmail?: string | null;
                customerId?: string | null;
                companyId?: string | null;
                companyName?: string | null;
                poNumber?: string | null;
                paymentStatus?: string | null;
                fulfillmentStatus?: string | null;
                deliveryStatus?: string | null;
                state?: string | null;
                total?: number | null;
                currency?: string | null;
                createdAt?: string | null;
              }>;
              total: number;
              hasMore: boolean;
              nextCursor?: string | null;
            };
          };
        }>(ORDERS_QUERY, {
          paymentStatus: options?.paymentStatus,
          fulfillmentStatus: options?.fulfillmentStatus,
          deliveryStatus: options?.deliveryStatus,
          state: options?.state,
          customerId: options?.customerId,
          companyId: options?.companyId,
          search: options?.search,
          pipelineStageId: options?.pipelineStageId,
          queue: options?.queue,
          currency: options?.currency,
          dateFrom: options?.dateFrom,
          dateTo: options?.dateTo,
          skip: options?.skip,
          limit: options?.limit,
          after: options?.after,
        });
        return {
          items: res.order.list.items.map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber ?? null,
            customerEmail: o.customerEmail ?? null,
            customerId: o.customerId ?? null,
            companyId: o.companyId ?? null,
            companyName: o.companyName ?? null,
            poNumber: o.poNumber ?? null,
            paymentStatus: o.paymentStatus ?? null,
            fulfillmentStatus: o.fulfillmentStatus ?? null,
            deliveryStatus: o.deliveryStatus ?? null,
            state: o.state ?? null,
            total: o.total ?? null,
            currency: o.currency ?? null,
            createdAt: o.createdAt ?? null,
          })),
          total: res.order.list.total,
          hasMore: res.order.list.hasMore,
          nextCursor: res.order.list.nextCursor ?? null,
        };
      },
      salesReport: async (options) => {
        const res = await client.query<{
          order: {
            salesReport: {
              rows: Array<{
                key?: string | null;
                label?: string | null;
                currency: string;
                quantity: number;
                netAmount: number;
                orderCount: number;
              }>;
              total: number;
              hasMore: boolean;
            };
          };
        }>(SALES_REPORT_QUERY, {
          groupBy: options.groupBy,
          sortBy: options.sortBy,
          dateFrom: options.dateFrom,
          dateTo: options.dateTo,
          state: options.state,
          paymentStatus: options.paymentStatus,
          fulfillmentStatus: options.fulfillmentStatus,
          currency: options.currency,
          companyId: options.companyId,
          customerId: options.customerId,
          sku: options.sku,
          skip: options.skip,
          limit: options.limit,
        });
        return {
          rows: res.order.salesReport.rows.map((r) => ({
            key: r.key ?? null,
            label: r.label ?? null,
            currency: r.currency,
            quantity: r.quantity,
            netAmount: r.netAmount,
            orderCount: r.orderCount,
          })),
          total: res.order.salesReport.total,
          hasMore: res.order.salesReport.hasMore,
        };
      },
      get: async (id) => {
        const res = await client.query<{
          order: {
            get: {
              id: string;
              orderNumber?: number | null;
              paymentStatus?: string | null;
              fulfillmentStatus?: string | null;
              deliveryStatus?: string | null;
              state?: string | null;
              fulfilledAt?: string | null;
              deliveredAt?: string | null;
              closedAt?: string | null;
              customerEmail?: string | null;
              customerId?: string | null;
              companyId?: string | null;
              companyName?: string | null;
              channel?: OrderChannel | null;
              priceList?: OrderPriceListRef | null;
              priceListName?: string | null;
              priceListSource?: PriceListSource | null;
              pricingChain?: OrderPricingChain | null;
              subtotal?: number | null;
              discount?: number | null;
              appliedDiscount?: {
                code: string;
                type: string;
                value: number;
                amount: number;
              } | null;
              shippingTotal?: number | null;
              shippingMethod?: unknown;
              tax?: number | null;
              total?: number | null;
              displayMode: PriceDisplayMode;
              taxRoundingMethod: TaxRoundingMethod;
              taxTreatment: OrderTaxTreatment;
              removedTax: number;
              amounts: TaxBreakdown;
              currency?: string | null;
              poNumber?: string | null;
              customerNote?: string | null;
              shippingAddress?: unknown;
              amountPaid?: number | null;
              balanceDue?: number | null;
              refundedAmount?: number | null;
              refundedAt?: string | null;
              refundReferences?: string[] | null;
              paidAt?: string | null;
              invoices?: OrderInvoice[] | null;
              items?: unknown;
              payments?: OrderPayment[] | null;
              shipments?: OrderShipment[] | null;
              returns?: OrderReturn[] | null;
              customFields?: Record<string, unknown> | null;
              createdAt?: string | null;
            } | null;
          };
        }>(ORDER_BY_ID_QUERY, { id });
        const o = res.order.get;
        if (!o) return null;
        return {
          id: o.id,
          orderNumber: o.orderNumber ?? null,
          paymentStatus: o.paymentStatus ?? null,
          fulfillmentStatus: o.fulfillmentStatus ?? null,
          deliveryStatus: o.deliveryStatus ?? null,
          state: o.state ?? null,
          fulfilledAt: o.fulfilledAt ?? null,
          deliveredAt: o.deliveredAt ?? null,
          closedAt: o.closedAt ?? null,
          customerEmail: o.customerEmail ?? null,
          customerId: o.customerId ?? null,
          companyId: o.companyId ?? null,
          companyName: o.companyName ?? null,
          channel: o.channel ?? null,
          priceList: o.priceList ?? null,
          priceListName: o.priceListName ?? null,
          priceListSource: o.priceListSource ?? null,
          pricingChain: o.pricingChain ?? null,
          subtotal: o.subtotal ?? null,
          discount: o.discount ?? null,
          appliedDiscount: o.appliedDiscount ?? null,
          shippingTotal: o.shippingTotal ?? null,
          shippingMethod: o.shippingMethod ?? null,
          tax: o.tax ?? null,
          total: o.total ?? null,
          displayMode: o.displayMode,
          taxRoundingMethod: o.taxRoundingMethod,
          taxTreatment: o.taxTreatment,
          removedTax: o.removedTax,
          amounts: o.amounts,
          currency: o.currency ?? null,
          poNumber: o.poNumber ?? null,
          customerNote: o.customerNote ?? null,
          shippingAddress: o.shippingAddress ?? null,
          amountPaid: o.amountPaid ?? null,
          balanceDue: o.balanceDue ?? null,
          refundedAmount: o.refundedAmount ?? null,
          refundedAt: o.refundedAt ?? null,
          refundReferences: o.refundReferences ?? [],
          paidAt: o.paidAt ?? null,
          invoices: o.invoices ?? [],
          items: o.items ?? null,
          payments: o.payments ?? [],
          shipments: o.shipments ?? [],
          returns: o.returns ?? [],
          customFields: o.customFields ?? {},
          createdAt: o.createdAt ?? null,
        };
      },
      getPipeline: async () => {
        const res = await client.query<{ order: { pipeline: unknown } }>(
          ORDER_PIPELINE_QUERY,
          {},
        );
        return res.order.pipeline;
      },
      createManual: async (
        customerEmail,
        items,
        customerId,
        shippingAddress,
        currency,
        idempotencyKey,
      ) => {
        const res = await client.query<{
          order: { create: { id: string; orderNumber?: number | null } };
        }>(CREATE_MANUAL_ORDER_MUTATION, {
          input: {
            customerEmail,
            customerId,
            items,
            shippingAddress,
            currency,
            idempotencyKey,
          },
        });
        const o = res.order.create;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      edit: async (orderId, items) => {
        const res = await client.query<{
          order: { updateItems: { id: string; orderNumber?: number | null } };
        }>(EDIT_ORDER_MUTATION, {
          input: { orderId, items },
        });
        const o = res.order.updateItems;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      updateDetails: async (orderId, details) => {
        const res = await client.query<{
          order: { updateDetails: { id: string; orderNumber?: number | null } };
        }>(UPDATE_ORDER_DETAILS_MUTATION, {
          input: { orderId, ...details },
        });
        const o = res.order.updateDetails;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      markPaid: async (orderId, payment) => {
        const res = await client.query<{
          order: { markPaid: { id: string; orderNumber?: number | null } };
        }>(MARK_ORDER_PAID_MUTATION, {
          input: {
            orderId,
            amount: payment.amount,
            reference: payment.reference,
            provider: payment.provider ?? "manual",
            ...(payment.paidAt !== undefined && { paidAt: payment.paidAt }),
          },
        });
        const o = res.order.markPaid;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      recordPayment: async (orderId, payment) => {
        const res = await client.query<{
          order: {
            recordPayment: { id: string; orderNumber?: number | null };
          };
        }>(RECORD_ORDER_PAYMENT_MUTATION, {
          input: {
            orderId,
            amount: payment.amount,
            reference: payment.reference,
            provider: payment.provider,
            ...(payment.paidAt !== undefined && { paidAt: payment.paidAt }),
          },
        });
        const o = res.order.recordPayment;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      refund: async (orderId, reference, amount) => {
        const res = await client.query<{
          order: { refund: { id: string; orderNumber?: number | null } };
        }>(REFUND_ORDER_MUTATION, {
          input: { orderId, reference, amount },
        });
        const o = res.order.refund;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      cancel: async (orderId) => {
        const res = await client.query<{
          order: { cancel: { id: string; orderNumber?: number | null } };
        }>(CANCEL_ORDER_MUTATION, {
          input: { orderId },
        });
        const o = res.order.cancel;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      close: async (orderId) => {
        const res = await client.query<{
          order: { close: { id: string; orderNumber?: number | null } };
        }>(CLOSE_ORDER_MUTATION, { input: { orderId } });
        const o = res.order.close;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      reopen: async (orderId) => {
        const res = await client.query<{
          order: { reopen: { id: string; orderNumber?: number | null } };
        }>(REOPEN_ORDER_MUTATION, { input: { orderId } });
        const o = res.order.reopen;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      createShipment: async (orderId, shipment) => {
        const res = await client.query<{
          order: {
            createShipment: { id: string; orderNumber?: number | null };
          };
        }>(CREATE_SHIPMENT_MUTATION, {
          input: { orderId, ...shipment },
        });
        const o = res.order.createShipment;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      updateShipment: async (orderId, shipmentId, changes) => {
        const res = await client.query<{
          order: {
            updateShipment: { id: string; orderNumber?: number | null };
          };
        }>(UPDATE_SHIPMENT_MUTATION, {
          input: { orderId, shipmentId, ...changes },
        });
        const o = res.order.updateShipment;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      createReturn: async (orderId, input) => {
        const res = await client.query<{
          order: { createReturn: { id: string; orderNumber?: number | null } };
        }>(CREATE_RETURN_MUTATION, { input: { orderId, ...input } });
        const o = res.order.createReturn;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      approveReturn: async (orderId, returnId, note) => {
        const res = await client.query<{
          order: { approveReturn: { id: string; orderNumber?: number | null } };
        }>(APPROVE_RETURN_MUTATION, { input: { orderId, returnId, note } });
        const o = res.order.approveReturn;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      rejectReturn: async (orderId, returnId, note) => {
        const res = await client.query<{
          order: { rejectReturn: { id: string; orderNumber?: number | null } };
        }>(REJECT_RETURN_MUTATION, { input: { orderId, returnId, note } });
        const o = res.order.rejectReturn;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      cancelReturn: async (orderId, returnId, note) => {
        const res = await client.query<{
          order: { cancelReturn: { id: string; orderNumber?: number | null } };
        }>(CANCEL_RETURN_MUTATION, { input: { orderId, returnId, note } });
        const o = res.order.cancelReturn;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      completeReturn: async (orderId, returnId, note) => {
        const res = await client.query<{
          order: {
            completeReturn: { id: string; orderNumber?: number | null };
          };
        }>(COMPLETE_RETURN_MUTATION, { input: { orderId, returnId, note } });
        const o = res.order.completeReturn;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      receiveReturn: async (orderId, returnId, input) => {
        const res = await client.query<{
          order: { receiveReturn: { id: string; orderNumber?: number | null } };
        }>(RECEIVE_RETURN_MUTATION, { input: { orderId, returnId, ...input } });
        const o = res.order.receiveReturn;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      refundReturn: async (orderId, returnId, input) => {
        const res = await client.query<{
          order: { refundReturn: { id: string; orderNumber?: number | null } };
        }>(REFUND_RETURN_MUTATION, { input: { orderId, returnId, ...input } });
        const o = res.order.refundReturn;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      updateReturnTracking: async (orderId, returnId, tracking) => {
        const res = await client.query<{
          order: {
            updateReturnTracking: { id: string; orderNumber?: number | null };
          };
        }>(UPDATE_RETURN_TRACKING_MUTATION, {
          input: { orderId, returnId, ...tracking },
        });
        const o = res.order.updateReturnTracking;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      setPipelineStage: async (orderId, stageId) => {
        const res = await client.query<{
          order: {
            setPipelineStage: { id: string; orderNumber?: number | null };
          };
        }>(SET_ORDER_PIPELINE_STAGE_MUTATION, {
          input: { orderId, stageId },
        });
        const o = res.order.setPipelineStage;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      recordInvoice: async (orderId, invoice) => {
        const res = await client.query<{
          order: {
            recordInvoice: { id: string; orderNumber?: number | null };
          };
        }>(RECORD_ORDER_INVOICE_MUTATION, {
          input: {
            orderId,
            number: invoice.number,
            url: invoice.url,
            provider: invoice.provider,
            ...(invoice.issuedAt !== undefined && {
              issuedAt: invoice.issuedAt,
            }),
          },
        });
        const o = res.order.recordInvoice;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
      recordInvoiceCorrection: async (orderId, invoice) => {
        const res = await client.query<{
          order: {
            recordInvoiceCorrection: {
              id: string;
              orderNumber?: number | null;
            };
          };
        }>(RECORD_ORDER_INVOICE_CORRECTION_MUTATION, {
          input: {
            orderId,
            number: invoice.number,
            url: invoice.url,
            provider: invoice.provider,
            ...(invoice.issuedAt !== undefined && {
              issuedAt: invoice.issuedAt,
            }),
          },
        });
        const o = res.order.recordInvoiceCorrection;
        return { id: o.id, orderNumber: o.orderNumber ?? null };
      },
    },
    discounts: {
      list: async (options) => {
        const res = await client.query<{
          discount: {
            list: {
              items: Array<{
                id: string;
                code: string;
                type: string;
                value?: number | null;
                enabled: boolean;
                currentUses?: number | null;
              }>;
              total: number;
              hasMore: boolean;
            };
          };
        }>(DISCOUNTS_QUERY, {
          enabled: options?.enabled,
          type: options?.type,
          search: options?.search,
          limit: options?.limit,
          offset: options?.offset,
        });
        return {
          items: res.discount.list.items.map((d) => ({
            id: d.id,
            code: d.code,
            type: d.type,
            value: d.value ?? null,
            enabled: d.enabled,
            currentUses: d.currentUses ?? null,
          })),
          total: res.discount.list.total,
          hasMore: res.discount.list.hasMore,
        };
      },
      create: async (input) => {
        const res = await client.query<{
          discount: { create: { id: string; code: string } };
        }>(CREATE_DISCOUNT_MUTATION, { input });
        return {
          id: res.discount.create.id,
          code: res.discount.create.code,
        };
      },
      get: async (idOrSlug) => {
        const id = await resolveDiscountId(client, idOrSlug);
        if (!id) return null;
        const res = await client.query<{
          discount: {
            get: {
              id: string;
              code: string;
              type: string;
              value: number;
              enabled: boolean;
              currency?: string | null;
              minSubtotal?: number | null;
              minSubtotalByCurrency?: CurrencyAmount[] | null;
              maxUses?: number | null;
              currentUses?: number | null;
              startsAt?: string | null;
              endsAt?: string | null;
            } | null;
          };
        }>(DISCOUNT_BY_ID_QUERY, { id });
        const d = res.discount.get;
        if (!d) return null;
        return {
          id: d.id,
          code: d.code,
          type: d.type,
          value: d.value,
          enabled: d.enabled,
          currency: d.currency ?? null,
          minSubtotal: d.minSubtotal ?? null,
          minSubtotalByCurrency: d.minSubtotalByCurrency ?? [],
          maxUses: d.maxUses ?? null,
          currentUses: d.currentUses ?? null,
          startsAt: d.startsAt ?? null,
          endsAt: d.endsAt ?? null,
        };
      },
      update: async (idOrSlug, patch) => {
        const id = await resolveDiscountId(client, idOrSlug);
        if (!id) return null;
        const input: Record<string, unknown> = {};
        for (const key of [
          "code",
          "type",
          "value",
          "currency",
          "minSubtotal",
          "minSubtotalByCurrency",
          "maxUses",
          "startsAt",
          "endsAt",
          "enabled",
        ] as const) {
          if (patch[key] !== undefined) input[key] = patch[key];
        }
        const res = await client.query<{
          discount: {
            update: {
              id: string;
              code: string;
              enabled: boolean;
            } | null;
          };
        }>(UPDATE_DISCOUNT_MUTATION, { id, input });
        if (!res.discount.update) return null;
        return {
          id: res.discount.update.id,
          code: res.discount.update.code,
          enabled: res.discount.update.enabled,
        };
      },
      setEnabled: async (idOrSlug, enabled) => {
        const id = await resolveDiscountId(client, idOrSlug);
        if (!id) return null;
        const res = await client.query<{
          discount: {
            setEnabled: {
              id: string;
              code: string;
              enabled: boolean;
            } | null;
          };
        }>(SET_DISCOUNT_ENABLED_MUTATION, {
          id,
          enabled,
        });
        if (!res.discount.setEnabled) return null;
        return {
          id: res.discount.setEnabled.id,
          code: res.discount.setEnabled.code,
          enabled: res.discount.setEnabled.enabled,
        };
      },
    },
    workspace: {
      info: async () => {
        const res = await client.query<{
          workspace: { current: Workspace | null };
        }>(CURRENT_WORKSPACE_QUERY);
        const w = res.workspace.current;
        if (!w) throw new Error("Workspace not found");
        return {
          id: w.id,
          name: w.name,
          slug: w.slug,
          plan: w.organization?.plan ?? null,
          limits: w.organization?.limits ?? null,
        };
      },
      siteConfig: async () => {
        const res = await client.query<{
          siteConfig: {
            get: {
              id?: string | null;
              defaultLanguage?: string | null;
              enabledLanguages?: string[];
              siteName?: string | null;
              enabledFeatures?: string[];
              cart?: unknown;
            } | null;
          };
        }>(SITE_CONFIG_QUERY);
        const c = res.siteConfig.get;
        if (!c) return null;
        return {
          id: c.id ?? null,
          defaultLanguage: c.defaultLanguage ?? null,
          enabledLanguages: c.enabledLanguages ?? [],
          siteName: c.siteName ?? null,
          enabledFeatures: c.enabledFeatures ?? [],
          cart: c.cart ?? null,
        };
      },
      blockManifest: async () => {
        const res = await client.query<{
          blockManifest: {
            get: {
              blocks?: unknown;
              hash: string;
              updatedAt: string;
            } | null;
          };
        }>(BLOCK_MANIFEST_QUERY);
        const m = res.blockManifest.get;
        if (!m) return null;
        const blocks = (Array.isArray(m.blocks) ? m.blocks : []).filter(
          (entry): entry is BlockTypeDefinition =>
            typeof entry === "object" &&
            entry !== null &&
            !Array.isArray(entry),
        );
        return { blocks, hash: m.hash, updatedAt: m.updatedAt };
      },
      blockUsage: async (input) => {
        const res = await client.query<{
          blockManifest: { usage: BlockUsageReport };
        }>(BLOCK_USAGE_QUERY, {
          types: input.types ?? null,
          includeHistory: input.includeHistory ?? null,
        });
        return res.blockManifest.usage;
      },
      updateCartConfig: async (input) => {
        const res = await client.query<{
          siteConfig: { updateCart: unknown };
        }>(UPDATE_CART_CONFIG_MUTATION, { input });
        return res.siteConfig.updateCart;
      },
      clearCartConfig: async (options) => {
        const res = await client.query<{
          siteConfig: { clearCart: unknown };
        }>(CLEAR_CART_CONFIG_MUTATION, { force: options?.force ?? false });
        return res.siteConfig.clearCart;
      },
    },
    emailConfigurations: {
      list: async (includeInactive) => {
        const res = await client.query<{ email: { configurations: unknown } }>(
          EMAIL_CONFIGURATIONS_QUERY,
          { includeInactive: includeInactive ?? false },
        );
        return res.email.configurations;
      },
    },
    webhooks: {
      list: async () => {
        const res = await client.query<{ webhook: { list: unknown } }>(
          WEBHOOK_ENDPOINTS_QUERY,
        );
        return res.webhook.list;
      },
      listDeliveries: async (limit) => {
        const res = await client.query<{ webhook: { deliveries: unknown } }>(
          WEBHOOK_DELIVERIES_QUERY,
          { limit: limit ?? 50 },
        );
        return res.webhook.deliveries;
      },
      listEventTypes: async () => {
        const res = await client.query<{ webhook: { eventTypes: string[] } }>(
          WEBHOOK_EVENT_TYPES_QUERY,
        );
        return res.webhook.eventTypes;
      },
      create: async (input) => {
        const res = await client.query<{ webhook: { create: unknown } }>(
          CREATE_WEBHOOK_ENDPOINT_MUTATION,
          {
            input: {
              url: input.url,
              events: input.events,
              description: input.description,
            },
          },
        );
        return res.webhook.create;
      },
      update: async (id, patch) => {
        const res = await client.query<{ webhook: { update: unknown } }>(
          UPDATE_WEBHOOK_ENDPOINT_MUTATION,
          { input: { id, ...patch } },
        );
        return res.webhook.update;
      },
      rotateSecret: async (id) => {
        const res = await client.query<{ webhook: { rotateSecret: unknown } }>(
          ROTATE_WEBHOOK_SECRET_MUTATION,
          { id },
        );
        return res.webhook.rotateSecret;
      },
      redeliver: async (deliveryId) => {
        const res = await client.query<{ webhook: { redeliver: unknown } }>(
          REDELIVER_WEBHOOK_DELIVERY_MUTATION,
          { deliveryId },
        );
        return res.webhook.redeliver;
      },
      delete: async (id) => {
        const res = await client.query<{
          webhook: { delete: { deleted: boolean } };
        }>(DELETE_WEBHOOK_ENDPOINT_MUTATION, { id });
        return { deleted: Boolean(res.webhook.delete.deleted) };
      },
    },
    carts: {
      list: async (status, skip, limit) => {
        const res = await client.query<{ adminCart: { list: unknown } }>(
          ADMIN_CARTS_QUERY,
          {
            ...(status ? { status } : {}),
            skip: skip ?? 0,
            limit: limit ?? 20,
          },
        );
        return res.adminCart.list;
      },
      delete: async (ids) => {
        const res = await client.query<{ adminCart: { delete: number } }>(
          DELETE_CARTS_MUTATION,
          { ids },
        );
        return res.adminCart.delete;
      },
    },
    products: {
      list: async (modelId, filter, limit, offset, sort, after) => {
        const res = await client.query<{
          product: {
            list: Record<string, unknown> & {
              items: Array<
                Record<string, unknown> & { publicUrl?: string | null }
              >;
            };
          };
        }>(PRODUCT_CATALOG_QUERY, {
          modelId,
          filter,
          limit,
          offset,
          sort,
          after,
        });
        const list = res.product.list;
        return {
          ...list,
          items: list.items.map(({ publicUrl, ...item }) => ({
            ...item,
            url: publicUrl ?? null,
          })),
        };
      },
      bulkUpdate: async (modelId, selection, patch) => {
        const res = await client.query<{ product: { bulkUpdate: number } }>(
          BULK_UPDATE_PRODUCT_RECORDS_MUTATION,
          { modelId, selection, patch },
        );
        return { count: res.product.bulkUpdate };
      },
      bulkDelete: async (modelId, selection) => {
        const res = await client.query<{
          product: { bulkDelete: ProductBulkDeleteResult };
        }>(BULK_DELETE_PRODUCT_RECORDS_MUTATION, { modelId, selection });
        return res.product.bulkDelete;
      },
      startBulkDelete: async (modelId, filter) => {
        const res = await client.query<{
          product: { startBulkDelete: ProductBulkJob };
        }>(START_PRODUCT_BULK_DELETE_MUTATION, { modelId, filter });
        return res.product.startBulkDelete;
      },
      startBulkUpdate: async (modelId, filter, patch) => {
        const res = await client.query<{
          product: { startBulkUpdate: ProductBulkJob };
        }>(START_PRODUCT_BULK_UPDATE_MUTATION, { modelId, filter, patch });
        return res.product.startBulkUpdate;
      },
      bulkJob: async (id) => {
        const res = await client.query<{
          product: { bulkJob: ProductBulkJob | null };
        }>(PRODUCT_BULK_JOB_QUERY, { id });
        return res.product.bulkJob;
      },
      activeBulkJob: async (modelId) => {
        const res = await client.query<{
          product: { activeBulkJob: ProductBulkJob | null };
        }>(ACTIVE_PRODUCT_BULK_JOB_QUERY, { modelId });
        return res.product.activeBulkJob;
      },
      latestBulkJob: async (modelId) => {
        const res = await client.query<{
          product: { latestBulkJob: ProductBulkJob | null };
        }>(LATEST_PRODUCT_BULK_JOB_QUERY, { modelId });
        return res.product.latestBulkJob;
      },
      cancelBulkJob: async (id) => {
        const res = await client.query<{
          product: { cancelBulkJob: ProductBulkJob };
        }>(CANCEL_PRODUCT_BULK_JOB_MUTATION, { id });
        return res.product.cancelBulkJob;
      },
      resumeBulkJob: async (id) => {
        const res = await client.query<{
          product: { resumeBulkJob: ProductBulkJob };
        }>(RESUME_PRODUCT_BULK_JOB_MUTATION, { id });
        return res.product.resumeBulkJob;
      },
      setTiers: async (recordId, tiers, increment) => {
        const res = await client.query<{ product: { setTiers: unknown } }>(
          SET_PRODUCT_TIERS_MUTATION,
          {
            input: {
              recordId,
              tiers,
              ...(increment === undefined ? {} : { increment }),
            },
          },
        );
        return res.product.setTiers;
      },
      setVariants: async (recordId, variants) => {
        const res = await client.query<{ product: { setVariants: unknown } }>(
          SET_PRODUCT_VARIANTS_MUTATION,
          { input: { recordId, variants } },
        );
        return res.product.setVariants;
      },
      setCurrencyPrices: async (recordId, prices, variants) => {
        const res = await client.query<{
          product: { setCurrencyPrices: unknown };
        }>(SET_PRODUCT_CURRENCY_PRICES_MUTATION, {
          input: {
            recordId,
            prices,
            ...(variants === undefined ? {} : { variants }),
          },
        });
        return res.product.setCurrencyPrices;
      },
    },
    team: {
      list: async (options) => {
        const res = await client.query<{
          user: {
            list: Array<{
              id: string;
              email?: string | null;
              username?: string | null;
              profile?: { displayName?: string | null } | null;
              membershipStatus?: string | null;
              isOrganizationOwner?: boolean | null;
              joinedAt?: string | null;
              workspaceRole?: { id: string; name: string } | null;
            }>;
          };
        }>(MEMBERS_QUERY);
        let items = res.user.list.map((u) => ({
          userId: u.id,
          email: u.email ?? null,
          name: u.profile?.displayName ?? u.username ?? null,
          roleId: u.workspaceRole?.id ?? "",
          roleName: u.workspaceRole?.name ?? null,
          status: u.membershipStatus ?? "",
          isOwner: u.isOrganizationOwner ?? false,
          invitedAt: null,
          joinedAt: u.joinedAt ?? null,
        }));
        const status = options?.status;
        const search = options?.search?.toLowerCase();
        if (status) items = items.filter((m) => m.status === status);
        if (search)
          items = items.filter(
            (m) =>
              m.email?.toLowerCase().includes(search) ||
              m.name?.toLowerCase().includes(search),
          );
        const total = items.length;
        const skip = options?.skip ?? 0;
        const paged = items.slice(skip, skip + (options?.limit ?? 50));
        return { items: paged, total, hasMore: skip + paged.length < total };
      },
    },
    roles: {
      list: async () => {
        const res = await client.query<{
          role: {
            list: Array<{
              id: string;
              name: string;
              slug: string;
              permissions: string[];
              isDefault: boolean;
              isSystem: boolean;
            }>;
          };
        }>(ROLES_QUERY);
        return res.role.list.map((r) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          permissions: r.permissions,
          isDefault: r.isDefault,
          isSystem: r.isSystem,
        }));
      },
    },
    customers: {
      list: async (options) => {
        let modelId: string | undefined;
        if (options?.modelId) {
          const model = await resolveModel(client, options.modelId);
          if (!model) throw new Error(`Model not found: ${options.modelId}`);
          modelId = model.id;
        }
        const res = await client.query<{
          customer: {
            list: {
              items: RawCustomer[];
              total: number;
              hasMore: boolean;
              nextCursor?: string | null;
            };
          };
        }>(CUSTOMERS_QUERY, {
          modelId,
          status: options?.status,
          search: options?.search,
          companyId: options?.companyId,
          skip: options?.skip,
          limit: options?.limit,
          after: options?.after,
        });
        return {
          items: res.customer.list.items.map(toCustomerSummary),
          total: res.customer.list.total,
          hasMore: res.customer.list.hasMore,
          nextCursor: res.customer.list.nextCursor ?? null,
        };
      },
      get: async (id) => {
        const res = await client.query<{
          customer: {
            get:
              | (RawCustomer & {
                  record?: { data?: Record<string, unknown> | null } | null;
                })
              | null;
          };
        }>(CUSTOMER_BY_ID_QUERY, { id });
        const c = res.customer.get;
        if (!c) return null;
        return { ...toCustomerSummary(c), data: c.record?.data ?? {} };
      },
      suspend: async (id) => {
        const res = await client.query<{
          customer: { suspend: RawCustomer };
        }>(SUSPEND_CUSTOMER_MUTATION, { id });
        return toCustomerSummary(res.customer.suspend);
      },
      unsuspend: async (id) => {
        const res = await client.query<{
          customer: { unsuspend: RawCustomer };
        }>(UNSUSPEND_CUSTOMER_MUTATION, { id });
        return toCustomerSummary(res.customer.unsuspend);
      },
      setCompanyRole: async (id, role) => {
        const res = await client.query<{
          customer: { setCompanyRole: RawCustomer };
        }>(SET_CUSTOMER_COMPANY_ROLE_MUTATION, { id, role });
        return toCustomerSummary(res.customer.setCompanyRole);
      },
      setPriceList: async (id, priceListId) => {
        const res = await client.query<{
          customer: { setPriceList: RawCustomer };
        }>(SET_CUSTOMER_PRICE_LIST_MUTATION, { id, priceListId });
        return toCustomerSummary(res.customer.setPriceList);
      },
      sendPasswordReset: async (id) => {
        const res = await client.query<{
          customer: { sendPasswordReset: RawAccountRequestResult };
        }>(SEND_CUSTOMER_PASSWORD_RESET_MUTATION, { id });
        return toAccountRequestResult(res.customer.sendPasswordReset);
      },
      resendVerification: async (id) => {
        const res = await client.query<{
          customer: { resendVerification: RawAccountRequestResult };
        }>(RESEND_CUSTOMER_VERIFICATION_MUTATION, { id });
        return toAccountRequestResult(res.customer.resendVerification);
      },
      unlock: async (id) => {
        const res = await client.query<{
          customer: { unlock: RawCustomer };
        }>(UNLOCK_CUSTOMER_MUTATION, { id });
        return toCustomerSummary(res.customer.unlock);
      },
    },
    priceLists: {
      list: async () => {
        const res = await client.query<{
          priceList: { list: RawPriceList[] };
        }>(PRICE_LISTS_QUERY, {});
        return res.priceList.list.map(toPriceListSummary);
      },
      get: async (id) => {
        const res = await client.query<{
          priceList: { get: RawPriceList | null };
        }>(PRICE_LIST_BY_ID_QUERY, { id });
        const list = res.priceList.get;
        return list ? toPriceListSummary(list) : null;
      },
      entries: async (priceListId, options) => {
        const res = await client.query<{
          priceList: {
            entries: { items: RawPriceListEntry[]; nextCursor: string | null };
          };
        }>(PRICE_LIST_ENTRIES_QUERY, {
          priceListId,
          recordId: options?.recordId,
          currency: options?.currency,
          first: options?.first,
          after: options?.after,
        });
        return {
          items: res.priceList.entries.items.map(toPriceListEntry),
          nextCursor: res.priceList.entries.nextCursor ?? null,
        };
      },
      create: async (input) => {
        const res = await client.query<{
          priceList: { create: RawPriceList };
        }>(CREATE_PRICE_LIST_MUTATION, { input });
        return toPriceListSummary(res.priceList.create);
      },
      update: async (id, input) => {
        const res = await client.query<{
          priceList: { update: RawPriceList };
        }>(UPDATE_PRICE_LIST_MUTATION, { id, input });
        return toPriceListSummary(res.priceList.update);
      },
      delete: async (id) => {
        const res = await client.query<{ priceList: { delete: boolean } }>(
          DELETE_PRICE_LIST_MUTATION,
          { id },
        );
        return res.priceList.delete;
      },
      setEntry: async (priceListId, entry) => {
        const res = await client.query<{
          priceList: { setEntry: RawPriceListEntry };
        }>(SET_PRICE_LIST_ENTRY_MUTATION, { priceListId, entry });
        return toPriceListEntry(res.priceList.setEntry);
      },
      setEntries: async (priceListId, entries) => {
        const res = await client.query<{ priceList: { setEntries: number } }>(
          SET_PRICE_LIST_ENTRIES_MUTATION,
          { priceListId, entries },
        );
        return res.priceList.setEntries;
      },
      removeEntries: async (priceListId, keys) => {
        const res = await client.query<{
          priceList: { removeEntries: number };
        }>(REMOVE_PRICE_LIST_ENTRIES_MUTATION, { priceListId, keys });
        return res.priceList.removeEntries;
      },
      setRecordPriceList: async (recordId, priceListId) => {
        const res = await client.query<{
          record: { setPriceList: { id: string; priceListId: string | null } };
        }>(SET_RECORD_PRICE_LIST_MUTATION, { id: recordId, priceListId });
        return {
          id: res.record.setPriceList.id,
          priceListId: res.record.setPriceList.priceListId ?? null,
        };
      },
      setRecordPriceDisplayMode: async (recordId, displayMode) => {
        const res = await client.query<{
          record: { setPriceDisplayMode: CompanyTaxPreferencesRow };
        }>(SET_RECORD_PRICE_DISPLAY_MODE_MUTATION, {
          id: recordId,
          displayMode,
        });
        return toCompanyTaxPreferences(res.record.setPriceDisplayMode);
      },
      setRecordTaxRoundingMethod: async (recordId, method) => {
        const res = await client.query<{
          record: { setTaxRoundingMethod: CompanyTaxPreferencesRow };
        }>(SET_RECORD_TAX_ROUNDING_METHOD_MUTATION, { id: recordId, method });
        return toCompanyTaxPreferences(res.record.setTaxRoundingMethod);
      },
      setRecordVatId: async (recordId, vatId) => {
        const res = await client.query<{
          record: { setVatId: CompanyVatRow & { id: string } };
        }>(SET_RECORD_VAT_ID_MUTATION, { id: recordId, vatId });
        return toCompanyVatProfile(res.record.setVatId);
      },
      setRecordVatVerified: async (recordId, verified, expectedVatId) => {
        const res = await client.query<{
          record: { setVatVerified: CompanyVatRow & { id: string } };
        }>(SET_RECORD_VAT_VERIFIED_MUTATION, {
          id: recordId,
          verified,
          expectedVatId,
        });
        return toCompanyVatProfile(res.record.setVatVerified);
      },
      setRecordTaxExemption: async (recordId, reason) => {
        const res = await client.query<{
          record: { setTaxExemption: CompanyVatRow & { id: string } };
        }>(SET_RECORD_TAX_EXEMPTION_MUTATION, { id: recordId, reason });
        return toCompanyVatProfile(res.record.setTaxExemption);
      },
    },
    salesChannels: {
      list: async () => {
        const res = await client.query<{
          salesChannel: { list: RawSalesChannel[] };
        }>(SALES_CHANNELS_QUERY, {});
        return res.salesChannel.list.map(toSalesChannelSummary);
      },
      get: async (id) => {
        const res = await client.query<{
          salesChannel: { get: RawSalesChannel | null };
        }>(SALES_CHANNEL_BY_ID_QUERY, { id });
        const channel = res.salesChannel.get;
        return channel ? toSalesChannelSummary(channel) : null;
      },
      create: async (input) => {
        const res = await client.query<{
          salesChannel: { create: RawSalesChannel };
        }>(CREATE_SALES_CHANNEL_MUTATION, { input });
        return toSalesChannelSummary(res.salesChannel.create);
      },
      update: async (id, input) => {
        const res = await client.query<{
          salesChannel: { update: RawSalesChannel };
        }>(UPDATE_SALES_CHANNEL_MUTATION, { id, input });
        return toSalesChannelSummary(res.salesChannel.update);
      },
      delete: async (id) => {
        const res = await client.query<{ salesChannel: { delete: boolean } }>(
          DELETE_SALES_CHANNEL_MUTATION,
          { id },
        );
        return res.salesChannel.delete;
      },
    },
  };
}
