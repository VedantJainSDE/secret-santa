/** Santa's sleigh crossing the sky in gold silhouette. */
export function Sleigh({ className = "top-16" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute left-0 animate-fly ${className}`}>
      <svg viewBox="0 -8 220 64" className="h-12 w-[200px] animate-float">
        <g fill="#FCD34D" opacity="0.9">
          {[90, 130, 170].map((x, i) => (
            <g key={x} transform={`translate(${x} ${20 - i * 5})`}>
              <ellipse cx="0" cy="8" rx="11" ry="5" />
              <path d="M8 4l6-6M10 3l5 1M-6 12l-4 8M6 12l3 8" stroke="#FCD34D" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          ))}
          <path d="M8 26h52c6 0 10-4 12-10l2-6H40c-4 0-6 3-8 6H14c-4 0-6 3-6 6z" />
          <path d="M4 34h64" stroke="#FCD34D" strokeWidth="2" strokeLinecap="round" />
          <circle cx="40" cy="6" r="6" />
          <path d="M56 22L84 18M100 14l26-4M140 8l26-4" stroke="#FCD34D" strokeWidth="0.8" opacity="0.7" />
        </g>
      </svg>
    </div>
  );
}
