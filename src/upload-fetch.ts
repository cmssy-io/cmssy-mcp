import { lookup as lookupCallback, type LookupAddress } from "node:dns";
import { isIP, isIPv4, isIPv6, type LookupFunction } from "node:net";
import { Agent, fetch as undiciFetch } from "undici";

export const MAX_UPLOAD_REDIRECTS = 5;

const BLOCKED_IPV4_PREFIXES = [
  "0.",
  "10.",
  "127.",
  "169.254.",
  "192.0.0.",
  "192.0.2.",
  "192.168.",
  "198.51.100.",
  "203.0.113.",
];

function isBlockedIPv4(ip: string): boolean {
  if (BLOCKED_IPV4_PREFIXES.some((prefix) => ip.startsWith(prefix))) {
    return true;
  }
  const [first = 0, second = 0] = ip.split(".").map(Number);
  if (first === 172 && second >= 16 && second <= 31) return true;
  if (first === 100 && second >= 64 && second <= 127) return true;
  if (first === 198 && (second === 18 || second === 19)) return true;
  return first >= 224;
}

function canonicalIPv6(address: string): string | null {
  try {
    return new URL(`http://[${address}]/`).hostname.slice(1, -1);
  } catch {
    return null;
  }
}

function mappedIPv4(canonical: string): string | null {
  const match = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(canonical);
  if (!match) return null;
  const high = parseInt(match[1] ?? "0", 16);
  const low = parseInt(match[2] ?? "0", 16);
  return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
}

const EMBEDDED_IPV4_PREFIXES = [/^::[0-9a-f]/, /^64:ff9b:/, /^2002:/];

function isBlockedIPv6(ip: string): boolean {
  const canonical = canonicalIPv6(ip);
  if (canonical === null || canonical === "::" || canonical === "::1") {
    return true;
  }
  if (/^f[cd]/.test(canonical) || /^fe[89a-f]/.test(canonical)) return true;
  const mapped = mappedIPv4(canonical);
  if (mapped !== null) return isBlockedIPv4(mapped);
  return EMBEDDED_IPV4_PREFIXES.some((prefix) => prefix.test(canonical));
}

export function isBlockedAddress(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, "");
  if (isIPv4(bare)) return isBlockedIPv4(bare);
  if (isIPv6(bare)) return isBlockedIPv6(bare);
  return true;
}

export class UploadUrlRefusedError extends Error {
  constructor(url: string, reason: string) {
    super(`Refusing to fetch "${url}": ${reason}`);
    this.name = "UploadUrlRefusedError";
  }
}

export function assertFetchableUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UploadUrlRefusedError(raw, "not a valid URL");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new UploadUrlRefusedError(raw, "only http and https are allowed");
  }
  const host = url.hostname.toLowerCase().replace(/\.+$/, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new UploadUrlRefusedError(raw, "a local host name");
  }
  const literal = host.replace(/^\[|\]$/g, "");
  if (isIP(literal) !== 0 && isBlockedAddress(literal)) {
    throw new UploadUrlRefusedError(
      raw,
      "a private, loopback or link-local address",
    );
  }
  return url;
}

export type AddressResolver = (
  hostname: string,
  callback: (err: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => void,
) => void;

const resolveAll: AddressResolver = (hostname, callback) =>
  lookupCallback(hostname, { all: true }, callback);

export function guardedLookup(resolve: AddressResolver = resolveAll): LookupFunction {
  return (hostname, options, callback) => {
    resolve(hostname, (err, addresses) => {
      if (err) {
        callback(err, "", 0);
        return;
      }
      const blocked = addresses.find((entry) => isBlockedAddress(entry.address));
      const first = addresses[0];
      if (blocked || !first) {
        callback(
          new UploadUrlRefusedError(
            hostname,
            `it resolves to a private, loopback or link-local address${blocked ? ` (${blocked.address})` : ""}`,
          ),
          "",
          0,
        );
        return;
      }
      if (options.all) {
        callback(null, addresses);
        return;
      }
      callback(null, first.address, first.family);
    });
  };
}

export const UPLOAD_FETCH_TIMEOUT_MS = 60_000;

export type FetchImpl = (
  url: string,
  init: RequestInit & { dispatcher?: Agent },
) => Promise<Response>;

export function createGuardedDispatcher(
  resolve: AddressResolver = resolveAll,
): Agent {
  return new Agent({ connect: { lookup: guardedLookup(resolve) } });
}

let sharedDispatcher: Agent | undefined;

function defaultDispatcher(): Agent {
  sharedDispatcher ??= createGuardedDispatcher();
  return sharedDispatcher;
}

function refusalBehind(err: unknown): unknown {
  let current = err;
  while (current instanceof Error) {
    if (current instanceof UploadUrlRefusedError) return current;
    current = current.cause;
  }
  return err;
}

export async function guardedFetch(
  url: string,
  fetchImpl: FetchImpl = undiciFetch as unknown as FetchImpl,
  dispatcher: Agent = defaultDispatcher(),
): Promise<Response> {
  let current = assertFetchableUrl(url).href;
  const signal = AbortSignal.timeout(UPLOAD_FETCH_TIMEOUT_MS);
  for (let hop = 0; hop <= MAX_UPLOAD_REDIRECTS; hop++) {
    let response: Response;
    try {
      response = await fetchImpl(current, {
        redirect: "manual",
        dispatcher,
        signal,
      });
    } catch (err) {
      throw refusalBehind(err);
    }
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) {
      return response;
    }
    await response.body?.cancel();
    current = assertFetchableUrl(new URL(location, current).href).href;
  }
  throw new UploadUrlRefusedError(url, `more than ${MAX_UPLOAD_REDIRECTS} redirects`);
}
