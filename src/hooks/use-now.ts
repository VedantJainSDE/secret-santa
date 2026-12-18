"use client";

import { useSyncExternalStore } from "react";

// One shared 1-second ticker for every component that shows live time.
let now = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** Current time in ms, updated every second. Null during server render, so markup never mismatches. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, () => now || null, () => null);
}
