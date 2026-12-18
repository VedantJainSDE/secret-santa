"use client";

import { useEffect, useSyncExternalStore } from "react";

// App-wide count of things in flight (server actions, navigations), shown by <BusyOverlay />.
let busy = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Count this component as busy while `pending` is true. */
export function useBusy(pending: boolean) {
  useEffect(() => {
    if (!pending) return;
    busy++;
    notify();
    return () => {
      busy--;
      notify();
    };
  }, [pending]);
}

/** True while anything in the app is busy. */
export function useAnyBusy() {
  return useSyncExternalStore(subscribe, () => busy > 0, () => false);
}
