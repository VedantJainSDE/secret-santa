import Link from "next/link";
import type { GroupSummary } from "@/lib/group-view";
import type { Page } from "@/lib/paging";
import { STAGE_LABEL } from "@/lib/stage";
import { Icon } from "@/components/ui/icon";
import { UrlPagedList } from "@/components/ui/url-paged-list";
import { SignOutButton } from "./sign-out-button";

/** The signed-in player's groups: 10 per page, searchable by name or code once there are a few. */
export function MyGroups({ groups, name }: { groups: Page<GroupSummary> & { unfilteredTotal: number }; name: string }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-8">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-red-700">Signed in as {name}</p>
          <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em]">
            My groups
            {groups.unfilteredTotal > 0 && <span className="ml-2 text-base font-medium text-slate-400 tabular-nums">{groups.unfilteredTotal}</span>}
          </h2>
        </div>
        <SignOutButton />
      </div>
      {groups.unfilteredTotal === 0 ? (
        <p className="card p-6 text-sm text-slate-500">No groups yet. Create one above or join with a code.</p>
      ) : (
        <UrlPagedList
          total={groups.total}
          page={groups.page}
          pageCount={groups.pageCount}
          unfilteredTotal={groups.unfilteredTotal}
          placeholder="Search your groups by name or code"
          label="Search my groups"
        >
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groups.items.map((group) => (
              <li key={group.code}>
                <Link href={`/group/${group.code}`} className="card flex items-center gap-3 p-4 transition hover:border-red-200">
                  <span className="flex size-10 flex-none items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <Icon name="gift" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{group.name}</span>
                    <span className="block text-sm text-slate-500">
                      <span className="font-mono text-xs">{group.code}</span> · {STAGE_LABEL[group.stage]} · {group.members} players
                      {group.isOrganizer && " · Organizer"}
                    </span>
                  </span>
                  <Icon name="right" className="text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </UrlPagedList>
      )}
    </section>
  );
}
