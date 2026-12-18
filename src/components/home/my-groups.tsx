import Link from "next/link";
import type { GroupSummary } from "@/lib/group-view";
import { STAGE_LABEL } from "@/lib/stage";
import { Icon } from "@/components/ui/icon";
import { SignOutButton } from "./sign-out-button";

export function MyGroups({ groups, name }: { groups: GroupSummary[]; name: string }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-8">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-red-700">Signed in as {name}</p>
          <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em]">My groups</h2>
        </div>
        <SignOutButton />
      </div>
      {groups.length === 0 ? (
        <p className="card p-6 text-sm text-slate-500">No groups yet. Create one above or join with a code.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <li key={group.code}>
              <Link href={`/group/${group.code}`} className="card flex items-center gap-3 p-4 transition hover:border-red-200">
                <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Icon name="gift" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{group.name}</span>
                  <span className="block text-sm text-slate-500">
                    {STAGE_LABEL[group.stage]} · {group.members} players{group.isOrganizer && " · Organizer"}
                  </span>
                </span>
                <Icon name="right" className="text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
