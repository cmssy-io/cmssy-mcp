const MAX_PAGE_SKIP = 10_000;
const MAX_PAGE_LIMIT = 100;
const DEFAULT_PAGE_LIMIT = 50;

export function pageWindow<T>(
  rows: T[],
  skip: number | undefined,
  limit: number | undefined,
): { items: T[]; total: number; hasMore: boolean } {
  const from = Math.max(0, Math.floor(skip ?? 0));
  if (from > MAX_PAGE_SKIP) {
    throw new Error(`skip cannot exceed ${MAX_PAGE_SKIP}`);
  }
  const size = Math.min(
    MAX_PAGE_LIMIT,
    Math.max(1, Math.floor(limit ?? DEFAULT_PAGE_LIMIT)),
  );
  const items = rows.slice(from, from + size);
  return {
    items,
    total: rows.length,
    hasMore: from + items.length < rows.length,
  };
}
