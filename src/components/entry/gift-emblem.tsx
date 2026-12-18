import { cn } from "@/lib/cn";

// Where the twinkling stars sit around the gift: [left %, top %, size px, delay s].
const SPARKLES: [number, number, number, number][] = [
  [8, 22, 14, 0], [88, 14, 18, 0.7], [96, 62, 12, 1.4], [2, 70, 16, 2], [72, -6, 10, 1.1], [24, -4, 11, 1.8],
];

/** The entry page's centrepiece: a floating gift with a warm glow and twinkling stars. */
export function GiftEmblem({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("relative size-44 sm:size-52", className)}>
      <div className="absolute inset-[-30%] animate-glow rounded-full bg-[radial-gradient(circle,rgba(252,211,77,0.55)_0%,rgba(245,158,11,0.18)_40%,transparent_70%)]" />
      {SPARKLES.map(([left, top, size, delay]) => (
        <svg
          key={`${left}-${top}`}
          viewBox="0 0 24 24"
          className="absolute animate-twinkle fill-amber-200"
          style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${delay}s` }}
        >
          <path d="M12 0c.8 6.4 4.8 10.6 12 12-7.2 1.4-11.2 5.6-12 12-.8-6.4-4.8-10.6-12-12C7.2 10.6 11.2 6.4 12 0z" />
        </svg>
      ))}
      <svg viewBox="0 0 200 210" className="relative size-full animate-float drop-shadow-[0_24px_30px_rgba(69,10,10,0.45)]">
        <defs>
          <linearGradient id="emblem-box" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#FDE7E7" />
          </linearGradient>
          <linearGradient id="emblem-ribbon" x1="0" x2="1">
            <stop offset="0" stopColor="#FCD34D" />
            <stop offset="1" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <rect x="30" y="94" width="140" height="102" rx="12" fill="url(#emblem-box)" />
        <rect x="30" y="94" width="140" height="14" fill="#B91C1C" opacity="0.08" />
        <rect x="88" y="94" width="24" height="102" fill="url(#emblem-ribbon)" />
        <rect x="22" y="68" width="156" height="32" rx="9" fill="url(#emblem-box)" />
        <rect x="88" y="68" width="24" height="32" fill="url(#emblem-ribbon)" />
        <path d="M100 66c-12-26-46-30-46-11s34 11 46 11zm0 0c12-26 46-30 46-11s-34 11-46 11z" fill="url(#emblem-ribbon)" stroke="#B45309" strokeWidth="1.4" />
        <ellipse cx="100" cy="66" rx="11" ry="9" fill="#F59E0B" stroke="#B45309" strokeWidth="1.4" />
        <rect x="42" y="110" width="5" height="62" rx="2.5" fill="#B91C1C" opacity="0.1" />
      </svg>
    </div>
  );
}
