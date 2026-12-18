"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SEARCH_AFTER } from "@/lib/paging";
import { Icon } from "./icon";
import { NoMatches, Pager, SearchBox } from "./paging-controls";

const TYPING_PAUSE_MS = 300;

/** A dropdown filter kept in the URL as `?{param}=value`; the default value keeps the URL clean. */
export type UrlFilter = {
  param: string;
  value: string;
  defaultValue: string;
  label: string;
  options: { value: string; label: string }[];
};

/**
 * Search box and pager for a list the server pages (e.g. "My groups"). State lives in the URL as
 * `?{param}q=` and `?{param}page=`, so a refresh or a shared link keeps it, and several lists on one
 * page don't clash. The server-rendered rows come in as children and dim while new ones load.
 * Deliberately not the full-screen loader: it would flash on every search keystroke.
 * An optional `filter` adds a dropdown beside the search box (e.g. the year of "My groups").
 */
export function UrlPagedList({
  param = "",
  total,
  page,
  pageCount,
  unfilteredTotal,
  placeholder,
  label,
  filter,
  children,
}: {
  param?: string;
  total: number;
  page: number;
  pageCount: number;
  /** How many items exist with no search, to decide whether a search box is worth showing. */
  unfilteredTotal: number;
  placeholder: string;
  label: string;
  filter?: UrlFilter;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const qKey = `${param}q`;
  const pageKey = `${param}page`;
  const [query, setQuery] = useState(params.get(qKey) ?? "");
  const [filterValue, setFilterValue] = useState(filter?.value ?? "");
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const search = next.toString();
    startTransition(() => router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false }));
  }

  function onSearch(value: string) {
    setQuery(value);
    clearTimeout(typing.current);
    typing.current = setTimeout(() => update({ [qKey]: value.trim() || null, [pageKey]: null }), TYPING_PAUSE_MS);
  }

  function onFilter(value: string) {
    if (!filter) return;
    setFilterValue(value);
    update({ [filter.param]: value === filter.defaultValue ? null : value, [pageKey]: null });
  }

  const searching = query.trim().length > 0;
  const showSearch = unfilteredTotal > SEARCH_AFTER || searching;
  return (
    <div className="space-y-3">
      {(showSearch || filter) && (
        <div className="flex gap-2">
          {showSearch && <SearchBox className="min-w-0 flex-1" value={query} onChange={onSearch} placeholder={placeholder} label={label} pending={pending} />}
          {filter && (
            <label className="relative flex-none">
              <span className="sr-only">{filter.label}</span>
              <select
                value={filterValue}
                onChange={(e) => onFilter(e.target.value)}
                className="h-10 cursor-pointer appearance-none rounded-[10px] border border-slate-300 bg-white pl-3 pr-9 text-[15px] font-medium text-slate-900 transition focus:border-red-500 focus:outline-none focus:ring-4 focus:ring-red-500/10"
              >
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Icon name="right" size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-slate-400" />
            </label>
          )}
        </div>
      )}
      <div aria-busy={pending || undefined} className={cn("transition-opacity", pending && "pointer-events-none opacity-50")}>
        {total === 0 && searching ? <NoMatches query={query} className="card" /> : children}
      </div>
      <Pager page={page} pageCount={pageCount} total={total} pending={pending} onPage={(p) => update({ [pageKey]: p > 1 ? String(p) : null })} />
    </div>
  );
}
