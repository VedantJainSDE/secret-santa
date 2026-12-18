"use client";

import { useAnyBusy, useBusy } from "@/hooks/use-busy";

/**
 * While any action or navigation is in flight: dims the page, blocks clicks, and shows a spinning
 * ring in the middle of the screen. It blocks clicks at once but fades in after a beat, so very
 * quick actions don't flash. Sits above dialogs (z-40) and below toasts (z-50).
 */
export function BusyOverlay() {
  const busy = useAnyBusy();
  if (!busy) return null;
  return (
    <div role="status" aria-live="polite" className="fixed inset-0 z-[45] flex cursor-wait items-center justify-center">
      <div className="absolute inset-0 animate-fade-in bg-slate-950/30 backdrop-blur-[2px]" />
      <div className="relative flex size-20 animate-fade-in items-center justify-center rounded-2xl bg-white shadow-2xl ring-1 ring-black/5">
        <svg viewBox="0 0 48 48" className="size-11 animate-spin" aria-hidden>
          <defs>
            <linearGradient id="busy-ring" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#DC2626" />
              <stop offset="1" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="19" fill="none" stroke="#FEE2E2" strokeWidth="5" />
          <circle cx="24" cy="24" r="19" fill="none" stroke="url(#busy-ring)" strokeWidth="5" strokeLinecap="round" strokeDasharray="80 200" />
        </svg>
        <span className="sr-only">Loading…</span>
      </div>
    </div>
  );
}

/** Put inside a Suspense fallback: shows the loader while the placeholder is on screen. */
export function LoaderWhileShown() {
  useBusy(true);
  return null;
}
