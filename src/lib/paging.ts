// Shared paging rules for every list: 10 per page, search shown once a list is long enough to need it.

export const PAGE_SIZE = 10;
/** Show the search box once a list has more than this many items. */
export const SEARCH_AFTER = 5;

export type Page<T> = { items: T[]; total: number; page: number; pageCount: number };

export const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));

/** Read `?{prefix}q=` and `?{prefix}page=` from search params, tolerating junk. */
export function readPaging(params: Record<string, string | string[] | undefined>, prefix = "") {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
  const q = first(params[`${prefix}q`]).trim().slice(0, 60);
  const page = Math.max(1, Math.min(10_000, Number.parseInt(first(params[`${prefix}page`]), 10) || 1));
  return { q, page };
}

/** Read `?year=`: a four-digit year, "all", or (missing or junk) the given default year. */
export function readYear(params: Record<string, string | string[] | undefined>, fallback: number): number | "all" {
  const raw = Array.isArray(params.year) ? params.year[0] : params.year;
  if (raw === "all") return "all";
  const year = Number(raw);
  return Number.isInteger(year) && year >= 2000 && year <= 2200 ? year : fallback;
}

/** Case- and accent-insensitive "contains". */
export function matches(text: string, query: string) {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  return fold(text).includes(fold(query.trim()));
}

/** Filter and page a list that is already in memory. Out-of-range pages clamp to the last one. */
export function pageInMemory<T>(items: T[], query: string, page: number, text: (item: T) => string): Page<T> {
  const filtered = query.trim() ? items.filter((item) => matches(text(item), query)) : items;
  const count = pageCount(filtered.length);
  const current = Math.min(Math.max(1, page), count);
  return {
    items: filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE),
    total: filtered.length,
    page: current,
    pageCount: count,
  };
}
