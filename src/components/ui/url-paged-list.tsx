"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SEARCH_AFTER } from "@/lib/paging";
import { NoMatches, Pager, SearchBox } from "./paging-controls";

const TYPING_PAUSE_MS = 300;

/**
 * Search box and pager for a list the server pages (e.g. "My groups"). State lives in the URL as
 * `?{param}q=` and `?{param}page=`, so a refresh or a shared link keeps it, and several lists on one
 * page don't clash. The server-rendered rows come in as children and dim while new ones load.
 * Deliberately not the full-screen loader: it would flash on every search keystroke.
 */
export function UrlPagedList({
  param = "",
  total,
  page,
  pageCount,
  unfilteredTotal,
  placeholder,
  label,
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
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const qKey = `${param}q`;
  const pageKey = `${param}page`;
  const [query, setQuery] = useState(params.get(qKey) ?? "");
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

  const searching = query.trim().length > 0;
  return (
    <div className="space-y-3">
      {(unfilteredTotal > SEARCH_AFTER || searching) && (
        <SearchBox value={query} onChange={onSearch} placeholder={placeholder} label={label} pending={pending} />
      )}
      <div aria-busy={pending || undefined} className={cn("transition-opacity", pending && "pointer-events-none opacity-50")}>
        {total === 0 && searching ? <NoMatches query={query} className="card" /> : children}
      </div>
      <Pager page={page} pageCount={pageCount} total={total} pending={pending} onPage={(p) => update({ [pageKey]: p > 1 ? String(p) : null })} />
    </div>
  );
}
