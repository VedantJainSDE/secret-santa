/**
 * Moon, rolling snow hills and pine silhouettes behind the welcome hero.
 * `fadeOut`: the hills melt into the page below, for pages that stay red all the way down.
 */
export function HeroScene({ fadeOut = false }: { fadeOut?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute right-[8%] top-10 size-40 rounded-full bg-white/10 blur-sm sm:size-56" />
      <div className="absolute right-[13%] top-[4.5rem] size-24 rounded-full bg-red-50/90 shadow-[0_0_60px_rgba(255,255,255,0.35)] sm:size-32" />
      <div className={`absolute inset-x-0 bottom-0 h-1/3 min-h-28 ${fadeOut ? "[mask-image:linear-gradient(to_bottom,black_35%,transparent)]" : ""}`}>
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 60C80 30 140 40 210 65S330 70 400 40V120H0z" fill="#7F1D1D" opacity="0.45" />
        </svg>
        <Pines className="absolute bottom-[30%] left-[4%]" />
        <Pines className="absolute bottom-[34%] right-[3%]" />
      </div>
    </div>
  );
}

function Pines({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 80 50" className={`h-12 w-20 ${className}`}>
      {[[14, 46, 1], [34, 46, 0.8], [56, 46, 1.1]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0-38L-9-12H9zM0-26L-11 0H11z" fill="#7F1D1D" />
          <path d="M0-38l-3 8h6z" fill="#fff" />
        </g>
      ))}
    </svg>
  );
}
