import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SnowCap } from "@/components/festive/snow-cap";

export function Card({ snowCap, className, children, ...props }: HTMLAttributes<HTMLDivElement> & { snowCap?: boolean }) {
  return (
    <div {...props} className={cn("card p-4 sm:p-5", className)}>
      {snowCap && <SnowCap />}
      {children}
    </div>
  );
}

export function CardHeader({ title, aside }: { title: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex min-h-6 items-center justify-between gap-3">
      <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
      {aside && <div className="text-sm text-slate-500">{aside}</div>}
    </div>
  );
}

/** Small uppercase label ("ORGANIZER", "INVITE CODE"). */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("text-[11px] font-semibold uppercase leading-4 tracking-[0.08em]", className)}>{children}</span>;
}
