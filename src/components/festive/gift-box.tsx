"use client";

import { motion, useAnimate } from "motion/react";
import { useState } from "react";
import { playSound } from "@/lib/sound/player";

const GOLD = ["#F59E0B", "#FCD34D", "#DC2626", "#FFFFFF"];

async function burstConfetti() {
  const confetti = (await import("canvas-confetti")).default;
  const base = { colors: GOLD, disableForReducedMotion: true, ticks: 220 };
  confetti({ ...base, particleCount: 90, spread: 75, startVelocity: 42, origin: { y: 0.45 } });
  setTimeout(() => confetti({ ...base, particleCount: 50, spread: 110, startVelocity: 30, origin: { y: 0.5 } }), 180);
}

/**
 * The "Tap to Unwrap" gift: wiggles while waiting, shakes on tap,
 * throws its lid and bursts confetti, then calls onOpened.
 */
export function GiftBox({ onOpened }: { onOpened: () => void }) {
  const [scope, animate] = useAnimate();
  const [opening, setOpening] = useState(false);

  async function unwrap() {
    if (opening) return;
    setOpening(true);
    playSound("shake");
    await animate(scope.current, { rotate: [0, -6, 6, -5, 5, -2, 0], scale: [1, 1.04, 1] }, { duration: 0.6 });
    await animate("[data-lid]", { y: -140, rotate: -28, opacity: 0 }, { duration: 0.45, ease: "easeOut" });
    playSound("unwrap");
    void burstConfetti();
    onOpened();
  }

  return (
    <button
      type="button"
      onClick={unwrap}
      aria-label="Tap to unwrap your match"
      className="group relative mx-auto flex flex-col items-center outline-none"
    >
      <motion.div ref={scope} className={opening ? "" : "animate-wiggle"}>
        <svg viewBox="0 0 200 210" className="h-48 w-44 drop-shadow-[0_18px_24px_rgba(127,29,29,0.35)]">
          <defs>
            <linearGradient id="box" x1="0" x2="1">
              <stop offset="0" stopColor="#EF4444" />
              <stop offset="1" stopColor="#B91C1C" />
            </linearGradient>
            <linearGradient id="rib" x1="0" x2="1">
              <stop offset="0" stopColor="#FCD34D" />
              <stop offset="1" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <ellipse cx="100" cy="200" rx="70" ry="6" fill="#0F172A" opacity="0.12" />
          <rect x="28" y="92" width="144" height="104" rx="10" fill="url(#box)" />
          <rect x="88" y="92" width="24" height="104" fill="url(#rib)" />
          <rect x="40" y="104" width="5" height="64" rx="2.5" fill="#fff" opacity="0.22" />
          <g data-lid>
            <rect x="20" y="66" width="160" height="32" rx="8" fill="url(#box)" />
            <rect x="88" y="66" width="24" height="32" fill="url(#rib)" />
            <path d="M100 64c-10-22-40-26-40-10s30 10 40 10zm0 0c10-22 40-26 40-10s-30 10-40 10z" fill="url(#rib)" stroke="#B45309" strokeWidth="1.2" />
            <ellipse cx="100" cy="64" rx="10" ry="8" fill="#F59E0B" stroke="#B45309" />
          </g>
        </svg>
      </motion.div>
      <span className="mt-3 inline-flex h-9 items-center rounded-full bg-red-600 px-4 text-sm font-semibold text-white shadow-md transition group-hover:bg-red-700">
        {opening ? "Unwrapping…" : "Tap to unwrap"}
      </span>
    </button>
  );
}
