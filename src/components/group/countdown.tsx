"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useNow } from "@/hooks/use-now";
import { playSound } from "@/lib/sound/player";

function parts(s: number) {
  return [
    { value: String(Math.floor(s / 86400)), unit: "days" },
    { value: String(Math.floor((s % 86400) / 3600)).padStart(2, "0"), unit: "hrs" },
    { value: String(Math.floor((s % 3600) / 60)).padStart(2, "0"), unit: "min" },
    { value: String(s % 60).padStart(2, "0"), unit: "sec" },
  ];
}

/** Ticks through the last 10 seconds, then chimes and reloads at zero, but only when watched live (not on a late page load). */
function useFinalTicks(secondsLeft: number | null) {
  const router = useRouter();
  const previous = useRef<number | null>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = secondsLeft;
    if (secondsLeft === null || before === null || before === secondsLeft) return;
    if (secondsLeft === 0 && before > 0) {
      playSound("timeUp");
      router.refresh(); // loading the page past the deadline draws names
    } else if (secondsLeft > 0 && secondsLeft <= 10) playSound(secondsLeft <= 3 ? "tickFinal" : "tick");
  }, [secondsLeft, router]);
}

/** Live countdown to the wishlist deadline. Shows placeholders during server render. */
export function Countdown({ until }: { until: string }) {
  const now = useNow();
  const secondsLeft = now === null ? null : Math.max(0, Math.floor((new Date(until).getTime() - now) / 1000));
  useFinalTicks(secondsLeft);
  const items = secondsLeft === null ? parts(0).map((p) => ({ ...p, value: "--" })) : parts(secondsLeft);

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-red-200">Wishlists close in</p>
      <div className="mt-2 flex gap-2" role="timer" aria-live="off">
        {items.map(({ value, unit }) => (
          <div key={unit} className="flex flex-1 flex-col items-center gap-1">
            <span className="flex h-12 w-full items-center justify-center rounded-xl border border-white/20 bg-white/10 font-mono text-xl font-semibold tabular-nums">
              {value}
            </span>
            <span className="text-[11px] text-red-100">{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
