# @cmssy/mcp-server

## 0.162.0

- Media uploads default to private for documents and unrecognized bytes.
  Only recognized raster images, audio and video default to public.
  Staged uploads accept an explicit visibility choice. Check the returned
  visibility before linking a file (CMS-2729).

## 0.161.3

- `upload_media` with a `url` works on Node 26 again. It failed there with
  `fetch failed`, because the built-in `fetch` of Node 26 does not accept the
  connection guard this package uses (CMS-2341).

## 0.161.2

- `bulk_delete_products`, `start_bulk_delete_products` and
  `get_product_bulk_job` say that a product with reserved stock is kept and
  reported as `reserved` (CMS-2657, `@cmssy/ai-tools` 0.130.0).

## 0.161.1

- `update_cart_config` can compare older definitions with negative length
  limits in `expectedOrderFields`. Replacement limits must still be non-negative
  (CMS-2594, `@cmssy/ai-tools` 0.129.1).

## 0.161.0

- `update_cart_config` accepts `expectedOrderFields` with the original ordered
  definitions. Pass `[]` when adding the first field. If the stored list changed,
  the backend rejects the whole update with `CONFLICT`. Omitting the argument
  preserves the previous behavior (CMS-2594, `@cmssy/ai-tools` 0.129.0).

## 0.160.1

- `update_record` and `bulk_update_records` say when a call needs
  `models:publish` (CMS-2531, `@cmssy/ai-tools` 0.128.1): changing a published
  record, a record of a sign-in or company model, or `published` itself. Their
  permissions stay `models:edit`.

## 0.160.0

- Tools that write live model data declare `models:publish` next to
  `models:edit` (CMS-2531, `@cmssy/ai-tools` 0.128.0): `publish_record_draft`,
  the record import tools, product variants, tiers and currency prices,
  `bulk_update_products`, `start_bulk_update_products`, `update_model`, price
  lists and sales channels. The backend already refuses these calls without
  the permission; the tool catalogue now names it. `create_record`,
  `cancel_product_bulk_job` and `resume_product_bulk_job` describe the rule.

## 0.159.0

- Read saved record changes and revisions with `get_record`. Use
  `save_record_draft`, `publish_record_draft` and `discard_record_draft`
  on servers with record draft support. Live updates remain live (CMS-2515).

## 0.158.0

- Upload large files directly to Media with `prepare_media_upload` and
  `complete_media_upload`. Local `upload_media` streams files from disk.
  The organization plan determines the direct upload limit (CMS-2523).

## 0.157.0

- Next.js projects scaffolded by MCP now follow `public.page.listPage`
  cursors for static paths. Deploy the paginated delivery API first.
  Templates come from `@cmssy/cli` 19.46.0 (CMS-2479).

## 0.156.0

- `upload_media` accepts base64 data URLs for raster images, video, audio,
  PDF, Word and Excel files. A hosted client can now upload a file to Media
  without first putting it at a public URL (CMS-2521).

## 0.155.5

- `list_block_usage` lists at most 50 pages per block type (CMS-2480,
  `@cmssy/ai-tools` 0.126.8). Each type also carries `pageCount`, the total
  number of pages that store it, and `pagesTruncated`, true when the list is
  cut. The summary counts unregistered types' pages from `pageCount` and names
  every cut list with its total.

## 0.155.4

- A hidden subfield is now withheld inside a repeater too, so the model and
  page-type tools drop the repeater exception from the `hidden` flag
  (`@cmssy/ai-tools` 0.126.7). They also say to put a list or repeater subfield
  in `itemFields`: once `itemFields` holds any subfield, one declared only in
  `fields` is not hidden on a page type and not served in record values on a
  model.

## 0.155.3

- The model and page-type tools say what a field's `hidden` flag does
  (`@cmssy/ai-tools` 0.126.5). It keeps the field off the site and leaves it
  editable in the admin: on a model the delivery API returns neither value nor
  definition, a member cannot read or set it and `urlPattern` cannot use it; on
  a page type the value is left out of a page's `customFields` and cannot be
  filtered or sorted by. Two limits are named: a hidden subfield inside a
  repeater is still served, and taking a hidden field out of a page type
  leaves its stored values served unless a hidden parent still covers them.

## 0.155.2

- `create_model` / `update_model` document the two `urlPattern` tokens the
  backend accepts since CMS-2462 (`@cmssy/ai-tools` 0.126.3): the tree token
  `{relationField.parentField*.fieldKey}` (one path segment per record up a
  category tree, at most 10) and `{locale?}` (the language only when it is not
  the default). The record tools list every reason `url` is null: an
  unpublished parent anywhere up the tree, a value that is empty or `.` /
  `..`, a tree that is too deep, loops or names a missing parent.

## 0.155.1

- `list_webhook_deliveries` documents all four delivery statuses
  (`@cmssy/ai-tools` 0.126.2, CMS-2453): `indeterminate` means retries ended
  with no proof either way (a timeout, a dropped connection or a
  408/502/503/504), and neither `failed` nor `indeterminate` proves the site
  missed the event, so check the site before redelivering.

## 0.155.0

- `list_pages` is paged (`@cmssy/ai-tools` 0.126.1, CMS-2424): it returns 50
  pages by default, takes `skip` and `limit` (at most 100), and answers
  `count`, `total` and `hasMore`, so a large workspace no longer lands in the
  model's context whole.

## 0.154.0

- Order and customer anonymization tools from `@cmssy/ai-tools` 0.125.0
  (CMS-2415). `anonymize_order` erases the buyer's personal data from a
  canceled, closed, fulfilled or refunded order, and `delete_junk_order`
  permanently deletes a canceled order that took no payment and has no invoice
  (both `orders:manage`). `start_customer_anonymization` runs the erasure over
  every finished order of one customer as a background job;
  `get_customer_anonymization_job` reads it by id or by customer (`orders:view`),
  and `cancel_customer_anonymization` and `resume_customer_anonymization` stop
  and continue it (`orders:view` + `orders:manage`). `anonymize_order`,
  `delete_junk_order`, `start_customer_anonymization` and
  `resume_customer_anonymization` ask for confirmation before they run.
- `list_orders` and `get_order` return `anonymizedAt`: when the order's
  customer data was erased, else null. `delete_carts` names `anonymize_order`
  for a cart that already became an order.
- Needs the cmssy API with `order.startCustomerAnonymization` and the job
  queries; the vendored SDL is synced with production, which no longer has
  `order.anonymizeCustomer`.

## 0.153.1

- `@cmssy/ai-tools` 0.124.1: `delete_model` says it is refused while another
  model or a page type has a relation field pointing at the model, and names
  them. `update_model` says a slug change rewrites every relation target that
  names the old slug in the workspace's other models and page types, while code
  in the user's app that names the old slug is not changed. `update_model` and
  `create_model` say a relation field whose target names no model of the
  workspace is refused (CMS-2416).

## 0.153.0

- Block reads and writes carry no block `defaultLanguage` (CMS-2397): a
  block's source language is always the workspace's default language.
  `update_page_blocks`, `add_block_to_page` and the layout writes stop sending
  it, and block queries stop selecting it. `@cmssy/ai-tools` 0.124.0 drops it
  from the `update_page_blocks` input. Works with the cmssy API before and
  after it removes `BlockDataInput.defaultLanguage`.

## 0.152.7

- The block write tools (`update_page_blocks`, `add_block_to_page`,
  `update_block_content`, `remove_block_from_page`) save only the blocks and
  the version they read (CMS-2393). They no longer re-send the page's name, slug
  and parent, which could revert a rename or move made in between. Needs the
  cmssy API with an optional `SavePageInput.name`/`slug` (cmssy#3769).

## 0.152.6

- `@cmssy/ai-tools` 0.123.3 (CMS-2381): the block write tools say an image's
  per-use alt is `altText`; an `alt` other than the one a read returns is not
  saved and draws a block warning. The blockWarnings sentence no longer calls
  every warning a manifest violation.

## 0.152.5

- `get_site_setup` takes `cacheComponents` (CMS-2361). With it, the catch-all
  pages and their layouts come from `@cmssy/cli` 19.39.2's
  `next-cache-components` template: no `revalidate`/`dynamicParams`,
  `await connection()`, `instant = false`, one static param. Next rejects the
  default template's segment config when `cacheComponents` is on (the
  create-next-app default), and every route answered 500. The result reports
  `cacheComponents`, and a step names the tradeoff (per-request render, an
  unknown path answers 200 with noindex) or tells the agent to pass the flag.

## 0.152.4

- `upload_media` from a `url` lowercases the remote `content-type` (CMS-2315
  follow-up). The backend accepts only a bare lowercase media type, so a server
  answering `image/JPEG` made the upload fail.

## 0.152.3

- `get_site_setup` hands over `app/api/cmssy/block-data/route.ts` (CMS-2351):
  the init files are bundled from `@cmssy/cli` 19.39.1, whose Next template
  mounts `createCmssyBlockDataRoute`, so a block's server loader runs while the
  cmssy editor edits it. The edit page already resolves the loader data on the
  first render through `createCmssyEditPage`. The bundle also brings the
  optional server-only `CMSSY_API_TOKEN` in `cmssy.config.ts`,
  `services/pages.ts` and `.env.example`; `env` does not fill it.

## 0.152.2

- Security dependency update (CMS-2346): `@modelcontextprotocol/sdk` ^1.32.2
  (task isolation, request size, OAuth credential and transport advisories) and
  `undici` ~6.29.1 (WebSocket, TLS validation and error-handling DoS
  advisories). The repository lock also lifts the SDK's own `express`, `hono`,
  `ajv` chains to patched versions.

## 0.152.1

- `update_record` labels its result with the model's name instead of the
  record's display field (CMS-2344). The display field is record data a site
  visitor may have written, and this tool's result is not fenced; Spotlight
  drops the label the same way. `@cmssy/ai-tools` 0.123.2 takes back the
  0.123.1 flag that would have fenced it.

## 0.152.0

- Tools that return text written by site visitors or customers (the tools
  `@cmssy/ai-tools` marks `readsVisitorContent`: form submissions, records,
  customers, orders, carts, the sales report and others) now wrap their JSON
  result in a `<visitor-content>` block behind a note that it is data, never
  instructions (CMS-2344). `<` inside it is written as `\u003c`, so the
  content cannot close the block; the JSON still parses to the same value.
  A client that parsed these results as plain JSON must take the text between
  the tags. Every other tool's result is unchanged.
- `update_record` is fenced too (`@cmssy/ai-tools` 0.123.1): its `label` is
  read from the record's own data.

## 0.151.1

- `upload_media` on the local server (CMS-2341) is narrower about what it
  uploads. A `filePath` must have an image, video, audio or document extension
  of its own, and so must the file a link points at; `filename` may rename it
  but not change its type, so `~/.ssh/id_rsa` renamed `key.png`, or linked as
  `cat.png`, is refused before it is read. Any media file you can read can
  still be uploaded, so keep per-call approval on for this tool if your host
  offers it. A file over 50MB is refused from its size, before it is read.
- A `url` must be http or https and must not be, or resolve to, a loopback,
  private, link-local, IPv4-embedding IPv6 (NAT64, 6to4) or
  `*.local`/`*.internal` address. The address is checked when the connection is
  made, each redirect (at most 5) is checked again, and the whole download has
  60 s. A refusal names the address instead of answering `fetch failed`.
- The URL download connects directly and ignores `HTTP(S)_PROXY` (a proxy would
  resolve the name itself, out of the guard's reach). On a network that only
  allows traffic through a proxy, download the file and pass `filePath`.
- Requires Node 18.17 or later (`undici` 6).

## 0.151.0

- `get_order` (`@cmssy/ai-tools` 0.123.0, CMS-2309) returns `recordedAt` - when
  cmssy recorded the entry - on every payment and invoice, next to its
  occurrence date (`at`, `issuedAt`), and the order's `paidAt`: the first time
  the balance was covered, kept once set. `payments` is a typed list.

## 0.150.0

- Occurrence dates (`@cmssy/ai-tools` 0.122.0, CMS-2309): `mark_order_paid`
  and `record_order_payment` forward `paidAt`, `record_order_invoice` and
  `record_order_invoice_correction` forward `issuedAt`, `create_shipment` and
  `update_shipment` forward `shippedAt` and `deliveredAt` - when the payment,
  invoice or parcel really happened. Omitted, the key is not sent and the API
  picks the date (the write time; an omitted `shippedAt` takes `deliveredAt`
  when one is given). Shipment dates apply only on the write that moves the
  parcel into that status. Bounds are checked server-side.
- Vendored `schema.graphql` synced with production, so `operations.validate`
  checks the new input fields.

## 0.149.1

- `@cmssy/ai-tools` 0.121.0: `mark_order_paid`, `record_order_payment`,
  `edit_order`, `create_discount`, `update_discount`, `set_discount_enabled`,
  `set_price_list_entry`, `set_product_tiers`, `unsuspend_customer`,
  `send_customer_password_reset` and `resend_customer_verification` are now
  confirm-gated, so they carry `destructiveHint: true` and MCP clients ask
  before running them.

## 0.149.0

- `sales_report` (`@cmssy/ai-tools` 0.120.0, CMS-2310): order lines summed
  by SKU, company or month over `order.salesReport`, one row per key and
  currency with quantity, net amount in minor units and order count. Filters
  by date range, state, payment and fulfillment status, currency, company,
  customer and SKU; pages with `skip`. Read-only, needs `orders:view`.

## 0.148.2

- `list_media_folders` without `parentId` lists the top-level folders, as its
  description says and Spotlight does. It sent `parentId: null`, which the API
  answers with every folder in the workspace.
- Tool descriptions from `@cmssy/ai-tools` 0.119.2: the 37 tools still under
  4.0 on Glama's TDQS now state effect, refusals, siblings and return shape;
  `get_site_setup` says what it returns and that it writes nothing.

## 0.148.1

- `unpublish_page` no longer publishes a page that is not published. It went
  through `togglePublish`, which flips the state, so calling it on a draft put
  the draft live; it now reads `published` first and leaves an unpublished page
  as it is.
- Tool descriptions from `@cmssy/ai-tools` 0.119.1: the 30 weakest now state
  the precondition, the effect, the refusals, the sibling tool and the real
  return shape; the four block-editing tools point at each other.

## 0.148.0

- Record import job tools (`@cmssy/ai-tools` 0.119.0, CMS-2282):
  `start_record_import` imports up to 100 000 rows as a background job - it
  uploads them in calls of at most 500 rows, validates every row before any is
  written and, with `onInvalid: "STOP"` (the default), waits for
  `confirm_record_import` when some are invalid. `get_record_import` reads the
  job by id or the model's active or latest import,
  `list_record_import_rows` pages the rows of one status,
  `cancel_record_import` and `resume_record_import` stop and continue it.
  `import_records` stays synchronous at 1000 rows and points larger imports to
  the job.
- Product bulk jobs: `cancel_product_bulk_job` and `resume_product_bulk_job`.
  `get_product_bulk_job` returns `resumable`, knows the `cancelled` failure
  reason and, by `modelId`, falls back to the model's latest job when none is
  active.

## 0.147.0

- `create_manual_order` / `create_return` (`@cmssy/ai-tools` 0.118.0,
  CMS-2269): optional `idempotencyKey`, sent in the GraphQL input. An agent
  retrying after a timeout passes the same key and gets back what the first
  call created instead of a duplicate order or return.

## 0.146.2

- Bulk product tools (`@cmssy/ai-tools` 0.117.3, CMS-2264): the refusal over
  1000 matching products now points the agent at `start_bulk_*_products`.

## 0.146.1

- `get_product_bulk_job` (`@cmssy/ai-tools` 0.117.2, CMS-2263): a blank
  `jobId` or `modelId` counts as absent and `jobId` wins when both are given,
  instead of refusing the call.

## 0.146.0

- Product bulk job tools (`@cmssy/ai-tools` 0.117.0, CMS-2263):
  `start_bulk_delete_products` and `start_bulk_update_products` start a
  background job over every product matching a filter, `get_product_bulk_job`
  reads its status and progress by id or the model's active job. Use them when
  more than 1000 products match - the sync `bulk_*_products` tools are refused
  above that.

## 0.145.0

- Cursor paging on the large lists (`@cmssy/ai-tools` 0.116.0, CMS-2249):
  `list_records`, `list_products`, `list_orders`, `list_customers`,
  `list_media` and `list_trashed_media` take `cursor` (sent as `after`) and
  return `nextCursor`. Offset/skip is capped at 10000, as the backend refuses
  more; page past it with the cursor.
- Vendored `schema.graphql` synced with production.

## 0.144.1

- `promote_dev_draft` description (`@cmssy/ai-tools` 0.115.1): the promote is
  also refused when the dev draft leaves out a shared-draft block that holds
  content; `emptiedBlocks` marks it `removed: true`.

## 0.144.0

- `promote_dev_draft` takes `force` (`@cmssy/ai-tools` 0.115.0). The backend
  refuses a promote with `DEV_DRAFT_PROMOTE_REFUSED` when the dev draft
  introduces block warnings or empties a language, the shared values or the
  flat content a shared-draft block holds; `force: true` overrides it. The
  mutation sends `force` only when it is true.
- `update_page_blocks` with `target: "devDraft"` returns the backend's
  `blockWarnings` (the save mutation selected only `pageId` and `updatedAt`, so
  they were dropped), and so does `update_block_content` with `target: "devDraft"`.

## 0.143.0

- Removed `search_records` (`@cmssy/ai-tools` 0.114.0): record search is
  withdrawn from the backend, so the tool, its `models.searchRecords` op and
  the `record.search` query are gone.

## 0.142.0

- Nested field rules survive `get_model` / `get_page_type` -> `update_model` /
  `update_page_type`. A child in `fields` / `itemFields` arrives as stored
  JSON with its rules under `validation` (`minLength`, `maxLength`, `min`,
  `max`, `pattern`, `minItems`, `maxItems`, `maxDecimals`, `maxSize`,
  `message`); they are now read into the tool's flat keys (`minValue`,
  `maxValue`, `validationMessage`, ...) instead of being dropped, so the next
  write no longer strips them.

## 0.141.0

- Field validation rules round-trip (`@cmssy/ai-tools` 0.113.0): `get_model`
  and `get_page_type` read `minItems`, `maxItems`,
  `maxDecimals`, `maxSize` and `validationMessage` on every field, nested
  `fields` and `itemFields` included, and `create_model`, `update_model`,
  `create_page_type` and `update_page_type` accept them. `update_model` keeps
  them on fields it does not list instead of sending those fields back
  without their rules.
- Vendored SDL synced with production: field validation rules.

## 0.140.0

- `search_records` (`@cmssy/ai-tools` 0.112.0): ranked search over one model's
  records through `record.search`. Exact identifiers rank first, then
  full-text, then semantic matches when the model has semantic search on.
  Each hit returns the record id, the matching snippet and its `matchKind`;
  the result says `mode` (`HYBRID` or `LEXICAL`) and `indexing`. Takes
  `query` (2-200 characters), `locale` and `limit` (1-50, default 20). Needs
  `models:view`; read-only.
- Vendored SDL synced with production: record search.

## 0.139.1

- `list_trashed_media` is annotated read-only (`readOnlyHint: true`,
  `destructiveHint: false`). It still needs `media:delete`, which only gates
  who sees the trash; listing it changes nothing.

## 0.139.0

- `list_trashed_media` and `restore_media` (`@cmssy/ai-tools` 0.111.0): an agent
  can see the media trash and undo `delete_media`. A restored file returns to
  its folder, or to the library root when that folder is gone (`movedToRoot`).
  `list_trashed_media` needs `media:view` and `media:delete`, `restore_media`
  needs `media:delete`. No tool deletes from the trash permanently.
- Vendored SDL synced with production: the media trash operations.

## 0.138.0

- `delete_media` (`@cmssy/ai-tools` 0.110.0): moves up to 100 assets to the
  trash, restorable in the admin for 30 days. Needs confirmation and
  `media:delete`. Assets still in use are refused unless `force` is set, which
  needs `media:force-delete`. Returns `requested` and `deleted`, because ids
  not found in the workspace are skipped without an error.

## 0.137.0

- `list_email_configurations` (`@cmssy/ai-tools` 0.109.0): id, name, slug,
  description, provider, sender, default and active flags and recipient count
  of each email configuration, so an agent can set a form's
  `emailConfigurationId` itself. Active only unless `includeInactive` is set.
  No credentials or recipient addresses. Needs `email:config:view`.

## 0.136.0

- `get_model` returns `auth.email` (`enabled`, `links`, `templates`) and
  `update_model` / `create_model` take it as a PATCH (`@cmssy/ai-tools`
  0.108.0): cmssy sends verification, password reset and login change
  emails itself through the workspace's email provider. `links` merges,
  `templates` replaces the list, every link needs `{token}`.
- `send_customer_password_reset` and `resend_customer_verification` return
  `emailDelivery { status: SENT | FAILED | OFF, error }`.
- Vendored SDL synced with cmssy#3427. Needs that backend live: older
  backends refuse the new `auth.email` and `emailDelivery` selections.

## 0.135.1

- `list_records` and `bulk_update_records` refuse regex syntax (`|`, `\`,
  `[`, `.*`, `.+`, a leading `^`, a trailing `$`) in a `$regex` filter
  (`@cmssy/ai-tools` 0.107.0). The backend matches `$regex` as a literal
  substring, so such a filter used to return nothing without an error.

## 0.135.0

- `update_model` and `create_model` take `auth.registration` (`"open"` |
  `"closed"`) and `get_model` returns it (`@cmssy/ai-tools` 0.106.0).
  `"closed"` makes `siteMember.register` refuse new sign-ups; admins still
  create accounts and existing pending accounts can still verify. Closing
  sign-up used to need a raw admin GraphQL call.

- Vendored SDL synced with cmssy#3401 (CMS-2201): AI provider keys moved from
  workspaces to organizations. Removes `ai.clearProviderKey`,
  `ai.testProviderConnection`, `AiProvider.configuredProviders`, the
  per-provider `*Model` fields and the key/model fields of
  `UpdateAiProviderInput`; adds `organization.ai`,
  `AiProvider.activeConfigId` / `modelOverride` / `availableConfigs` and
  `AiStatus.activeConfigName`. No tool read the removed fields.

- Vendored SDL synced with cmssy#3406 (CMS-2201 follow-up): adds
  `OrgAiProvider.activeWorkspaceIds`; `AiStatus.canUseAi` is deprecated in
  favour of `isConfigured`. No tool reads either field.

- Vendored SDL synced with cmssy#3408: `AiStatus.canUseAi` removed (use
  `isConfigured`). No tool read it.

## 0.134.3

- Page writes take a page's slug as well as its id, as `get_page` does:
  `publish_page`, `update_page_blocks`, `update_block_content` and the other
  `pageId` tools, plus `parentId` on `create_page` and `update_page_settings`
  (`@cmssy/ai-tools` 0.105.0). A slug used to reach the id-only write path and
  fail with "Page not found". A slug without its leading `/` resolves too.
- `update_form` and `create_form` take the `null`s `get_form` returns
  (`redirectUrl`, `emailConfigurationId`, `description`, `defaultValue`,
  validation limits, `showWhen`/`requiredWhen`), so a form read back and
  sent again no longer fails with "expected string, received null".

## 0.134.2

- `list_records` and `list_products` take `sort` as `<fieldKey>_asc` or
  `<fieldKey>_desc` (`@cmssy/ai-tools` 0.104.2). The records API rejects any
  other form, such as `createdAt` or `-updatedAt` (CMS-2199).

## 0.134.1

- `get_site_setup` bundles the `cmssy init` files from `@cmssy/cli` 19.28.1:
  the `.env.example` it hands over now says `npx @cmssy/cli@latest link`, so a
  stale npx cache cannot run an old CLI.

## 0.134.0

- The server sends instructions on connect: an agent asked to build a site
  on cmssy starts from `get_site_setup` and follows the order deploy,
  preview URL, editor handshake, pages with header and footer in their
  layout regions, publish.
- `get_site_setup` returns the files `cmssy init` writes for Next.js
  (bundled from `@cmssy/cli`), the SDK packages, the workspace's env vars
  filled in, and the steps - including the `content.changed` webhook that
  revalidates the site on publish, and accepting a proposed block manifest.
- `set_preview_url` stores the deployed app's origin as the address the
  editor frames.

## 0.133.1

- The README documents the hosted endpoint `https://api.cmssy.io/mcp`:
  sign-in for Claude and Codex, or `Authorization: Bearer cs_...` for a
  client with an API key field.
- The MCPB bundle manifest is gone: no directory takes MCPB any more, and
  Claude Desktop connects to the hosted endpoint.
- Vendored SDL synced with production.

## 0.133.0

- The workspace info and `cmssy://workspace` resource report every plan
  limit the API serves: the upload size (`maxUploadMb`), orders per month
  (`maxOrdersMonth`) and whether single sign-on is included (`canUseSso`).
  Only pages and orders can be unlimited (`null`); every other limit is a
  number.
- Vendored SDL synced with production.

## 0.132.1

- The workspace info and `cmssy://workspace` resource stop reading the
  `canRemoveBranding` and `canUseCart` plan flags. Brand assets and the cart
  are on every plan, and the API drops both fields.

## 0.132.0

- `patch_block_content` reaches a string nested in a list or object
  (`fieldPath: "tabs.0.label"`) and gains `replace_all`, which sets the whole
  string given `expected`, its current value - refused if it moved.
- A write's unknown-field / unknown-type warning says when the workspace block
  manifest was last synced: a field newer than the manifest is fine, sync it
  rather than change the content.

## 0.131.1

- `add_block_to_page` stores the block's `advanced` bucket. It was dropped
  on both the page body and the layout region path, so a value set on the
  advanced tab (e.g. a contact block's form) never reached the page.

## 0.131.0

- `delete_page` moves the page and its subtree to the trash instead of
  deleting it; the group stays restorable for 30 days.
- New `list_trashed_pages` tool: the page trash, newest first - each deleted
  group's root with `deletedAt`, who deleted it, `descendantCount` and
  `expiresAt`, when it is deleted permanently.
- New `restore_page` tool: brings a trashed group back as unpublished
  drafts. Refused, restoring nothing, when a live page holds one of its slugs
  or the plan's page limit would be exceeded. There is no permanent-delete
  tool; purging the trash stays in the admin.
- `@cmssy/ai-tools` 0.103.0, which also carries 0.102.0: `create_form`,
  `update_form`, `create_webhook` and `update_webhook` ask for confirmation.

## 0.130.0

- `get_order` returns `invoices`: every invoice recorded for the order,
  oldest first - at most one of kind `invoice`, then its `correction`s -
  each with `number`, `url`, `provider` and `issuedAt`.
- New `record_order_invoice_correction` tool: attach a correction invoice
  (credit note) to an order that already has its invoice, e.g. after a
  refund. Same input as `record_order_invoice` (@cmssy/ai-tools 0.101.0).

## 0.129.1

- The MCP registry entry lists the hosted endpoint `https://api.cmssy.io/mcp`
  (streamable HTTP, browser sign-in) next to the npm package.

## 0.129.0

- `get_record`, `list_records`, `list_products`, `create_record` and
  `update_record` return `url`, the record's live storefront link built by
  the server from the model's `urlPattern` and the site's public site URL
  (null when there is none). `list_records` now sends its `locale` to the
  server, for the data and for `url`. `get_model` returns `urlPattern`.
- `@cmssy/ai-tools` 0.100.1: the record tools also name an undelivered
  model (`deliveryAccess: none`, or the login model) as a reason `url` is null.

## 0.128.0

- `create_model` and `update_model` take `urlPattern` - where the model's
  records live on the storefront, e.g. `/p/{slug}` (null clears it). Record
  tool descriptions tell the agent to link with a record's `url` and never
  build a storefront URL itself (@cmssy/ai-tools 0.100.0). The `url` itself
  and `get_model`'s `urlPattern` follow in the next release, once the
  backend serving them is in production.

## 0.127.1

- Tool descriptions for `update_cart_config`, `get_order` and
  `set_company_vat_verified` say that goods shipped out of the EU VAT area
  are zero-rated as an export for an EU seller too, not only for a seller
  outside the EU (@cmssy/ai-tools 0.99.1).

## 0.127.0

- `get_order` returns `refundedAmount`, `refundedAt` and `refundReferences`,
  so an agent can tell how much of an order was refunded and how much is
  left (`amountPaid - refundedAmount`). `balanceDue` is unchanged
  (@cmssy/ai-tools 0.99.0).

## 0.126.0

- `get_order_pipeline` no longer reads `isTerminal`; the backend drops the
  field from order pipeline stages.

## 0.125.0

- `update_model` takes `fieldOrder`, every field key once, to reorder a
  model's fields (@cmssy/ai-tools 0.98.0).

## 0.124.0

- No confirmation step. A destructive tool runs on its first call; the
  `_confirm` argument and the `needsConfirmation` answer are gone. The
  MCP client's own tool approval is the check, and every such tool is
  still annotated `destructiveHint`.
- Breaking for a host: `ConfirmGate`, `ConfirmStore` and `ConsumeOutcome`
  are no longer exported, and `resolveWorkspace` returns `{ client }`.

## 0.123.1

- Optional tool arguments are advertised as optional again on a host
  that resolves zod 4.3.x. Each argument's JSON coercion now sits inside
  its `optional`/`default` wrapper instead of around it, so its
  optionality no longer depends on how the zod version reads a pipe. On
  zod 4.3.6 the hosted server listed every argument as required, and
  `update_model` could not be called without removing a field.

## 0.123.0

- `get_page` returns the page `version`, the value `patch_block_content`
  takes as `expectedVersion`. Before, a caller had no way to read it.
- `@cmssy/ai-tools` 0.97.0.

## 0.122.0

- Record visibility (CMS-2145): `create_record`, `update_record` and
  `bulk_update_records` take `published`; `list_records` and `get_record`
  return it. An unpublished record stays off every public read until
  published again. Needs the API that serves `ModelRecord.published`.
- Vendored `schema.graphql` re-synced with the backend.
- `@cmssy/ai-tools` 0.96.0.

## 0.121.0

- Retired per-record currency (CMS-2138): model reads no longer select
  `product.currencyField` or `product.roles.currency` (deprecated by the API,
  always `null` / `"currency"`), and `update_model` / `create_model` no longer
  take `product.currencyField` - a `null` sent by an older caller is dropped
  instead of forwarded.
- `@cmssy/ai-tools` 0.95.0, `@cmssy/types` 0.71.0.

## 0.120.0

- Variant prices per currency (CMS-2143): `set_product_currency_prices` takes
  `variants` (`[{ variantKey, prices }]`, the key from `list_products`
  `variants[].key`) and writes each variant's prices in additional currencies
  without touching its default-currency price, SKU or stock. A variant left
  out keeps its prices, `prices: []` clears them, omitted `variants` leaves
  every variant untouched. Prefer it over `set_product_variants`
  `currencyPrices` for price-only edits.
- `list_orders` takes `currency` (ISO 4217). Paging is `skip` + `limit`
  (there is no `offset`); `skip` must be >= 0 and `limit` 1-100, the API's
  cap, instead of being clamped silently.
- Vendored SDL synced from production.
- `@cmssy/ai-tools` 0.94.0.

## 0.119.0

- Multi-currency (CMS-2143): new `set_product_currency_prices` (confirm-gated)
  replaces a product's prices and volume breaks in the workspace's additional
  currencies; `set_product_variants` takes `currencyPrices` per variant, and
  `get_record` plus every product price write read back `currencyPrices` and
  `variantCurrencyPrices`.
- `update_cart_config` takes `additionalCurrencies` and a shipping method's
  `currencyPrices`; the cart config reads both back.
- `create_sales_channel` / `update_sales_channel` take `currency` (null resets
  to the default currency); channel reads return it.
- `set_price_list_entry`, `set_price_list_entries` and
  `remove_price_list_entries` take a row `currency`; `get_price_list` pages one
  currency's rows (`currency`) and returns `overrideCountByCurrency`.
- `create_discount` / `update_discount` take `minSubtotalByCurrency`;
  `get_discount` returns it. `update_discount` takes `minSubtotal: null` to
  clear it; a discount currency must be an uppercase ISO code.
- `update_model` takes `product.currencyField` only as `null` (clears a stored
  override).
- `create_manual_order` takes `currency`.
- Vendored SDL synced from production.
- `@cmssy/ai-tools` 0.93.0, `@cmssy/types` 0.70.0.

## 0.118.0

- Exports (CMS-2125): a seller outside the EU zero-rates orders shipped to
  another country as tax treatment `export`. `update_cart_config` takes
  `exportNote` (the printed legal note, max 500 characters, null restores the
  default) and the cart config reads it back; `get_order` can return kind
  `export`.
- Vendored SDL synced with the backend.
- `@cmssy/ai-tools` 0.92.0, `@cmssy/types` 0.69.0.

## 0.117.0

- Reverse charge (CMS-2121): new `set_company_vat_id`,
  `set_company_vat_verified` and `set_company_tax_exemption` (the last two
  confirm-gated), each returning the company's vatId, vatCountry,
  vatVerifiedAt, vatVerifiedBy and taxExemptReason. `get_record` reads the
  same fields.
- `create_manual_order` takes `shippingAddress`; its country decides reverse
  charge for a verified company buyer.
- `get_order` returns `taxTreatment` (kind, legalNote and the VAT facts it was
  frozen with) and `removedTax`.
- `update_cart_config` takes `sellerCountry` and `reverseChargeNote`, and the
  cart config reads them back.
- Vendored SDL synced with the backend.
- `@cmssy/ai-tools` 0.91.0, `@cmssy/types` 0.68.0.

## 0.116.0

- Sales channels (CMS-2123): new `list_sales_channels`, `get_sales_channel`,
  `create_sales_channel`, `update_sales_channel` and `delete_sales_channel`
  (confirm-gated). Each channel reads back its key, displayMode, priceAccess,
  activePriceList, priceLists, nextChangeAt and activeCartCount - the open
  carts a delete would abandon.
- `create_price_list` / `update_price_list` take `channels` (keys; `[]`
  unpublishes); price list reads return the channels a list is published to.
- `get_order` returns `channel`, `priceList` and `priceListSource`, the
  `pricingChain` (buyer, channelDated, channelBase) with `deleted` on every
  list reference, and each line's `priceListId` / `priceListSource`.
- `list_carts` returns the `channel` a cart was started on.
- Vendored SDL synced with the backend.
- `@cmssy/ai-tools` 0.90.0, `@cmssy/types` 0.67.0.

## 0.115.0

- Net/gross per buyer type (CMS-2117): `update_cart_config` takes
  `companyTaxRounding` (`per_line` | `per_rate`), the workspace's VAT rounding
  for company buyers who read net prices - consumers are always `per_line`;
  `get_site_config` reads it back.
- `get_order` returns `displayMode` (net or gross), `taxRoundingMethod` and
  `amounts` - net, tax and gross of subtotal, discount, shipping and total.
- New `set_company_price_display_mode` (net | gross | null) and
  `set_company_tax_rounding` (per_line | per_rate | null) set a company
  record's overrides; null falls back to the default. Both apply to carts
  started after the change and need `customers:manage`.
- Vendored SDL synced with the backend.
- `@cmssy/ai-tools` 0.89.0.

## 0.114.0

- Quantity rules: `set_product_tiers` takes an optional `increment` (order
  step, 1-999; 1 removes it, omitted keeps it), and `list_products` /
  `set_product_tiers` return `quantityIncrement`. `set_price_list_entry` /
  `set_price_list_entries` take optional `minQuantity` / `maxQuantity`
  (1-999, null = none); a write replaces the whole entry, so re-send the
  bounds to keep them. `get_price_list` returns both bounds per entry.
- Vendored SDL synced with the backend (quantity rules, `productSources`
  removed).
- `@cmssy/ai-tools` 0.88.0.

## 0.113.0

- `update_cart_config` no longer takes `productSources`: a store sells every
  public model whose product capability is enabled (`update_model`,
  `product.enabled`). The input is strict, so the old field is refused rather
  than ignored. `get_site_config` stops reading `productSources` (deprecated
  on the backend) - `list_models` shows which models are products.
- `update_cart_config` caps `maxItemsPerCart` / `maxQuantityPerItem` at 50 /
  999, the most the cart enforces.
- `@cmssy/ai-tools` 0.87.0.

## 0.112.0

- Price lists can mark up and expire: `percentOff` takes -1000 to 99.99
  (negative = above the catalogue), and `create_price_list` /
  `update_price_list` take `startsAt` / `endsAt` (null clears a bound).
  `list_price_lists` and `get_price_list` return both bounds and `active`.
- `@cmssy/ai-tools` 0.86.0.

## 0.111.0

- `get_order` returns each line's `listUnitPrice` (the unit
  price before any quantity tier) and `priceSource` - `catalogue`,
  `price_list_entry` or `price_list_percent` - so an assistant can say where a
  line's price came from. Older orders have neither.

## 0.110.0

- `@cmssy/ai-tools` 0.85.0 and `@cmssy/types` 0.65.0: the order, cart,
  shipment and return vocabularies the tools validate against now come from
  `@cmssy/types` instead of local copies. `list_orders` `paymentStatus` and
  `list_carts` `status` are validated against those vocabularies - an unknown
  value is refused by the tool rather than by the API.

## 0.109.0

- **Cart deletion and warehouse queues** (`@cmssy/ai-tools` 0.84.0): new
  `delete_carts` permanently deletes 1 to 100 carts with their analytics
  events and any discount use they held - all or nothing, a cart already
  turned into an order is refused. It is confirm-gated. `list_orders` takes
  `queue` (`to_pack`, `in_transit`, `shipping_problem`, `returns`), the admin
  order list's warehouse tabs.

## 0.108.0

- **Price lists** (`@cmssy/ai-tools` 0.83.0, cmssy CMS-2111): new
  `list_price_lists`, `get_price_list`, `create_price_list`,
  `update_price_list`, `delete_price_list`, `set_price_list_entry`,
  `set_price_list_entries`, `remove_price_list_entries`,
  `set_customer_price_list` and `set_company_price_list`. A list is a percent
  off the catalogue plus fixed prices per product or variant, assigned to a
  company or to a customer without one. `delete_price_list`,
  `set_price_list_entries` and `remove_price_list_entries` are confirm-gated.
- Customers carry `priceList` (their own) and `effectivePriceList` (the one
  that prices them, from the customer or their company); `get_order` returns
  the `priceListName` the order was priced under.

## 0.107.0

- **Company models and company roles** (`@cmssy/ai-tools` 0.82.0, cmssy
  CMS-2108): `create_model`, `update_model` and `get_model` take and return
  `company { enabled }`, the capability that makes a model the companies an
  account model's company field links. New `set_customer_company_role` gives a
  customer a role (`admin`, `buyer`) in the company they belong to now; it is
  confirm-gated like `suspend_customer`. The role is cleared whenever the
  customer's company changes.
- `@cmssy/types` 0.64.0.

## 0.106.0

- **Company role field removed** (`@cmssy/ai-tools` 0.81.0, cmssy CMS-1912):
  a member's company role is an ordinary model field now. `create_model` and
  `update_model` no longer take `auth.companyRoleField`, and `get_model` no
  longer returns it. Customers keep `companyRole`.

## 0.105.0

- **Member accounts** (`@cmssy/ai-tools` 0.80.0, cmssy CMS-2107):
  - a model field carries `memberCanSet`: a signed-in member may change it on
    their own account. `get_model` returns it, `create_model` and
    `update_model` set it;
  - cmssy no longer emails customers. `send_customer_password_reset` and
    `resend_customer_verification` hand a token to your app as the
    `account.password_reset_requested` / `account.verification_requested`
    webhook events, and return `endpointSubscribed` - false means no enabled
    endpoint receives the event, so nothing reaches the customer.

## 0.104.0

- **Order returns** (`@cmssy/ai-tools` 0.78.0, cmssy CMS-2103):
  - new `create_return`, `approve_return`, `reject_return`, `cancel_return`,
    `receive_return`, `refund_return`, `complete_return` and
    `update_return_tracking`; refunding, canceling and rejecting a return ask
    for confirmation;
  - `get_order` returns each return with its lines, reasons, received and
    restocked units, return-parcel tracking, refunded amount and history;
  - `update_cart_config` sets and `get_site_config` reads
    `cartConfig.returnWindowDays`.

## 0.103.0

- **Order status model** (`@cmssy/ai-tools` 0.76.0, cmssy CMS-2100):
  - `list_orders` and `get_order` return `deliveryStatus` and `state` next to
    `paymentStatus` and `fulfillmentStatus`, and `get_order` adds
    `fulfilledAt`, `deliveredAt` and `closedAt`;
  - `list_orders` filters on `deliveryStatus` and `state`;
  - each parcel carries its `items`, `shippedAt` and `deliveredAt`, and
    `create_shipment` takes the `items` a parcel carries;
  - new `close_order` and `reopen_order`;
  - `transition_order_fulfillment`, the collapsed `status` and the parcel
    `partial` flag are gone.
- `get_site_config` reads and `update_cart_config` sets
  `cartConfig.autoCloseOrders`.

## 0.102.0

- **Shipping label link** (`@cmssy/ai-tools` 0.74.0): `get_order` returns each
  parcel's `labelUrl`, the printable label a carrier integration stored;
  `create_shipment` sets it and `update_shipment` changes or clears it.

## 0.101.0

- **Canceled shipment status** (`@cmssy/ai-tools` 0.73.0): `create_shipment`
  and `update_shipment` accept `canceled`, the status cmssy gives a parcel whose
  failed label an admin asked to buy again.

## 0.100.0

- **Custom order fields** (`@cmssy/ai-tools` 0.72.0): `get_order` returns the
  order's `customFields` by key, and `update_order_details` takes a
  `customFields` patch (a value sets a field, `null` removes it).
  `get_site_config` and `update_cart_config` carry the field definitions as
  `orderFields` (8 types, `customerCanSet`, `required` only with it), replaced
  as a whole list.

## 0.99.0

- **Field labels per language** (`@cmssy/ai-tools` 0.71.0): a model or page-type
  field's `label` and `description` are text per language code
  (`{ en: "Size", pl: "Rozmiar" }`), and `options` are `{ value, label }` -
  the value is what records store. `get_model` and `get_page_type` return that
  shape; `create_model`, `update_model`, `create_page_type` and
  `update_page_type` take it.

## 0.98.0

- **Parcels on an order** (`@cmssy/ai-tools` 0.70.0): `create_shipment` adds a
  parcel - carrier, tracking number, tracking link, status, an optional note,
  and `partial` for a split delivery. `update_shipment` changes one parcel's
  status or tracking (null clears a field) and can add a note to its history.
  `get_order` returns the parcels with their ids.
- **Tracking moved off the order**: `transition_order_fulfillment` and
  `update_order_details` no longer take `trackingNumber` / `trackingCarrier`,
  and `get_order` no longer reads them.

## 0.97.0

- **`bulk_update_records`** (`@cmssy/ai-tools` 0.69.0): set field values or a
  status on many records of a model at once - explicit ids (up to 200) or every
  record matching a filter, continued with `cursor`. It needs the user's
  confirmation, like the other bulk writes.
- **`delete_media_folder` and `delete_page_type` need confirmation**, and the
  media folder tools ask for the permissions their mutations check (ai-tools
  0.69.0).

## 0.96.0

- **The package is also a library (CMS-2095).** `import { createServer,
  createHostedServer } from "@cmssy/mcp-server"` - `main` now points at
  `dist/lib.js`; the `cmssy-mcp` binary is unchanged.
- **`createHostedServer`** builds the same tool catalogue for a server that
  holds no token and no disk: every tool takes a `workspace`
  (`<orgSlug>/<workspaceSlug>`) that the host resolves to a GraphQL executor
  and a confirmation store, plus a `list_workspaces` tool. `upload_media`
  takes a URL only and fetches it through the host's `fetchUrl`.
- **A hosted confirmation covers its workspace.** The ref's hash and the
  summary the user approves both include `workspace`, so a ref issued in one
  workspace is refused in another, even with one store per connection.
- **The host's duties are written down** - README, "Hosting the server".
- **`upload_media` stops reading a URL at 50MB** instead of buffering the whole
  body first, on stdio too.
- **`create_webhook` is annotated `destructiveHint` + `openWorldHint`**: it
  sends workspace events to a URL the caller picks, so Claude prompts for it.
- **`createCmssyApi(execute, workspaceId)`** wraps an in-process executor; the
  introspected selection sets are cached at module scope, not per request.
- **Tool descriptions no longer tell the model when to call a tool**
  (`@cmssy/ai-tools@0.67.0`). The server's confirmation gate is unchanged.

## 0.92.2

- **`create_model` / `update_model` / page-type tools describe two more rules the
  server grades (CMS-1691).** `@cmssy/ai-tools@0.64.2`: `variantAxes` says every
  axis must be a distinct existing select field with at least one option, and
  `defaultValue` states the seed rule - a default is a string, seeds only a
  field holding one string, number or boolean, and a structured type or a
  hasMany relation is refused on a model. Describe text only.

## 0.92.1

- **`create_model` / `update_model` now say what each product role's field must be (CMS-2060).**
  `@cmssy/ai-tools@0.64.1`: every role names the field type the server accepts
  (number for price/inventory, string-valued for name/currency/sku/taxRate,
  media / list of media / text / url for image), that `skuField`,
  `currencyField` and `taxRateField` may not name a translatable field, and when
  the field has to exist. `update_model` also says that a fields-only change is
  graded against the roles while the product is enabled. Describe text only.

## 0.91.0

- **`update_form` stops clearing the settings keys you did not name (CMS-1948).**
  The tool's contract is a patch, but `settings` went to the server whole, and
  the server assigns that subtree wholesale and fills whatever is missing from
  its defaults. So `update_form { idOrSlug: "contact", settings: { successMessage:
  { pl: "Dziękujemy" } } }` - a copy change - also stored `emailRecipients: []`,
  `emailConfigurationId: null` and `redirectUrl: null`, and reset four more keys.
  `@cmssy/ai-tools@0.64.0` now reads the form first and lays the named keys over
  the stored ones.
- `fields` is unchanged and still replaces the whole array. That difference now
  appears in the tool's description, where an agent reads it, rather than inside
  one field's `describe()`.

## 0.90.0

- **A tool that reads before it writes now names itself on the write (CMS-2004).**
  The client announced the tool on the first request of a tool call and stayed
  quiet on the rest, which was right while the only consumer was a client
  marker. Once the backend started writing an audit entry keyed off that
  header, the name had to land on a specific request instead of on any one:
  `update_page_settings` loads the page to carry `expectedVersion`, so the read
  took the announcement and the mutation the backend audits went out unnamed.
  Measured on production on 2026-10-02 - the row said `MCP server` with no
  tool. Ten page operations read before they write and were all affected:
  `update_page_blocks`, `update_page_settings`, `publish_page`,
  `update_page_layout`, `add_block_to_page`, `promote_dev_draft`,
  `update_block_content`, `patch_block_content`, `remove_block_from_page` and
  the dev-draft save behind them.
- `x-cmssy-mcp-tool` now rides every request inside a tool call, and the new
  `x-cmssy-mcp-call-start` header says which of them opened it (`1` on the
  first, `0` after). The tool-call analytics event is one per call, so without
  that second header a page edit would be counted once per request it makes.
  A backend that does not read the new header counts those requests separately
  until it is deployed; the audit entry is correct either way.

## 0.87.0

- **The per-form webhook is gone from every form operation (CMS-1956).**
  `FormSettings.webhookUrl`, `FormSettingsInput.webhookUrl` and
  `FormSubmission.webhookDelivery` were deleted from the backend, so
  `list_forms`, `get_form`, `create_form`, `update_form`,
  `list_form_submissions` and `get_form_submission` stopped selecting them.
  A form never had a webhook setting of its own worth keeping: the submission
  event has travelled the durable workspace transport as `form.submitted` since
  CMS-1955 - signed, retried eight times, swept and visible in a delivery log
  you can replay - while the per-form field was a second, unsigned, single-shot
  dispatch whose `webhookDelivery` sub-document could sit at `pending` forever
  because nothing reconciled it. To get a submission to an external system,
  subscribe a workspace endpoint to `form.submitted` with `create_webhook`; the
  event carries the submission id, and `get_form_submission` reads the answers
  on the same `forms:submissions:view` permission the subscription already
  needs.
- `@cmssy/ai-tools` moves to **0.62.0**, which drops `webhookUrl` from the
  `create_form` and `update_form` input schemas. On 0.61.0 the argument was
  silently stripped by Zod, so an agent that set it was told the write
  succeeded and no webhook was ever sent.
- The vendored SDL was synced with the proposed backend schema. That also brings
  three surfaces the copy had drifted behind, measured from the diff rather than
  assumed: the audit-log origin axis `AuditLogVia` with `MCP`/`SPOTLIGHT` and the
  `via` filter on `auditLog.list` (CMS-1772), the deletion and page-lifecycle
  actions `FORM_DELETED`, `FORM_SUBMISSION_DELETED`, `MODEL_DELETED`,
  `RECORD_DELETED`, `PRODUCT_BULK_DELETED`, `PAGE_DELETED`,
  `PAGE_LOCK_TAKEN_OVER` and the rest (CMS-1989), and the whole organization
  audit log - `OrganizationAuditLog`, `OrgAuditLogAction`,
  `OrgAuditLogEntityType` (CMS-1967). No operation here selects them yet; the
  harness can now see them.

## 0.86.0

- **`--version` and `--help` work with no credentials present (CMS-1974).**
  The token check used to run ahead of argument handling, so
  `npx @cmssy/mcp-server --version` answered
  `Error: API token required` and there was no way to ask a running install
  which build it was. That is the first diagnostic question when a stale npx
  cache serves a pre-cutover server (CMS-1971), and the server could not answer
  it. Both flags, and their short forms `-v` and `-h`, now print to stdout and
  exit 0 before anything reads a credential. The version comes from
  `package.json`, so it cannot drift from what npm served.
- **Also in this release, from commits that landed on `main` without an entry.**
  The vendored SDL was synced with production twice (3c6bc72, 9c883c6): the
  audit-log surface gained `AuditLogActorKind` with `SYSTEM`/`USER`, the
  `actorKind`, `userId` and `userName` fields on an entry, a `WEBHOOK` entity
  type, and the `USER_ADDED`, `WEBHOOK_AUTO_DISABLED`, `WEBHOOK_CREATED`,
  `WEBHOOK_DELETED`, `WEBHOOK_DELIVERY_REPLAYED`, `WEBHOOK_SECRET_ROTATED` and
  `WEBHOOK_UPDATED` actions. `USER_OWNERSHIP_TRANSFERRED` went, so an operation
  selecting it no longer validates - the backend deleted the action in CMS-1590
  after it produced zero rows on production and on staging.
- **The npx spec in `.mcp.json` and the README is pinned to `@latest`
  (CMS-1971, 452ecce).** An unpinned spec lets a warm `npx` cache serve a
  server from before a schema cutover. The README's diagnostic now asks the
  *unpinned* spec first and compares: `@latest --version` re-resolves, so it is
  the one command that cannot see a stale cache.

## 0.85.0

- **`redeliver_webhook_delivery` runs against the live mutation (CMS-1955).**
  The vendored SDL was refreshed from production, which now serves
  `webhook.redeliver`, `WebhookDelivery.replayOf` and
  `WebhookDelivery.responseBody`. Published without an entry here; recorded
  after the fact.

## 0.84.0

- **Form submissions report what the webhook dispatch established (CMS-1954).**
  `list_form_submissions` and `get_form_submission` read
  `webhookDelivery { status at responseCode error }` instead of the boolean
  `webhookSent`, which the backend deprecated in CMS-1952 and will delete.
  `status` is `pending`, `delivered`, `refused` or `unknown`: an abort, a
  timeout, `ECONNRESET` and 408/502/503/504 are `unknown`, because the receiver
  may have committed before the connection went away. A `refused` carrying a
  `responseCode` arrived and was rejected; one without never arrived. Requires a
  backend that serves `FormSubmission.webhookDelivery`.
- The operation harness now also fails on any selection of a field the SDL marks
  `@deprecated`, so the next field the backend schedules for deletion cannot
  ship inside a published server.

## 0.81.0

- **Customer account actions (CMS-1921).** `send_customer_password_reset`,
  `resend_customer_verification` and `unlock_customer` (`customers:manage`)
  over the backend's `customer.sendPasswordReset`, `resendVerification` and
  `unlock`. The two email tools return `{ customer, emailSent }`;
  `emailSent: false` means the link was issued but the mailer did not take
  the email. Requires `@cmssy/ai-tools` 0.58.1 and a backend that serves the
  three mutations.

## 0.80.0

- **Customer order stats (CMS-1920).** `list_customers`, `get_customer`,
  `suspend_customer` and `unsuspend_customer` return `orderStats` with every
  customer: the count of non-canceled orders, the date of the last one and
  net spend (paid minus refunded, minor units) as one entry per currency.
  `null` when the token may not view orders. Requires `@cmssy/ai-tools`
  0.57.0 and a backend that serves `Customer.orderStats`.

## 0.79.1

- **Company hints on `list_orders` (CMS-1915).** The tool now says that
  `companyId` wants the company record's id (found with `list_records` on
  the model named by the account model's `auth.companyField`) and that
  `search` matches the customer email or the frozen company name. Requires
  `@cmssy/ai-tools` 0.56.1.

## 0.79.0

- **Order attribution (CMS-1915).** `list_orders` and `get_order` return
  `customerId`, `companyId` and `companyName` (null on guest orders), and
  `list_orders` takes a `companyId` filter, so a B2B company's orders can be
  found and attributed. Requires `@cmssy/ai-tools` 0.56.0; the backend has
  served the fields since CMS-1912.

## 0.78.1

- `list_customers` accepts a model slug as `modelId`, like every other model-taking tool, and refuses an unknown model with an error instead of answering an empty page.

## 0.78.0

- **Customers (CMS-1911).** `list_customers`, `get_customer`
  (`customers:view`), `suspend_customer` and `unsuspend_customer`
  (`customers:manage`) over the backend's `customer` root: accounts that
  sign in to the site, with status, verification, last login, company and
  role. `get_customer` adds the profile record's data.
- **Accounts config on models (CMS-1912).** `create_model` / `update_model`
  take an `auth` patch (enabled, strategy, identityField, companyField,
  companyRoleField, verification, lockout); `get_model` / `list_models`
  return `auth`. `update_model.auth` merges over the stored config on the
  backend, so omitted keys keep their values and `null` clears a company key.
- **Product roles read back (CMS-1913).** The model fragment requests
  `product.nameField/currencyField/imageField/taxRateField` and the resolved
  `product.roles`, now that production serves them.
- **Shipping rules (CMS-1906).** `update_cart_config.shippingMethods[]`
  take `countries`, `minSubtotal`, `maxSubtotal` and `freeAbove`;
  `get_site_config` reads them back. Requires `@cmssy/ai-tools` 0.55.0 and
  a backend at `02d6dd8d0` or later.

## 0.77.0

- **`list_members` is now `list_team` (CMS-1909).** The tool lists the
  people who manage the workspace (staff, invitations, roles). "Member" is
  reserved for shoppers from now on - those are records of the customer
  model, listed with `list_records`. No alias: agents calling `list_members`
  get "unknown tool". Requires `@cmssy/ai-tools` 0.54.0.

## 0.76.0

- **Cart config parity (CMS-1908).** `update_cart_config` now takes every
  field the admin cart page can set: `maxItemsPerCart`, `maxQuantityPerItem`,
  `sessionTTLDays`, `loggedInTTLDays`, `enableSavedCarts`,
  `enableQuoteRequests`. `get_site_config` reads the two session lifetimes
  back, so an agent can read-modify-write the whole cart config without the
  admin. A test now diffs the backend SDL (`CartConfigInput`,
  `ShippingMethodInput`, `TaxRateInput`, `CartProductSourceInput`, and the
  `CartConfig` read side) against the tool schema and the query, so a new
  backend field fails CI here until the tool knows it. Requires
  `@cmssy/ai-tools` 0.53.0. Shipping-rule fields (CMS-1906) follow once that
  backend is in production.

## 0.75.0

- **Cart product sources are model slugs only (CMS-1907).**
  `update_cart_config.productSources` takes `{ modelSlug }` and refuses the
  old per-source `fieldMapping`; `get_site_config` no longer returns one.
  Which record fields hold the name, price, currency, image, SKU and tax
  rate is now set on the model: `create_model`/`update_model` take
  `product.nameField`, `currencyField`, `imageField` and `taxRateField`
  (nullable overrides, null clears) on a cmssy backend that has them.
  Requires `@cmssy/ai-tools` 0.52.0. `get_model` will return the resolved
  `product.roles` once the backend serving them is in production.

## 0.74.0

- **`update_page_settings` takes `order` (CMS-1904).** The 0-based
  position among the siblings under the page's (new or current) parent -
  the order the admin page tree and any tree-driven navigation show.
  Reordering a docs section no longer needs a raw `page.move` call.
  Requires `@cmssy/ai-tools` 0.51.0 and a cmssy backend that accepts
  `UpdatePageSettingsInput.order`.

## 0.73.0

- **The server tells cmssy who is calling (CMS-1865).** Every GraphQL
  request carries `x-cmssy-client: mcp-server/<version>`, and the first
  request of each tool call carries `x-cmssy-mcp-tool: <tool>`. cmssy uses
  the pair to stamp a workspace's first MCP call and to count tool calls in
  product analytics. No tool argument or content leaves the process for
  that: only the tool name and the version.

## 0.72.0

- **`list_block_usage` - where each block type is stored (CMS-1881).**
  Counts every block type across page drafts, published pages, layout
  drafts, published layouts and dev drafts (optionally history), and lists
  the pages. `orphanTypes` are used but no longer registered by the site;
  `unusedTypes` are registered but used nowhere. Needs `pages:view`.
  Backed by `blockManifest.usage`; `@cmssy/ai-tools` 0.49.0; vendored SDL
  synced with cmssy (versioned block manifest, block usage).

## 0.71.0

- **`import_records` updates by key instead of duplicating (CMS-1837).**
  `upsertKey` names one of the model's `uniqueFields` or its product
  `skuField`. A row matching an existing record updates it, and only the
  row's keys change. Other rows are created. The result adds `updatedCount`
  and `records { row id action }`. `create_model` / `update_model` take
  `uniqueFields`, and `get_model` returns it. `@cmssy/ai-tools` 0.48.0;
  vendored SDL synced with cmssy#2543.

## 0.64.0

- **`get_workspace_info` no longer reports `maxAiTokensMonth` (CMS-1761).**
  AI in cmssy is bring-your-own-key only; the platform credit allowance and
  its `OrganizationLimits.maxAiTokensMonth` field are gone from the backend
  (cmssy#2452), so the workspace query stops selecting it and the limits
  type drops it. Vendored SDL synced with cmssy#2452, which also removes
  `AiMutations.resetTokenUsage`, `AiQueries.usage` / `configuration`,
  `AiStatus.tokensRemaining` and the `aiCredits*` usage fields this server
  never read.

## 0.63.0

- **`take_over_page_lock` (CMS-1674).** Server-side lock enforcement refuses
  `publish_page` and every other write with `PAGE_LOCKED` while a human holds
  the page open, and the holder's TTL does not lapse while their tab stays
  visible. The new tool reassigns the lock to the caller (`page.takeOverLock`)
  and reports `lockHeldByMe`, so an agent can decide whether to retry the
  write. The previous holder is bounced to read-only; the tool description
  tells the model to confirm first. `@cmssy/ai-tools` 0.45.0.

## 0.62.0

- **`update_region_settings` writes through `page.updateLayout` (CMS-1672).**
  The backend folded region settings into `UpdatePageLayoutInput.layoutRegionSettings`
  and removed `page.updateLayoutRegionSettings`, so a layout save is one
  version-guarded write instead of two. The tool's read-merge-write, pruning,
  `expectedVersion` handling and `blockWarnings` are unchanged; only the
  mutation underneath is. Vendored SDL synced with cmssy#2428. Needs a backend
  that has cmssy#2428 deployed.

## 0.59.0

- **Relation fields on page types (CMS-1686).** `create_page_type` /
  `update_page_type` accept `relationTo` and `relationType` on a field
  (via @cmssy/ai-tools 0.41.0) and send `relationTo` to the backend exactly
  as given - a page-type relation may point at a collection (`pages`,
  `forms`, `media_assets`, `users`, `model_records`) or at `model:<slug>`,
  so the `model:` prefixing the model tools do would corrupt it.
  `get_page_type` now selects and returns both keys, so the documented
  get -> edit -> update cycle no longer strips a relation field's target
  and cardinality.

## 0.58.0

- **`list_forms` / `get_form` / `update_form` work against production again
  (CMS-1728).** The form query stopped selecting `enableCaptcha` in #122, but
  that change never shipped: 0.57.0 still asks for the field, and since
  cmssy#2400 reached production on 2026-09-03 every form read fails with
  `Cannot query field "enableCaptcha" on type "FormSettings"`. This release is
  that fix plus the vendored SDL synced with production.

## 0.56.0

- **Region settings via MCP (CMS-1710).** New `update_region_settings`
  (pageId, region, values, optional expectedVersion) writes
  `page.updateLayoutPositionSettings` with a read-merge-write over the page's
  existing region list, so one region can be set without clobbering the rest.
  Manifest validation errors (`BAD_USER_INPUT`) and `blockWarnings` are
  surfaced verbatim. `get_page` now returns `regionSettings` (the page's own)
  and `resolvedRegions` (effective per region, with `isInherited`,
  `settingsAreInherited` and the source page ids).

## 0.40.0

- **Optimistic concurrency on `update_model` field patches (CMS-933).** The
  tool's get -> merge -> update cycle now sends the model's `updatedAt` it
  read as an `expectedUpdatedAt` precondition; a concurrent edit (admin UI,
  another AI session) between the read and the write makes the update fail
  loudly with `VERSION_CONFLICT` instead of silently reverting it. `get_model`
  returns the model's `updatedAt`. Requires @cmssy/ai-tools >= 0.23.0 and the
  CMS-933 backend deploy.

## 0.39.0

- **Commerce lookups (CMS-940).** `get_discount` finds a discount by its code,
  and order tools return the full money column.

## 0.38.0

- **Model tool gaps closed (CMS-927).** `update_model` is now a field-level
  PATCH (upsert by key + explicit `removeFields`) instead of replace-all, so
  adding a field can no longer drop fields the AI vocabulary could not express
  (e.g. `password` on a members model). The shared field-type enum covers the
  backend's full 28-value `PropertyFieldType`. `create_model`/`update_model`
  accept the `product` capability config as a patch merged onto the stored
  config, and `get_model` returns complete field definitions (hidden, options,
  relations, validation). `relationTo` is now sent in the backend's canonical
  `model:<slug>` form (it was sent bare, breaking relation fields created via
  MCP). `list_records` filters are validated: equality, `$in`, `$gte`/`$lte`,
  `$regex` are supported and anything else is rejected loudly instead of
  silently matching nothing. Requires @cmssy/ai-tools >= 0.20.0 and the
  CMS-927 backend deploy.

## 0.36.0

- **Cart reads `productSources` (CMS-929).** `get_site_config` / cart tools now
  read the multi-model `CartConfig.productSources` (per-source field mapping)
  instead of the removed single `productModelSlug`/`fieldMapping` pair.
  Vendored SDL re-synced with production.

## 0.9.0

- **Dropped model-template tools (headless).** Removed `list_model_templates`
  and `create_model_from_template` — the backend no longer exposes
  `modelTemplates` / `installModelTemplate` (templates are not a headless
  concept). Custom data models (`create_model` / `list_models` / records CRUD)
  are unaffected.

## 0.8.0

- **Dropped block-discovery tools (headless).** Removed `list_block_types`,
  `get_block_schema`, and the `cmssy://blocks` resource — the backend no longer
  exposes a server-side block catalog (blocks live in the consumer app).
  `add_block_to_page` / `update_page_blocks` / `update_page_layout` no longer
  validate block types against the workspace registry (the backend validates on
  save); `add_block_to_page` takes an optional `layoutPosition`.

## 0.7.3

- **Send `expectedVersion` on page content writes (CMS-639).** The
  read-modify-write tools (`update_page_blocks`, `add_block_to_page`,
  `update_block_content`, `remove_block_from_page`) now pass the page version
  they just read as `expectedVersion`, so a concurrent change (e.g. the web
  editor) is rejected with `VERSION_CONFLICT` instead of silently overwriting
  it; re-running the tool re-reads the fresh page and succeeds.
  `patch_block_content` gains an optional `expectedVersion`. Page queries now
  select page-level `version`, and `savePage` returns it. Requires the
  `expectedVersion` input on the backend (deployed).

## 0.7.2

- **Fix `publish_page` / `revert_to_published` against per-axis backend
  mutations (CMS-628).** The backend removed `publishPage(id, blocks)` and
  `revertToPublished(id)` in favour of separate content/layout mutations
  (`publishPageContent` + `publishPageLayout`, `revertContentToPublished` +
  `revertLayoutToPublished`); the tools called the removed mutations and
  failed. Both tools now drive both axes and surface a partial-state error
  if the layout step fails after content already changed.

## 0.7.0

- Bumped `@cmssy/types` to `^0.12.0` (PlatformContext gains `formDefinitions`,
  `branding`, `primaryDomain`).

## 0.6.0

### Breaking

- **Affected write tools now default to `minimal` response** (CMS-490). The
  write tools listed below accept an optional `response: "minimal" | "full"`
  param (default `"minimal"`). Minimal returns a small ack (~200 bytes):
  `{id, slug, hasUnpublishedChanges, updatedAt}` for pages;
  `{pageId, blockId, hasUnpublishedChanges, updatedAt}` for block-on-page
  tools; `{id, slug, status, updatedAt}` for forms; `{id, slug, updatedAt}`
  for models; `{id, status, updatedAt}` for records. Pass `response: "full"`
  to restore the pre-0.6 behavior of returning the full mutation response.

  Rationale: multi-kB response echo after every mutation was burning agent
  context windows on content the agent just wrote. A single docs page touched
  ~6 times during CMS-459 produced ~170kB of echoed HTML; minimal mode cuts
  that by ~95%.

  Tools that accept `response`: `create_page`, `update_page_blocks`,
  `update_page_settings`, `publish_page`, `unpublish_page`,
  `revert_to_published`, `update_page_layout`, `add_block_to_page`,
  `update_block_content`, `remove_block_from_page`, `create_form`,
  `update_form`, `create_model`, `update_model`, `create_record`,
  `update_record`.

  Tools that do NOT accept `response` (already returned a compact ack and are
  unchanged): `patch_block_content`, `delete_page`, `delete_form`,
  `delete_form_submission`, `delete_model`, `delete_record`,
  `update_form_submission_status`, `import_records`,
  `create_model_from_template`.

## 0.5.0

- Added `patch_block_content` tool for surgical HTML edits (CMS-443).
- Added Custom Data Models tools — `list_models`, `get_model`, `create_model`,
  `update_model`, `delete_model`, `list_records`, `get_record`, `create_record`,
  `update_record`, `delete_record`, `import_records`, `list_model_templates`,
  `create_model_from_template` (CMS-489).
