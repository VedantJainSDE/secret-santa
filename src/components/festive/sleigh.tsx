import type { CSSProperties } from "react";

/**
 * Santa's sleigh crossing the sky: a team of galloping reindeer led by Rudolph, Santa waving
 * from a gold sleigh piled with presents, and a stardust trail behind. Every moving part is a
 * small CSS animation (see the `ss-*` classes in globals.css), so it costs no JavaScript.
 * Drawn facing right, in a 420 × 112 box whose x runs from -70 (end of the trail) to 350.
 */
export function Sleigh({ className = "top-16" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute left-0 animate-fly ${className}`}>
      <svg
        viewBox="-70 0 420 112"
        className="ss-swoop h-auto w-[270px] drop-shadow-[0_0_10px_rgba(253,230,138,0.35)] sm:w-[380px]"
      >
        <defs>
          <linearGradient id="ss-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FDE68A" />
            <stop offset="0.55" stopColor="#FBBF24" />
            <stop offset="1" stopColor="#D97706" />
          </linearGradient>
          <radialGradient id="ss-nose-glow">
            <stop offset="0" stopColor="#FECACA" stopOpacity="0.95" />
            <stop offset="0.45" stopColor="#F87171" stopOpacity="0.55" />
            <stop offset="1" stopColor="#EF4444" stopOpacity="0" />
          </radialGradient>
        </defs>

        <Trail />

        {/* Harness from the sleigh through each pair's collar, with jingle bells. */}
        <path
          d="M108 72 Q150 82 191 77 Q221 79 251 69 Q282 70 313 59"
          fill="none"
          stroke="#FCD34D"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <Bell x={134} y={76} delay="0s" />
        <Bell x={166} y={79} delay="-0.2s" />
        <Bell x={226} y={77} delay="-0.1s" />
        <Bell x={284} y={68} delay="-0.3s" />

        <Deer x={185} y={73} far delay="-0.38s" />
        <Deer x={178} y={80} delay="-0.3s" />
        <Deer x={245} y={65} far delay="-0.23s" />
        <Deer x={238} y={72} delay="-0.15s" />
        <Deer x={300} y={62} rudolph delay="0s" />

        <SleighWithSanta />

        {/* Reins from Santa's hand to the first pair. */}
        <path d="M89 52 Q140 60 191 77" fill="none" stroke="#FEF3C7" strokeWidth="0.8" opacity="0.85" />
      </svg>
    </div>
  );
}

/** Sparkles that fall away behind the sleigh, over a flowing dotted swoosh. */
function Trail() {
  const sparks: [x: number, y: number, size: number, delay: number][] = [
    [-6, 92, 1, 0],
    [-16, 100, 0.7, -0.2],
    [-22, 85, 0.9, -0.5],
    [-32, 96, 1.1, -0.8],
    [-40, 88, 0.6, -1.1],
    [-50, 99, 0.8, -0.35],
    [-58, 90, 1, -0.65],
    [-66, 95, 0.6, -1.3],
  ];
  return (
    <g>
      <path
        className="ss-dash"
        d="M-68 96 C-45 86 -22 102 6 94"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="1 6"
        opacity="0.55"
      />
      {sparks.map(([x, y, size, delay]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${size * 1.3})`}>
          <path
            className="ss-spark"
            style={{ animationDelay: `${delay}s` }}
            d="M0-4L1-1 4 0 1 1 0 4-1 1-4 0-1-1Z"
            fill={size > 0.85 ? "#FEF3C7" : "#FCD34D"}
          />
        </g>
      ))}
    </g>
  );
}

function Bell({ x, y, delay }: { x: number; y: number; delay: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="ss-bell" style={{ animationDelay: delay }}>
        <path d="M0 0V1.2" stroke="#FCD34D" strokeWidth="0.8" />
        <circle cx="0" cy="2.8" r="1.9" fill="#FCD34D" />
        <circle cx="-0.6" cy="2.2" r="0.5" fill="#FFFBEB" />
      </g>
    </g>
  );
}

/** One reindeer facing right, origin at the middle of its body. */
function Deer({ x, y, far = false, rudolph = false, delay }: { x: number; y: number; far?: boolean; rudolph?: boolean; delay: string }) {
  const coat = far ? "#6F4426" : "#9A6234";
  const shade = far ? "#4A2C17" : "#7C4A1E";
  const light = far ? "#A87A50" : "#D3A06F";
  const vars = { "--ss-delay": delay } as CSSProperties;

  const leg = (lx: number, hind: boolean, back: boolean) => (
    <g transform={`translate(${lx} 4)`}>
      <g className={hind ? "ss-leg ss-leg-hind" : "ss-leg"} style={back ? { animationDelay: `calc(${delay} - 0.12s)` } : undefined}>
        <path d="M0 0C1 5-1 9 0 13" fill="none" stroke={back ? shade : coat} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-1 13.4h2.6" stroke="#2B1A10" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </g>
  );

  return (
    <g transform={`translate(${x} ${y}) scale(${far ? 0.9 : 1})`} style={vars}>
      <g className="ss-bob">
        {leg(-12, true, true)}
        {leg(8, false, true)}

        <g transform="translate(-17 -4)">
          <ellipse className="ss-tail" cx="0" cy="0" rx="2.8" ry="1.7" fill={far ? "#A88B68" : "#E3C9A2"} />
        </g>
        <ellipse cx="0" cy="0" rx="17" ry="8.5" fill={coat} />
        <ellipse cx="0" cy="3.6" rx="12" ry="4" fill={light} opacity="0.8" />

        {leg(-8, true, false)}
        {leg(12, false, false)}

        <g className="ss-head">
          <path d="M7-6C12-10 15-15 17-20L24-17C21-10 17-3 13 2Z" fill={coat} />
          <path
            d="M19-24C17-30 13-32 9-33M15.5-29.5L13.5-34M12-32L9-30M21-24.5C22-31 25-33 29-34M24.5-31L23.5-35.5"
            fill="none"
            stroke={far ? "#CDB48F" : "#F3E3C3"}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <ellipse cx="17.5" cy="-22.5" rx="3.4" ry="1.5" fill={shade} transform="rotate(-25 17.5 -22.5)" />
          <ellipse cx="22" cy="-20" rx="6.5" ry="4.5" fill={coat} transform="rotate(15 22 -20)" />
          <ellipse cx="27.5" cy="-17.5" rx="3.6" ry="2.8" fill={light} />
          <circle cx="22.5" cy="-21.5" r="1" fill="#1C1917" />
          <circle cx="22.8" cy="-21.9" r="0.35" fill="#fff" />
          {rudolph ? (
            <>
              <circle className="ss-glow" cx="30.8" cy="-17.6" r="10" fill="url(#ss-nose-glow)" />
              <circle cx="30.8" cy="-17.6" r="2.4" fill="#EF4444" />
              <circle cx="30.1" cy="-18.4" r="0.7" fill="#FEE2E2" />
            </>
          ) : (
            <circle cx="30.6" cy="-17.6" r="1.7" fill="#2B1A10" />
          )}
          <path d="M9-6C12-3 15-3 17-6" fill="none" stroke="#B91C1C" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="13.5" cy="-2.4" r="1.6" fill="#FCD34D" />
        </g>
      </g>
    </g>
  );
}

/** The gold sleigh, the sack of presents and Santa, waving with one hand and holding the reins. */
function SleighWithSanta() {
  return (
    <g>
      {/* Sack with presents and a candy cane peeking out. */}
      <rect x="14" y="20" width="11" height="10" rx="1" fill="#16A34A" />
      <path d="M19.5 20v10M14 25h11" stroke="#FCD34D" strokeWidth="1.3" />
      <g transform="rotate(8 32 22)">
        <rect x="27" y="15" width="10" height="12" rx="1" fill="#2563EB" />
        <path d="M32 15v12M27 21h10" stroke="#fff" strokeWidth="1.3" />
      </g>
      <g transform="rotate(-24 10 30)">
        <path d="M10 32V17a3 3 0 0 0-6 0" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M10 32V17a3 3 0 0 0-6 0" fill="none" stroke="#DC2626" strokeWidth="2.2" strokeDasharray="2 2.4" />
      </g>
      <path d="M10 62C4 46 12 30 26 28C38 27 45 40 43 62Z" fill="#E9D8B4" stroke="#C4A57A" strokeWidth="1" />
      <path d="M16 40C20 44 22 52 20 60M33 34C36 40 37 50 35 60" fill="none" stroke="#C4A57A" strokeWidth="0.8" opacity="0.7" />

      {/* Santa */}
      <g transform="translate(48 44)">
        <g className="ss-wave">
          <path d="M0 0C-3-5-5-10-4-16" fill="none" stroke="#DC2626" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M-6.6-15.6h5.4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="-4" cy="-19.4" r="3.2" fill="#166534" />
        </g>
      </g>
      <path d="M44 64C44 48 50 38 61 38C72 38 78 48 78 64Z" fill="#DC2626" />
      <path d="M70 40C76 46 78 54 78 64H72Z" fill="#991B1B" opacity="0.55" />
      <path d="M61 40V64" stroke="#fff" strokeWidth="3.5" />
      <rect x="44" y="55" width="34" height="4.5" fill="#1F2937" />
      <rect x="57.5" y="54.5" width="7" height="5.5" rx="0.8" fill="none" stroke="#FCD34D" strokeWidth="1.3" />

      <path d="M57 23C58 15 64 12 70 15L72.5 23Z" fill="#DC2626" />
      <circle cx="64" cy="30" r="7.5" fill="#FDD8B5" />
      <path d="M56.5 30C56 40 61 45.5 65.5 45.5C70.5 45.5 73 39 72 30C69 34 60 34 56.5 30Z" fill="#fff" />
      <path d="M62 33.6C64 32.2 66.4 32.2 68.4 33.6C66.4 35.2 64 35.2 62 33.6Z" fill="#F1F5F9" />
      <circle cx="69.6" cy="31" r="1.8" fill="#FCA5A5" opacity="0.8" />
      <circle cx="71.2" cy="29.6" r="1.5" fill="#F9A8A8" />
      <circle cx="67.4" cy="27.8" r="1" fill="#1F2937" />
      <path d="M65.8 25.4q1.6-1 3.2 0" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M56 24.5C60 21.5 68 21.5 72.5 24.5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(60 16)">
        <g className="ss-hat">
          <path d="M0 0C-4-5-9-7-14-6" fill="none" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" />
          <circle cx="-15.6" cy="-6" r="3.4" fill="#fff" />
        </g>
      </g>

      <path d="M70 46C76 50 80 52 85 52" fill="none" stroke="#B91C1C" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M84.4 49.4v5.2" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="88" cy="52" r="3.2" fill="#166534" />

      {/* Sleigh body and runners */}
      <path
        d="M4 100H96C110 100 116 92 112 85C109 80 102 82 104 87"
        fill="none"
        stroke="#FCD34D"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M22 100V91M56 100V91M86 100V90" stroke="#F59E0B" strokeWidth="2.5" />
      <path
        d="M8 92C2 92 0 80 3 70L8 52C10 46 18 45 20 51L23 62H84C94 62 100 58 103 50C105 44 112 44 112 51C111 74 100 92 82 92Z"
        fill="url(#ss-gold)"
        stroke="#B45309"
        strokeWidth="0.8"
      />
      <path d="M10 80H97" stroke="#B91C1C" strokeWidth="3.5" />
      <path d="M10 84.5H95" stroke="#FEF3C7" strokeWidth="0.8" opacity="0.7" />
      <path d="M14 68C30 66 60 66 92 68" fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.4" />
      <path d="M11 57c4-5 9 0 5 4" fill="none" stroke="#FEF3C7" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="108.4" cy="49.6" r="2.3" fill="#FEF3C7" />
    </g>
  );
}
