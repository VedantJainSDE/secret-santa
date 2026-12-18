import type { MyGroupsPage } from "@/server/groups/queries";
import { UrlPagedList, type UrlFilter } from "@/components/ui/url-paged-list";
import { GroupCard } from "./group-card";
import { SignOutButton } from "./sign-out-button";

/**
 * The signed-in player's groups: this year's by default, with a year dropdown, 10 per page,
 * searchable by name or code once there are a few.
 */
export function MyGroups({ groups, name }: { groups: MyGroupsPage; name: string }) {
  const thisYear = new Date().getUTCFullYear();
  const yearFilter: UrlFilter = {
    param: "year",
    value: String(groups.year),
    defaultValue: String(thisYear),
    label: "Show groups from",
    options: [
      ...groups.years.map(({ year, count }) => ({ value: String(year), label: `${year} (${count})` })),
      ...(groups.years.length > 1 ? [{ value: "all", label: `All years (${groups.allTotal})` }] : []),
    ],
  };
  const yearName = groups.year === "all" ? "any year" : groups.year === thisYear ? "this year" : String(groups.year);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-8">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-amber-300">Signed in as {name}</p>
          <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em] text-white">My groups</h2>
        </div>
        <SignOutButton />
      </div>
      {groups.allTotal === 0 ? (
        <p className="card p-6 text-sm text-slate-500">No groups yet. Create one above or join with a code.</p>
      ) : (
        <UrlPagedList
          total={groups.total}
          page={groups.page}
          pageCount={groups.pageCount}
          unfilteredTotal={groups.unfilteredTotal}
          placeholder="Search your groups by name or code"
          label="Search my groups"
          filter={yearFilter}
        >
          {groups.items.length === 0 ? (
            <p className="card p-6 text-sm text-slate-500">
              No groups from {yearName}. Pick another year above, or create a new group.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {groups.items.map((group) => (
                <li key={group.code}>
                  <GroupCard group={group} />
                </li>
              ))}
            </ul>
          )}
        </UrlPagedList>
      )}
    </section>
  );
}
