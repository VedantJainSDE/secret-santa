/** The wavy snow ridge that sits on top of primary buttons and hero cards. */
export function SnowCap({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 12"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-x-0 -top-1.5 h-3 w-full drop-shadow-[0_1px_0_rgba(15,23,42,0.08)] ${className}`}
    >
      <path
        fill="#fff"
        d="M0 8C0 3 4 0 9 0h282c5 0 9 3 9 8v1c-6 0-9 3-15 3s-7-3-13-3-9 3-15 3-6-2-12-2H50c-6 0-8 3-14 3s-8-3-13-3-9 2-13 2-10-1-10-2z"
      />
    </svg>
  );
}
