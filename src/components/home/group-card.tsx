
import Link from "next/link";
import type { GroupSummary, Stage } from "@/lib/group-view";
import { cn } from "@/lib/cn";
import { DeleteGroupButton } from "@/components/group/delete-group-button";
import { Icon, type IconName } from "@/components/ui/icon";

type StageStyle = {
  label: string;
  hint: string;
  icon: IconName;
  /** 1-based step on the Lobby → Wishes → Reveal track; 4 means finished. */
  step: number;
  tile: string;
  badge: string;
  bar: string;
};

const STYLE: Record<Stage, StageStyle> = {
  LOBBY: {
    label: "Lobby",
    hint: "Waiting for players to join",
    icon: "users",
    step: 1,
    tile: "bg-sky-50 text-sky-600",
    badge: "bg-sky-50 text-sky-700 ring-sky-600/15",
    bar: "bg-sky-500",
  },
  FORMS: {
    label: "Wishlists open",
    hint: "Fill in your wishes before the draw",
    icon: "pen",
    step: 2,
    tile: "bg-amber-50 text-amber-600",
    badge: "bg-amber-50 text-amber-800 ring-amber-600/20",
    bar: "bg-amber-500",
  },
  MATCHED: {
    label: "Names drawn",
    hint: "See who you're buying for",
    icon: "gift",
    step: 3,
    tile: "bg-red-50 text-red-600",
    badge: "bg-red-50 text-red-700 ring-red-600/15",
    bar: "bg-red-500",
  },
  REVEALED: {
    label: "Santas revealed",
    hint: "All done: see who had who",
    icon: "check",
    step: 4,
    tile: "bg-emerald-50 text-emerald-600",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
    bar: "bg-emerald-500",
  },
};

const STEPS = ["Lobby", "Wishes", "Reveal"] as const;

/**
 * One group on the home page: name, a clear stage badge, and where it is on the three-step track.
 * Organizers also get a delete button, which sits beside the link rather than inside it.
 */
export function GroupCard({ group }: { group: GroupSummary }) {
  const style = STYLE[group.stage];
  const done = style.step > STEPS.length;

  return (
    <div className="relative h-full">
    <Link
      href={`/group/${group.code}`}
      className="card group flex h-full flex-col gap-3.5 p-4 transition hover:-translate-y-0.5 hover:border-red-200 hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        <span className={cn("flex size-11 flex-none items-center justify-center rounded-xl", style.tile)}>
          <Icon name={style.icon} />
        </span>
        <div className={cn("min-w-0 flex-1", group.isOrganizer && "pr-8")}>
          <p className="truncate font-semibold leading-6">{group.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-500">
            <span className="font-mono text-xs tracking-wide">{group.code}</span>
            <span aria-hidden className="text-slate-300">•</span>
            <span>
              {group.members} {group.members === 1 ? "player" : "players"}
            </span>
            {group.isOrganizer && (
              <span className="inline-flex items-center gap-1 rounded-full bg-yellow-50 px-1.5 py-px text-[11px] font-semibold text-yellow-800 ring-1 ring-inset ring-yellow-600/20">
                <Icon name="crown" size={11} />
                Organizer
              </span>
            )}
          </p>
        </div>
        <Icon name="right" className="mt-2.5 flex-none text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-red-500" />
      </div>

      <div className="mt-auto">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", style.badge)}>
            <span className={cn("size-1.5 rounded-full", style.bar)} />
            {style.label}
          </span>
          <span className="text-[11px] font-medium tabular-nums text-slate-400">
            {done ? "Finished" : `Step ${style.step} of ${STEPS.length}`}
          </span>
        </div>
        <ol className="mt-2.5 grid grid-cols-3 gap-1.5" aria-label={`Progress: ${style.label}`}>
          {STEPS.map((label, i) => {
            const reached = i + 1 <= style.step;
            const current = i + 1 === style.step;
            return (
              <li key={label} className="flex flex-col gap-1" aria-current={current ? "step" : undefined}>
                <span className={cn("h-1 rounded-full", reached ? style.bar : "bg-slate-100")} />
                <span className={cn("text-[11px] leading-4", current ? "font-semibold text-slate-800" : reached ? "text-slate-500" : "text-slate-400")}>
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[13px] text-slate-500">{style.hint}</p>
      </div>
    </Link>
    {group.isOrganizer && (
      <DeleteGroupButton look="icon" groupId={group.id} name={group.name} members={group.members} className="absolute right-10 top-3.5" />
    )}
    </div>
  );
}
