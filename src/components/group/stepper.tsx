import type { Stage } from "@/lib/group-view";
import { cn } from "@/lib/cn";

const steps = ["Lobby", "Wishes", "Reveal"] as const;
const activeIndex: Record<Stage, number> = { LOBBY: 0, FORMS: 1, MATCHED: 2, REVEALED: 2 };

/** The three-stage progress bar shown in the group header. */
export function Stepper({ stage, className }: { stage: Stage; className?: string }) {
  const active = activeIndex[stage];
  return (
    <ol className={cn("flex gap-1.5", className)} aria-label="Game progress">
      {steps.map((label, i) => (
        <li key={label} className="flex flex-1 flex-col gap-1.5" aria-current={i === active ? "step" : undefined}>
          <span className={cn("h-[3px] rounded-full", i === active ? "bg-white" : i < active ? "bg-white/60" : "bg-white/20")} />
          <span className={cn("text-[11px] leading-4 tracking-[0.02em]", i === active ? "font-semibold text-white" : "text-white/60")}>
            {i + 1} · {label}
          </span>
        </li>
      ))}
    </ol>
  );
}
