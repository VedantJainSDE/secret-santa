import type { CSSProperties } from "react";

// Deterministic pseudo-random so server and client render the same flakes.
const rand = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Gently falling snow. Decorative only; hidden from assistive tech. */
/** `fixed`: cover the viewport and stay put while the page scrolls, for full-page backgrounds. */
export function Snowfall({ count = 24, fixed = false, className = "" }: { count?: number; fixed?: boolean; className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none ${fixed ? "fixed" : "absolute"} inset-0 overflow-hidden ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const size = 2 + Math.round(rand(i, 1) * 3);
        const style = {
          left: `${rand(i, 2) * 100}%`,
          width: size,
          height: size,
          opacity: 0.35 + rand(i, 3) * 0.5,
          animationDelay: `${-rand(i, 4) * 14}s`,
          "--fall-duration": `${9 + rand(i, 5) * 8}s`,
          "--drift": `${(rand(i, 6) - 0.5) * 60}px`,
        } as CSSProperties;
        return <span key={i} style={style} className="absolute top-0 animate-fall rounded-full bg-white" />;
      })}
    </div>
  );
}
