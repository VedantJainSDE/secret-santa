/** A reindeer that peeks over the edge of its parent every few seconds, blinking and flicking its ears. */
export function PeekingReindeer({ className = "right-5", delay = "0s" }: { className?: string; delay?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute -top-10 h-10 w-14 overflow-hidden ${className}`}>
      <svg viewBox="0 0 64 64" className="size-14 animate-peek" style={{ animationDelay: delay }}>
        <path d="M18 22c-6-4-8-12-4-16M18 14c-4 0-7-2-8-5M46 22c6-4 8-12 4-16M46 14c4 0 7-2 8-5" stroke="#7C4A1E" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <g transform="rotate(-25 14 30)">
          <g className="ss-ear" style={{ transformOrigin: "100% 50%" }}>
            <ellipse cx="14" cy="30" rx="6" ry="3.5" fill="#8B5A2B" />
            <ellipse cx="13" cy="30" rx="3.5" ry="1.6" fill="#E8B48A" />
          </g>
        </g>
        <g transform="rotate(25 50 30)">
          <g className="ss-ear" style={{ transformOrigin: "0% 50%", animationDelay: "-0.25s" }}>
            <ellipse cx="50" cy="30" rx="6" ry="3.5" fill="#8B5A2B" />
            <ellipse cx="51" cy="30" rx="3.5" ry="1.6" fill="#E8B48A" />
          </g>
        </g>
        <ellipse cx="32" cy="38" rx="15" ry="17" fill="#A0673A" />
        <ellipse cx="32" cy="47" rx="9" ry="7" fill="#C8956A" />
        <circle cx="22.5" cy="40" r="2.2" fill="#F9A8A8" opacity="0.5" />
        <circle cx="41.5" cy="40" r="2.2" fill="#F9A8A8" opacity="0.5" />
        <g className="ss-blink">
          <circle cx="26" cy="34" r="2.2" fill="#0F172A" />
          <circle cx="38" cy="34" r="2.2" fill="#0F172A" />
          <circle cx="26.7" cy="33.3" r="0.7" fill="#fff" />
          <circle cx="38.7" cy="33.3" r="0.7" fill="#fff" />
        </g>
        <path d="M28.5 50.5q3.5 2.4 7 0" fill="none" stroke="#7C4A1E" strokeWidth="1.1" strokeLinecap="round" />
        <circle className="ss-glow" cx="32" cy="45" r="6.5" fill="#F87171" opacity="0.5" />
        <circle cx="32" cy="45" r="4" fill="#DC2626" />
        <circle cx="30.8" cy="43.8" r="1.2" fill="#fff" opacity="0.7" />
      </svg>
    </div>
  );
}
