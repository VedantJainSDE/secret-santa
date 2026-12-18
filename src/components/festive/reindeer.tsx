/** A reindeer that peeks over the edge of its parent every few seconds. */
export function PeekingReindeer({ className = "right-5", delay = "0s" }: { className?: string; delay?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute -top-10 h-10 w-14 overflow-hidden ${className}`}>
      <svg viewBox="0 0 64 64" className="size-14 animate-peek" style={{ animationDelay: delay }}>
        <path d="M18 22c-6-4-8-12-4-16M18 14c-4 0-7-2-8-5M46 22c6-4 8-12 4-16M46 14c4 0 7-2 8-5" stroke="#7C4A1E" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <ellipse cx="14" cy="30" rx="6" ry="3.5" fill="#8B5A2B" transform="rotate(-25 14 30)" />
        <ellipse cx="50" cy="30" rx="6" ry="3.5" fill="#8B5A2B" transform="rotate(25 50 30)" />
        <ellipse cx="32" cy="38" rx="15" ry="17" fill="#A0673A" />
        <ellipse cx="32" cy="47" rx="9" ry="7" fill="#C8956A" />
        <circle cx="26" cy="34" r="2.2" fill="#0F172A" />
        <circle cx="38" cy="34" r="2.2" fill="#0F172A" />
        <circle cx="26.7" cy="33.3" r="0.7" fill="#fff" />
        <circle cx="38.7" cy="33.3" r="0.7" fill="#fff" />
        <circle cx="32" cy="45" r="4" fill="#DC2626" />
        <circle cx="30.8" cy="43.8" r="1.2" fill="#fff" opacity="0.7" />
      </svg>
    </div>
  );
}
