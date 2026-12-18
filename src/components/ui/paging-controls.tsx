"use client";

import { cn } from "@/lib/cn";
import { PAGE_SIZE } from "@/lib/paging";
import { Icon } from "./icon";
import { Spinner } from "./spinner";

/** Search field with a clear button, and a spinner while results load. */
export function SearchBox({
  value,
  onChange,
  placeholder,
  label,
  pending = false,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  pending?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
        {pending ? <Spinner className="size-4" /> : <Icon name="search" size={16} />}
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && value && onChange("")}
        placeholder={placeholder}
        aria-label={label}
        className="block h-10 w-full rounded-[10px] border border-slate-300 bg-white pl-9 pr-9 text-[15px] text-slate-900 transition focus:border-red-500 focus:outline-none focus:ring-4 focus:ring-red-500/10 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute inset-y-0 right-1.5 my-auto flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <Icon name="x" size={14} />
        </button>
      )}
    </div>
  );
}

/** "11–20 of 34" with previous / next buttons. Renders nothing for a single page. */
export function Pager({
  page,
  pageCount,
  total,
  onPage,
  pending = false,
  className,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPage: (page: number) => void;
  pending?: boolean;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const button =
    "inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <nav aria-label="Pages" className={cn("flex items-center justify-between gap-3", className)}>
      <p className="text-[13px] tabular-nums text-slate-500">
        {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className={button} disabled={page <= 1 || pending} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <Icon name="left" size={14} /> Prev
        </button>
        <span className="min-w-12 text-center text-[13px] font-medium tabular-nums text-slate-600" aria-current="page">
          {page} / {pageCount}
        </span>
        <button type="button" className={button} disabled={page >= pageCount || pending} onClick={() => onPage(page + 1)} aria-label="Next page">
          Next <Icon name="right" size={14} />
        </button>
      </div>
    </nav>
  );
}

/** Shown in place of a list when a search finds nothing. */
export function NoMatches({ query, className }: { query: string; className?: string }) {
  return <p className={cn("py-6 text-center text-sm text-slate-500", className)}>Nothing matches “{query.trim()}”.</p>;
}
