"use client";

import { useState } from "react";
import { pageInMemory, PAGE_SIZE, SEARCH_AFTER } from "@/lib/paging";

/**
 * Search and pages for a list the page already holds (e.g. a group's players). Searching jumps back
 * to page 1. `showSearch` / `showPager` say whether the list is long enough to need them.
 */
export function usePagedSearch<T>(items: T[], text: (item: T) => string) {
  const [query, setQueryState] = useState("");
  const [page, setPage] = useState(1);
  const result = pageInMemory(items, query, page, text);

  return {
    ...result,
    query,
    setQuery: (value: string) => {
      setQueryState(value);
      setPage(1);
    },
    setPage,
    showSearch: items.length > SEARCH_AFTER,
    showPager: result.total > PAGE_SIZE,
  };
}
