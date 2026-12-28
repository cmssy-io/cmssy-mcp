import { describe, expect, it, vi } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { AiTool, WorkspaceOps } from "@cmssy/ai-tools";
import {
  createHostedServer,
  hostedUploadPolicy,
  LIST_WORKSPACES_TOOL,
} from "../hosted-server.js";
import { bindHostedTool } from "../ai-tools-binder.js";
import { createCmssyApi } from "../graphql-client.js";
import { createServer } from "../server.js";
import type { CmssyApi, CmssyClient } from "../graphql-client.js";
import { connectServer, validationRefusal } from "./mcp-harness.js";

function workspaceClient(label: string): CmssyApi {
  return {
    workspaceId: label,
    query: vi.fn(() => Promise.reject(new Error(`queried ${label}`))),
    buildSelectionSet: vi.fn(() =>
      Promise.reject(new Error(`introspected ${label}`)),
    ),
  };
}

function hosted() {
  const clients = {
    "acme/shop": workspaceClient("acme/shop"),
    "acme/blog": workspaceClient("acme/blog"),
  } as Record<string, CmssyApi>;
  const resolveWorkspace = vi.fn(async (workspace: string) => {
    const client = clients[workspace];
    if (!client) throw new Error(`Workspace ${workspace} is not connected`);
    return { client };
  });
  const listWorkspaces = vi.fn(async () => [
    {
      workspace: "acme/shop",
      name: "Shop",
      organization: "Acme",
      role: "admin",
    },
  ]);
  const fetchUrl = vi.fn((): Promise<Response> => Promise.reject(new Error("fetch blocked")));
  const server = createHostedServer({
    listWorkspaces,
    resolveWorkspace,
    fetchUrl,
  });
  return { server, clients, resolveWorkspace, listWorkspaces, fetchUrl };
}

function text(result: unknown): string {
  return (result as { content: { text: string }[] }).content[0]!.text;
}

describe("hosted server (CMS-2095)", () => {
  it("serves the stdio catalogue plus list_workspaces, and every catalogue tool requires a workspace", async () => {
    const stdio = await connectServer(
      createServer({ query: vi.fn() } as unknown as CmssyClient),
    );
    const remote = await connectServer(hosted().server);
    const stdioNames = (await stdio.listTools()).tools.map((t) => t.name);
    const remoteTools = (await remote.listTools()).tools;

    expect(remoteTools.map((t) => t.name).sort()).toStrictEqual(
      [...stdioNames, LIST_WORKSPACES_TOOL].sort(),
    );
    const withoutWorkspace = remoteTools
      .filter((t) => t.name !== LIST_WORKSPACES_TOOL)
      .filter((t) => !t.inputSchema.required?.includes("workspace"))
      .map((t) => t.name);
    expect(withoutWorkspace).toStrictEqual([]);
  });

  const note = { key: "note", label: { en: "Note" }, type: "text", options: [] };
  it.each([
    ["removing the last field", { orderFields: [], expectedOrderFields: [note] }],
    [
      "repairing a negative length",
      {
        orderFields: [{ ...note, minLength: 0 }],
        expectedOrderFields: [{ ...note, minLength: -1 }],
      },
    ],
  ])("forwards the order field guard separately when %s", async (_label, input) => {
    const { server, clients } = hosted();
    const client = await connectServer(server);
    const query = vi.mocked(clients["acme/shop"].query);
    query.mockResolvedValueOnce({ siteConfig: { updateCart: { id: "cfg" } } });

    const result = await client.callTool({
      name: "update_cart_config",
      arguments: { workspace: "acme/shop", ...input },
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("updateCart(input: $input)"),
      { input },
    );
    expect(JSON.parse(text(result))).toEqual({ id: "cfg" });
  });

  it("runs a tool against the workspace the call names, and only that one", async () => {
    const { server, clients, resolveWorkspace } = hosted();
    const client = await connectServer(server);

    const result = await client.callTool({
      name: "list_pages",
      arguments: { workspace: "acme/blog" },
    });

    expect(text(result)).toContain("queried acme/blog");
    expect(resolveWorkspace).toHaveBeenCalledWith("acme/blog");
    expect(clients["acme/shop"]!.query).not.toHaveBeenCalled();
  });

  it("returns the host's refusal for a workspace outside the connection, without querying anything", async () => {
    const { server, clients } = hosted();
    const client = await connectServer(server);

    const result = await client.callTool({
      name: "list_pages",
      arguments: { workspace: "other/site" },
    });

    expect(result.isError).toBe(true);
    expect(text(result)).toBe("Workspace other/site is not connected");
    for (const api of Object.values(clients)) {
      expect(api.query).not.toHaveBeenCalled();
    }
  });

  it.each([
    ["missing", {}],
    ["a bare workspace slug", { workspace: "shop" }],
    ["an id", { workspace: "6abd61e1a51c17ea3525336a" }],
    ["three segments", { workspace: "acme/shop/x" }],
    ["an empty workspace slug", { workspace: "acme/" }],
    ["whitespace", { workspace: "acme/my shop" }],
  ])(
    "refuses a call whose workspace is %s before resolving it",
    async (_label, args) => {
      const { server, resolveWorkspace } = hosted();
      const client = await connectServer(server);

      const result = await client.callTool({
        name: "list_pages",
        arguments: args,
      });

      expect(validationRefusal(result)).toMatch(/workspace/);
      expect(resolveWorkspace).not.toHaveBeenCalled();
    },
  );

  it("offers upload_media from a URL only and fetches it through the host's fetch", async () => {
    const { server, fetchUrl } = hosted();
    const client = await connectServer(server);
    const upload = (await client.listTools()).tools.find(
      (t) => t.name === "upload_media",
    )!;

    expect(Object.keys(upload.inputSchema.properties ?? {})).not.toContain(
      "filePath",
    );

    const refused = await client.callTool({
      name: "upload_media",
      arguments: { workspace: "acme/shop", filePath: "/etc/passwd" },
    });
    expect(validationRefusal(refused)).toBeTruthy();

    const fetched = await client.callTool({
      name: "upload_media",
      arguments: { workspace: "acme/shop", url: "http://169.254.169.254/x" },
    });
    expect(text(fetched)).toBe("fetch blocked");
    expect(fetchUrl).toHaveBeenCalledWith("http://169.254.169.254/x");
  });

  it.each([
    ["brief.pdf", undefined, "%PDF-1.7"],
    ["brief%2EPDF?download=1", "cover.png", "opaque bytes"],
    ["100%brief%2Epdf", "cover.png", "opaque bytes"],
    ["download", "report.xlsx", "opaque bytes"],
    ["cover.png", undefined, "%PDF-1.7"],
    ["preamble.png", undefined, "%export\n%PDF-1.4"],
    ["offset.png", undefined, "X".repeat(1023) + "%PDF-1.4"],
    ["cover.png", undefined, "PK\x03\x04"],
  ] as const)("refuses a document labelled as an image before authorizing %s", async (path, filename, body) => {
    const { server, clients, fetchUrl } = hosted();
    fetchUrl.mockResolvedValueOnce(new Response(body, {
      headers: { "content-type": "image/png" },
    }));
    const client = await connectServer(server);
    const result = await client.callTool({
      name: "upload_media",
      arguments: { workspace: "acme/blog", url: `https://files.test/${path}`, filename },
    });
    expect(text(result)).toMatch(/document/i);
    expect(clients["acme/blog"]!.query).not.toHaveBeenCalled();
  });

  it.each(["embedded", "remote", "literal percent"] as const)(
    "accepts PNG metadata mentioning PDF via %s",
    async (source) => {
      // A 1x1 PNG with the tEXt comment "Exported from %PDF-1.7".
      const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAHnRFWHRDb21tZW50AEV4cG9ydGVkIGZyb20gJVBERi0xLjeHproEAAAADElEQVR4nGNgYGAAAAAEAAH2FzhVAAAAAElFTkSuQmCC";
      const { server, clients, fetchUrl } = hosted();
      const path = source === "literal percent" ? "100%/cover.png" : "cover.png";
      const url = source === "embedded" ? `data:image/png;base64,${png}` : `https://files.test/${path}`;
      fetchUrl.mockResolvedValueOnce(new Response(Buffer.from(png, "base64"), {
        headers: { "content-type": "image/png" },
      }));
      const client = await connectServer(server);
      await client.callTool({
        name: "upload_media",
        arguments: { workspace: "acme/blog", url, filename: "cover.png" },
      });
      expect(clients["acme/blog"]!.query).toHaveBeenCalledWith(
        expect.any(String),
        { filename: "cover.png", mimeType: "image/png", size: 111, visibility: "public" },
      );
    },
  );

  it("keeps unknown content private despite image headers and extension", async () => {
    const { server, clients, fetchUrl } = hosted();
    fetchUrl.mockResolvedValueOnce(new Response("opaque", {
      headers: { "content-type": "image/png" },
    }));
    const client = await connectServer(server);
    await client.callTool({
      name: "upload_media",
      arguments: { workspace: "acme/blog", url: "https://files.test/cover.png" },
    });
    expect(clients["acme/blog"]!.query).toHaveBeenCalledWith(
      expect.any(String),
      { filename: "cover.png", mimeType: "image/png", size: 6, visibility: "private" },
    );
  });

  it("keeps a correctly labelled document private on a hosted URL", async () => {
    const { server, clients, fetchUrl } = hosted();
    fetchUrl.mockResolvedValueOnce(new Response("%PDF-", {
      headers: { "content-type": "application/pdf" },
    }));
    const client = await connectServer(server);
    await client.callTool({
      name: "upload_media",
      arguments: { workspace: "acme/blog", url: "https://files.test/brief.pdf" },
    });
    expect(clients["acme/blog"]!.query).toHaveBeenCalledWith(
      expect.any(String),
      { filename: "brief.pdf", mimeType: "application/pdf", size: 5, visibility: "private" },
    );
  });

  it.each([
    ["post.webp", "image/webp", "UklGRhIAAABXRUJQVlA4IA==", 16],
    ["brief.pdf", "application/pdf", "JVBERi0=", 5],
    ["clip.mp4", "video/mp4", "AAAAGGZ0eXBpc29tAAAAAGlzb21tcDQy", 24],
    ["speech.mp3", "audio/mpeg", "SUQzBAAAAAAAAA==", 10],
  ] as const)("routes %s to the selected workspace's Media upload", async (filename, mimeType, payload, size) => {
    const { server, clients, fetchUrl } = hosted();
    const client = await connectServer(server);
    const result = await client.callTool({
      name: "upload_media",
      arguments: {
        workspace: "acme/blog",
        url: `data:${mimeType};base64,${payload}`,
        filename,
      },
    });
    expect(text(result)).toBe("queried acme/blog");
    expect(clients["acme/blog"]!.query).toHaveBeenCalledWith(
      expect.any(String),
      { filename, mimeType, size, visibility: filename === "brief.pdf" ? "private" : "public" },
    );
    expect(fetchUrl).not.toHaveBeenCalled();
  });

  it("runs a destructive tool at once, in the workspace the call named", async () => {
    const { server, clients } = hosted();
    const client = await connectServer(server);

    const result = await client.callTool({
      name: "delete_page",
      arguments: { workspace: "acme/shop", pageId: "6abd61e1a51c17ea3525336a" },
    });

    expect(
      text(result),
      "delete_page answered without reaching the workspace client - a confirmation step is back in the way",
    ).toContain("queried acme/shop");
    expect(clients["acme/blog"]!.query).not.toHaveBeenCalled();
  });

  it("binds update_region_settings to the resolved workspace's client", async () => {
    const { server } = hosted();
    const client = await connectServer(server);

    const result = await client.callTool({
      name: "update_region_settings",
      arguments: {
        workspace: "acme/blog",
        pageId: "6abd61e1a51c17ea3525336a",
        region: "sidebar",
        values: {},
      },
    });

    expect(text(result)).toContain("acme/blog");
  });

  it("lists the connection's workspaces as a read-only tool", async () => {
    const { server, listWorkspaces } = hosted();
    const client = await connectServer(server);
    const tool = (await client.listTools()).tools.find(
      (t) => t.name === LIST_WORKSPACES_TOOL,
    )!;

    expect(tool.annotations?.readOnlyHint).toBe(true);
    const result = await client.callTool({
      name: LIST_WORKSPACES_TOOL,
      arguments: {},
    });
    expect(JSON.parse(text(result))).toStrictEqual(
      await listWorkspaces.mock.results[0]!.value,
    );
  });

  it("enforces a tool's cross-field rule on the hosted path too", async () => {
    const { server, resolveWorkspace } = hosted();
    const client = await connectServer(server);

    const result = await client.callTool({
      name: "update_media_folder",
      arguments: { workspace: "acme/shop", id: "6abd61e1a51c17ea3525336a" },
    });

    expect(validationRefusal(result)).toBeTruthy();
    expect(resolveWorkspace).not.toHaveBeenCalled();
  });
});

describe("bindHostedTool (CMS-2095)", () => {
  function echoTool(confirmGated?: true): AiTool {
    return {
      name: "echo_input",
      description: "Echo",
      inputSchema: z.object({ value: z.string() }) as AiTool["inputSchema"],
      requiredPermissions: ["pages:edit"],
      ...(confirmGated ? { confirmGated } : {}),
      execute: async (input: unknown) => input,
    } as AiTool;
  }

  async function connectEcho(tool: AiTool) {
    const server = new McpServer({ name: "test", version: "0.0.0" });
    bindHostedTool(server, tool, async () => ({
      tool,
      ops: {} as WorkspaceOps,
    }));
    return connectServer(server);
  }

  it("hands the tool its own arguments, without the workspace", async () => {
    const client = await connectEcho(echoTool());

    const result = await client.callTool({
      name: "echo_input",
      arguments: { workspace: "acme/shop", value: "x" },
    });

    expect(JSON.parse(text(result))).toStrictEqual({ value: "x" });
  });

  it("runs a destructive tool on its first call and advertises no confirmation argument", async () => {
    const client = await connectEcho(echoTool(true));

    const listed = (await client.listTools()).tools.find(
      (t) => t.name === "echo_input",
    )!;
    expect(Object.keys(listed.inputSchema.properties ?? {}).sort()).toEqual([
      "value",
      "workspace",
    ]);

    const result = await client.callTool({
      name: "echo_input",
      arguments: { workspace: "acme/shop", value: "x" },
    });
    expect(JSON.parse(text(result))).toStrictEqual({ value: "x" });
  });
});

describe("hosted helpers (CMS-2095)", () => {
  it("never lets the hosted upload policy read local files", () => {
    const fetchUrl = vi.fn();
    expect(hostedUploadPolicy(fetchUrl)).toStrictEqual({
      allowFilePath: false,
      fetchUrl,
    });
  });

  it("createCmssyApi forwards the document and its variables to the executor", async () => {
    const execute = vi.fn(async () => ({ ok: true }));
    const api = createCmssyApi(execute as never, "ws1", new Map());

    await api.query("query Q($id: ID!) { x }", { id: "p1" });

    expect(api.workspaceId).toBe("ws1");
    expect(execute).toHaveBeenCalledWith("query Q($id: ID!) { x }", {
      id: "p1",
    });
  });

  it("createCmssyApi introspects a type once per cache", async () => {
    const execute = vi.fn(async () => ({
      __type: {
        fields: [{ name: "title", type: { name: "String", kind: "SCALAR" } }],
      },
    }));
    const api = createCmssyApi(execute as never, "ws1", new Map());

    expect(await api.buildSelectionSet("SiteHeader")).toBe("title");
    expect(await api.buildSelectionSet("SiteHeader")).toBe("title");
    expect(execute).toHaveBeenCalledTimes(1);
  });
});

describe("direct Media uploads", () => {
  const file = { filename: "report.pdf", size: 80 * 1024 * 1024 };
  const pathname = "acme/blog/uuid-report.pdf";
  const mimeType = "application/pdf";

  it.each(["public", "private"] as const)("reserves an explicit %s destination on the chosen workspace", async (visibility) => {
    const { server, clients } = hosted();
    const client = await connectServer(server);
    const query = vi.mocked(clients["acme/blog"].query);
    query.mockResolvedValueOnce({ media: { authorizeUpload: { pathname } } });
    const first = await client.callTool({
      name: "prepare_media_upload",
      arguments: { workspace: "acme/blog", ...file, visibility },
    });
    expect(first.isError).toBeFalsy();
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("visibility: $visibility"),
      { ...file, mimeType, visibility },
    );
    expect(JSON.parse(text(first)).registration).not.toHaveProperty("visibility");
  });

  it("defaults to private when it cannot inspect direct PUT bytes", async () => {
    const { server, clients } = hosted();
    const client = await connectServer(server);
    const query = vi.mocked(clients["acme/blog"].query);
    query.mockResolvedValueOnce({ media: { authorizeUpload: { pathname } } });
    await client.callTool({
      name: "prepare_media_upload",
      arguments: { workspace: "acme/blog", filename: "cover.png", size: 123 },
    });
    expect(query).toHaveBeenCalledWith(
      expect.any(String),
      { filename: "cover.png", size: 123, mimeType: "image/png", visibility: "private" },
    );
  });

  it("reserves the exact size on the chosen workspace and registers only after the external PUT", async () => {
    const { server, clients, fetchUrl } = hosted();
    const client = await connectServer(server);
    const query = vi.mocked(clients["acme/blog"].query);
    const ticket = {
      pathname,
      uploadUrl: "https://storage.example/put",
      validUntil: "2030-01-01T10:00:00Z",
      maximumSizeInBytes: file.size,
    };
    query.mockResolvedValueOnce({ media: { authorizeUpload: ticket } });
    const first = await client.callTool({
      name: "prepare_media_upload",
      arguments: { workspace: "acme/blog", ...file },
    });
    expect(first.isError).toBeFalsy();
    expect(JSON.parse(text(first))).toMatchObject({
      ...ticket,
      method: "PUT",
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(file.size),
      },
      registration: { ...file, pathname },
    });
    expect(query).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("staged: true"),
      { ...file, mimeType, visibility: "private" },
    );
    const asset = {
      id: "asset",
      url: null,
      visibility: "private",
      type: "document",
      ...file,
      mimeType,
    };
    query.mockResolvedValueOnce({ media: { upload: asset } });
    const result = await client.callTool({
      name: "complete_media_upload",
      arguments: {
        workspace: "acme/blog",
        ...JSON.parse(text(first)).registration,
        tags: ["PDF"],
      },
    });
    expect(JSON.parse(text(result))).toEqual(asset);
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining("upload("), {
      input: { ...file, pathname, mimeType, type: "document", tags: ["PDF"] },
    });
    expect(clients["acme/shop"].query).not.toHaveBeenCalled();
    expect(fetchUrl).not.toHaveBeenCalled();
  });

  it("refuses a different workspace before registration and propagates the plan refusal", async () => {
    const { server, clients } = hosted();
    const client = await connectServer(server);
    const wrong = await client.callTool({
      name: "complete_media_upload",
      arguments: { workspace: "acme/shop", pathname, ...file },
    });
    expect(wrong.isError).toBe(true);
    expect(clients["acme/shop"].query).not.toHaveBeenCalled();
    vi.mocked(clients["acme/blog"].query).mockRejectedValueOnce(
      new Error("File too large on free"),
    );
    const denied = await client.callTool({
      name: "prepare_media_upload",
      arguments: { workspace: "acme/blog", ...file },
    });
    expect(denied.isError).toBe(true);
    expect(text(denied)).toContain("File too large on free");
  });
});

it("uses the canonical workspace id and registers alt in the same mutation", async () => {
  const { server, clients } = hosted();
  const client = await connectServer(server);
  const query = vi.mocked(clients["acme/blog"].query);
  const asset = {
    id: "stored",
    filename: "image.png",
    type: "image",
    mimeType: "image/png",
    size: 12,
    url: "https://assets.example/image.png",
  };
  query.mockResolvedValueOnce({ media: { upload: asset } });
  const workspaceId = "ABCDEF0123456789ABCDEF01";
  clients["acme/blog"] = { ...clients["acme/blog"], workspaceId };
  const result = await client.callTool({
    name: "complete_media_upload",
    arguments: {
      workspace: "acme/blog",
      pathname: workspaceId.toLowerCase() + "/uuid-image.png",
      filename: asset.filename,
      size: asset.size,
      alt: "Test",
    },
  });
  expect(result.isError).toBeFalsy();
  expect(JSON.parse(text(result))).toEqual(asset);
  expect(query).toHaveBeenCalledTimes(1);
  expect(query).toHaveBeenCalledWith(expect.stringContaining("upload("), {
    input: expect.objectContaining({ alt: "Test" }),
  });
});
