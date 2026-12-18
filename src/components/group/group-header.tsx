import Link from "next/link";
import type { ReactNode } from "react";
import { Snowfall } from "@/components/festive/snowfall";
import { Icon } from "@/components/ui/icon";
import { Wordmark } from "@/components/wordmark";

/**
 * Red hero for the group page. Content below overlaps it by 3.5rem,
 * so the first card appears to sit in the snow.
 */
export function GroupHeader({ eyebrow, title, right, backHref = "/home" }: { eyebrow: string; title: string; right?: ReactNode; backHref?: string }) {
  return (
    <header className="hero-bg relative overflow-hidden pb-20 text-white">
      <Snowfall count={28} />
      <nav className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-[72px] sm:px-8">
        <div className="flex items-center gap-3">
          <Link href={backHref} aria-label="Back" className="flex size-9 items-center justify-center rounded-[9px] border border-white/20 bg-white/10 hover:bg-white/20">
            <Icon name="left" />
          </Link>
          <Wordmark />
        </div>
      </nav>
      <div className="relative mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 pt-3 sm:px-8 sm:pt-6">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-red-200">{eyebrow}</p>
          <h1 className="mt-1.5 text-[28px] font-semibold leading-tight tracking-[-0.02em] sm:text-4xl">{title}</h1>
        </div>
        {right && <div className="w-full sm:w-80">{right}</div>}
      </div>
    </header>
  );
}

/** Two-column body on desktop, one column on phones. */
export function GroupBody({ main, aside }: { main: ReactNode; aside?: ReactNode }) {
  return (
    <div className="relative mx-auto -mt-14 grid max-w-6xl gap-4 px-4 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
      <div className="flex min-w-0 flex-col gap-4">{main}</div>
      {aside && <aside className="flex min-w-0 flex-col gap-3">{aside}</aside>}
    </div>
  );
}
