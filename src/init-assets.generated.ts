export const INIT_ASSETS_VERSION = "19.46.0";

export const NEXT_INIT_FILES: ReadonlyArray<{ path: string; content: string }> = [
  {
    "path": ".env.example",
    "content": "# `npx @cmssy/cli@latest link --token cs_...` writes all three into .env.local for you.\n# Your organization slug (Settings -> Headless in the cmssy dashboard)\nCMSSY_ORG_SLUG=\n# Your workspace slug (Settings -> Headless in the cmssy dashboard)\nCMSSY_WORKSPACE_SLUG=\n# Draft/preview secret, generated per workspace (Settings -> Headless)\nCMSSY_DRAFT_SECRET=\n# Signing secret of the content.changed webhook pointed at /api/revalidate (Settings -> Webhooks)\nCMSSY_WEBHOOK_SECRET=\n# Optional, server-only: a cs_ API token scoped to this workspace (Dashboard -> API Tokens).\n# Server delivery reads send it, so a build is budgeted per workspace, not per IP.\n# Delivery reads need no write permission; `cmssy sync-manifest` reads the same var and needs pages:edit.\nCMSSY_API_TOKEN=\n"
  },
  {
    "path": "app/[[...path]]/layout.tsx",
    "content": "import type { ReactNode } from \"react\";\nimport { resolveCmssyLocale } from \"@cmssy/core\";\nimport { cmssy } from \"@/cmssy.config\";\nimport { SiteProviders } from \"@/cmssy/site-providers\";\n\ntype LayoutProps = {\n  children: ReactNode;\n  params: Promise<{ path?: string[] }>;\n};\n\nexport default async function RootLayout({ children, params }: LayoutProps) {\n  const { path } = await params;\n  const locale = await resolveCmssyLocale(cmssy, path);\n\n  return (\n    <html lang={locale}>\n      <body>\n        <SiteProviders>{children}</SiteProviders>\n      </body>\n    </html>\n  );\n}\n"
  },
  {
    "path": "app/[[...path]]/page.tsx",
    "content": "import { draftMode } from \"next/headers\";\nimport { createCmssyPage, CmssyLayoutSlot } from \"@cmssy/next/server\";\nimport type { CmssyRegion } from \"@cmssy/next\";\nimport { cmssy, type layout } from \"@/cmssy.config\";\nimport { blocks } from \"@/cmssy/blocks\";\nimport { CmssyEditor } from \"@/cmssy/editor\";\nimport { EditableLayout } from \"@/cmssy/editable-layout\";\nimport { publishedPaths } from \"@/services/pages\";\n\ntype PageProps = {\n  params: Promise<{ path?: string[] }>;\n  searchParams: Promise<Record<string, string | string[] | undefined>>;\n};\n\nexport const revalidate = 3600;\nexport const dynamicParams = true;\n\nconst cache = { revalidate };\n\nexport function generateStaticParams() {\n  return publishedPaths();\n}\n\nconst CmssyPage = createCmssyPage(cmssy, blocks, {\n  editor: CmssyEditor,\n  cache,\n});\n\nexport default async function Page(props: PageProps) {\n  const { path } = await props.params;\n  const { isEnabled: preview } = await draftMode();\n  const slot = (region: CmssyRegion<typeof layout>) => (\n    <CmssyLayoutSlot\n      config={cmssy}\n      blocks={blocks}\n      region={region}\n      path={path ?? []}\n      editMode={false}\n      preview={preview}\n      editable={EditableLayout}\n      cache={cache}\n    />\n  );\n\n  return (\n    <>\n      {slot(\"header\")}\n      <main>\n        <CmssyPage {...props} />\n      </main>\n      {slot(\"footer\")}\n    </>\n  );\n}\n"
  },
  {
    "path": "app/api/cmssy/block-data/route.ts",
    "content": "import { createCmssyBlockDataRoute } from \"@cmssy/next/server\";\nimport { cmssy } from \"@/cmssy.config\";\nimport { blocks } from \"@/cmssy/blocks\";\n\nexport const POST = createCmssyBlockDataRoute(cmssy, blocks);\n"
  },
  {
    "path": "app/api/draft/route.ts",
    "content": "import { createDraftRoute } from \"@cmssy/next/server\";\nimport { cmssy } from \"@/cmssy.config\";\n\nexport const GET = createDraftRoute(cmssy);\n"
  },
  {
    "path": "app/api/revalidate/route.ts",
    "content": "import { createCmssyRevalidateRoute } from \"@cmssy/next/server\";\n\nexport const POST = createCmssyRevalidateRoute({\n  secret: process.env.CMSSY_WEBHOOK_SECRET,\n});\n"
  },
  {
    "path": "app/cmssy-edit/[[...path]]/layout.tsx",
    "content": "import type { ReactNode } from \"react\";\nimport { resolveCmssyLocale } from \"@cmssy/core\";\nimport { cmssy } from \"@/cmssy.config\";\nimport { SiteProviders } from \"@/cmssy/site-providers\";\n\ntype LayoutProps = {\n  children: ReactNode;\n  params: Promise<{ path?: string[] }>;\n};\n\nexport default async function EditRootLayout({\n  children,\n  params,\n}: LayoutProps) {\n  const { path } = await params;\n  const locale = await resolveCmssyLocale(cmssy, path);\n\n  return (\n    <html lang={locale}>\n      <body>\n        <SiteProviders>{children}</SiteProviders>\n      </body>\n    </html>\n  );\n}\n"
  },
  {
    "path": "app/cmssy-edit/[[...path]]/page.tsx",
    "content": "import {\n  createCmssyEditPage,\n  CmssyLayoutSlot,\n  isCmssyEditMode,\n} from \"@cmssy/next/server\";\nimport type { CmssyRegion } from \"@cmssy/next\";\nimport { cmssy, type layout } from \"@/cmssy.config\";\nimport { blocks } from \"@/cmssy/blocks\";\nimport { CmssyEditor } from \"@/cmssy/editor\";\nimport { EditableLayout } from \"@/cmssy/editable-layout\";\n\nexport const dynamic = \"force-dynamic\";\n\ntype PageProps = {\n  params: Promise<{ path?: string[] }>;\n  searchParams: Promise<Record<string, string | string[] | undefined>>;\n};\n\nconst CmssyEditPage = createCmssyEditPage(cmssy, blocks, {\n  editor: CmssyEditor,\n});\n\nexport default async function EditPage(props: PageProps) {\n  const { path } = await props.params;\n\n  const editMode = await isCmssyEditMode();\n\n  const slot = (region: CmssyRegion<typeof layout>) => (\n    <CmssyLayoutSlot\n      config={cmssy}\n      blocks={blocks}\n      region={region}\n      path={path ?? []}\n      editMode={editMode}\n      editable={EditableLayout}\n    />\n  );\n\n  return (\n    <>\n      {slot(\"header\")}\n      <main>\n        <CmssyEditPage {...props} />\n      </main>\n      {slot(\"footer\")}\n    </>\n  );\n}\n"
  },
  {
    "path": "blocks/hero/block.ts",
    "content": "import { defineBlock } from \"@cmssy/react\";\nimport Hero, { heroProps } from \"./Hero\";\n\nexport const heroBlock = defineBlock({\n  type: \"hero\",\n  label: \"Hero\",\n  component: Hero,\n  props: heroProps,\n});\n"
  },
  {
    "path": "blocks/hero/Hero.tsx",
    "content": "import { fields, type BlockProps } from \"@cmssy/react\";\n\nexport const heroProps = {\n  heading: fields.text({ label: \"Heading\", required: true }),\n  text: fields.textarea({ label: \"Text\" }),\n};\n\nexport default function Hero({ content }: BlockProps<typeof heroProps>) {\n  return (\n    <section>\n      <h1>{content.heading}</h1>\n      {content.text ? <p>{content.text}</p> : null}\n    </section>\n  );\n}\n"
  },
  {
    "path": "cmssy.config.ts",
    "content": "import { defineCmssyConfig, defineCmssyLayout } from \"@cmssy/next\";\n\nexport const layout = defineCmssyLayout({\n  regions: [\n    { id: \"header\", label: \"Header\" },\n    { id: \"footer\", label: \"Footer\" },\n  ],\n});\n\nexport const cmssy = defineCmssyConfig({\n  org: process.env.CMSSY_ORG_SLUG,\n  workspaceSlug: process.env.CMSSY_WORKSPACE_SLUG,\n  draftSecret: process.env.CMSSY_DRAFT_SECRET,\n  apiToken: process.env.CMSSY_API_TOKEN,\n  layout,\n});\n"
  },
  {
    "path": "cmssy/blocks.ts",
    "content": "import { heroBlock } from \"@/blocks/hero/block\";\n\nexport const blocks = [heroBlock];\n"
  },
  {
    "path": "cmssy/editable-layout.tsx",
    "content": "\"use client\";\n\nimport {\n  CmssyLazyLayout,\n  type CmssyLazyLayoutProps,\n} from \"@cmssy/react/client\";\n\nexport function EditableLayout(props: Omit<CmssyLazyLayoutProps, \"load\">) {\n  return <CmssyLazyLayout {...props} load={() => import(\"./blocks\")} />;\n}\n"
  },
  {
    "path": "cmssy/editor.tsx",
    "content": "\"use client\";\n\nimport { CmssyLazyEditor } from \"@cmssy/react/client\";\nimport type { CmssyEditorProps } from \"@cmssy/next\";\n\nexport function CmssyEditor(props: CmssyEditorProps) {\n  return <CmssyLazyEditor {...props} load={() => import(\"./blocks\")} />;\n}\n"
  },
  {
    "path": "cmssy/site-providers.tsx",
    "content": "\"use client\";\n\nimport type { ReactNode } from \"react\";\n\nexport function SiteProviders({ children }: { children: ReactNode }) {\n  return <>{children}</>;\n}\n"
  },
  {
    "path": "proxy.ts",
    "content": "import { createCmssyProxy } from \"@cmssy/next/middleware\";\nimport { cmssy } from \"@/cmssy.config\";\n\nexport const proxy = createCmssyProxy(cmssy);\n\nexport const config = {\n  matcher: [\n    \"/((?!_next/|api/|\\\\.well-known/|.*\\\\.(?:avif|bmp|css|csv|eot|gif|gz|ico|jpeg|jpg|js|json|map|mjs|mp3|mp4|ogg|otf|pdf|png|svg|ttf|txt|wasm|wav|webm|webmanifest|webp|woff|woff2|xml|zip)$).*)\",\n  ],\n};\n"
  },
  {
    "path": "services/pages.ts",
    "content": "import { createCmssyClient } from \"@cmssy/core\";\nimport { cmssy } from \"@/cmssy.config\";\n\ntype PageBatch = {\n  items: { id: string; slug: string; publishedAt: string | null }[];\n  hasMore: boolean;\n  nextCursor: string | null;\n};\n\nconst PUBLISHED_PAGES = `query PublishedPages($workspaceSlug: String!, $after: String) {\n  public {\n    page {\n      listPage(workspaceSlug: $workspaceSlug, limit: 100, after: $after) {\n        items { id slug publishedAt }\n        hasMore\n        nextCursor\n      }\n    }\n  }\n}`;\n\nconst client = createCmssyClient(cmssy);\n\nexport async function publishedPaths(): Promise<{ path: string[] }[]> {\n  const paths: { path: string[] }[] = [];\n  const routes = new Set<string>();\n  const ids = new Set<string>();\n  const cursors = new Set<string>();\n  let after: string | null = null;\n  for (;;) {\n    const data = await client.query<{ public: { page: { listPage: PageBatch } } }>(\n      PUBLISHED_PAGES,\n      { workspaceSlug: cmssy.workspaceSlug, after },\n      { public: true, retry: \"build\" },\n    );\n    const batch: PageBatch = data?.public?.page?.listPage;\n    if (!Array.isArray(batch?.items) || typeof batch.hasMore !== \"boolean\" ||\n        (after && !batch.items.length)) {\n      throw new Error(\"Missing published page batch\");\n    }\n    const next = batch.nextCursor;\n    if (batch.hasMore ? (!next || !batch.items.length || cursors.has(next)) : next !== null) {\n      throw new Error(\"Invalid page cursor\");\n    }\n    for (const page of batch.items) {\n      if (!page.publishedAt) continue;\n      const path = page.slug.split(\"/\").filter(Boolean);\n      const route = path.join(\"/\");\n      if (routes.has(route) || ids.has(page.id)) throw new Error(\"Duplicate published page\");\n      routes.add(route);\n      ids.add(page.id);\n      paths.push({ path });\n    }\n    if (!next) return paths;\n    cursors.add(next);\n    after = next;\n  }\n}\n"
  }
];

export const NEXT_CACHE_COMPONENTS_FILES: ReadonlyArray<{ path: string; content: string }> = [
  {
    "path": "app/[[...path]]/layout.tsx",
    "content": "import type { ReactNode } from \"react\";\nimport { connection } from \"next/server\";\nimport { resolveCmssyLocale } from \"@cmssy/core\";\nimport { cmssy } from \"@/cmssy.config\";\nimport { SiteProviders } from \"@/cmssy/site-providers\";\n\nexport const instant = false;\nexport const unstable_instant = false;\n\ntype LayoutProps = {\n  children: ReactNode;\n  params: Promise<{ path?: string[] }>;\n};\n\nexport default async function RootLayout({ children, params }: LayoutProps) {\n  await connection();\n  const { path } = await params;\n  const locale = await resolveCmssyLocale(cmssy, path);\n\n  return (\n    <html lang={locale}>\n      <body>\n        <SiteProviders>{children}</SiteProviders>\n      </body>\n    </html>\n  );\n}\n"
  },
  {
    "path": "app/[[...path]]/page.tsx",
    "content": "import { connection } from \"next/server\";\nimport { draftMode } from \"next/headers\";\nimport { createCmssyPage, CmssyLayoutSlot } from \"@cmssy/next/server\";\nimport type { CmssyRegion } from \"@cmssy/next\";\nimport { cmssy, type layout } from \"@/cmssy.config\";\nimport { blocks } from \"@/cmssy/blocks\";\nimport { CmssyEditor } from \"@/cmssy/editor\";\nimport { EditableLayout } from \"@/cmssy/editable-layout\";\n\nexport const instant = false;\nexport const unstable_instant = false;\n\ntype PageProps = {\n  params: Promise<{ path?: string[] }>;\n  searchParams: Promise<Record<string, string | string[] | undefined>>;\n};\n\nconst cache = { revalidate: 3600 };\n\nexport function generateStaticParams() {\n  return [{ path: [] }];\n}\n\nconst CmssyPage = createCmssyPage(cmssy, blocks, {\n  editor: CmssyEditor,\n  cache,\n});\n\nexport default async function Page(props: PageProps) {\n  await connection();\n  const { path } = await props.params;\n  const { isEnabled: preview } = await draftMode();\n  const slot = (region: CmssyRegion<typeof layout>) => (\n    <CmssyLayoutSlot\n      config={cmssy}\n      blocks={blocks}\n      region={region}\n      path={path ?? []}\n      editMode={false}\n      preview={preview}\n      editable={EditableLayout}\n      cache={cache}\n    />\n  );\n\n  return (\n    <>\n      {slot(\"header\")}\n      <main>\n        <CmssyPage {...props} />\n      </main>\n      {slot(\"footer\")}\n    </>\n  );\n}\n"
  },
  {
    "path": "app/cmssy-edit/[[...path]]/layout.tsx",
    "content": "import type { ReactNode } from \"react\";\nimport { connection } from \"next/server\";\nimport { resolveCmssyLocale } from \"@cmssy/core\";\nimport { cmssy } from \"@/cmssy.config\";\nimport { SiteProviders } from \"@/cmssy/site-providers\";\n\nexport const instant = false;\nexport const unstable_instant = false;\n\ntype LayoutProps = {\n  children: ReactNode;\n  params: Promise<{ path?: string[] }>;\n};\n\nexport default async function EditRootLayout({\n  children,\n  params,\n}: LayoutProps) {\n  await connection();\n  const { path } = await params;\n  const locale = await resolveCmssyLocale(cmssy, path);\n\n  return (\n    <html lang={locale}>\n      <body>\n        <SiteProviders>{children}</SiteProviders>\n      </body>\n    </html>\n  );\n}\n"
  },
  {
    "path": "app/cmssy-edit/[[...path]]/page.tsx",
    "content": "import { connection } from \"next/server\";\nimport {\n  createCmssyEditPage,\n  CmssyLayoutSlot,\n  isCmssyEditMode,\n} from \"@cmssy/next/server\";\nimport type { CmssyRegion } from \"@cmssy/next\";\nimport { cmssy, type layout } from \"@/cmssy.config\";\nimport { blocks } from \"@/cmssy/blocks\";\nimport { CmssyEditor } from \"@/cmssy/editor\";\nimport { EditableLayout } from \"@/cmssy/editable-layout\";\n\nexport const instant = false;\nexport const unstable_instant = false;\n\ntype PageProps = {\n  params: Promise<{ path?: string[] }>;\n  searchParams: Promise<Record<string, string | string[] | undefined>>;\n};\n\nexport function generateStaticParams() {\n  return [{ path: [] }];\n}\n\nconst CmssyEditPage = createCmssyEditPage(cmssy, blocks, {\n  editor: CmssyEditor,\n});\n\nexport default async function EditPage(props: PageProps) {\n  await connection();\n  const { path } = await props.params;\n\n  const editMode = await isCmssyEditMode();\n\n  const slot = (region: CmssyRegion<typeof layout>) => (\n    <CmssyLayoutSlot\n      config={cmssy}\n      blocks={blocks}\n      region={region}\n      path={path ?? []}\n      editMode={editMode}\n      editable={EditableLayout}\n    />\n  );\n\n  return (\n    <>\n      {slot(\"header\")}\n      <main>\n        <CmssyEditPage {...props} />\n      </main>\n      {slot(\"footer\")}\n    </>\n  );\n}\n"
  }
];
