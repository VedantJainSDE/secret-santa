"use client";

import { useState } from "react";
import { releaseFormsAction, removeMemberAction } from "@/app/actions/group";
import { PeekingReindeer } from "@/components/festive/reindeer";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { NoMatches, Pager, SearchBox } from "@/components/ui/paging-controls";
import { Spinner } from "@/components/ui/spinner";
import { useNow } from "@/hooks/use-now";
import { usePagedSearch } from "@/hooks/use-paged-search";
import { useServerAction } from "@/hooks/use-server-action";
import { CLOSE_AFTER_OPTIONS, DEFAULT_CLOSE_AFTER_HOURS, RULES } from "@/lib/constants";
import { cn } from "@/lib/cn";
import { formatMoney, timeAgo } from "@/lib/format";
import type { GroupView, MemberView } from "@/lib/group-view";
import { CopyInvite } from "./copy-invite";
import { GroupBody } from "./group-header";
import { OrganizerLabel } from "./organizer-label";

export function LobbyStage({ view }: { view: GroupView }) {
  return (
    <GroupBody
      main={<PlayersCard view={view} />}
      aside={
        <>
          <Card snowCap>
            <CopyInvite code={view.code} />
          </Card>
          <BudgetCard view={view} />
          {view.viewer.isOrganizer ? <ReleaseCard view={view} /> : <WaitingCard />}
        </>
      }
    />
  );
}

function PlayersCard({ view }: { view: GroupView }) {
  const remove = useServerAction(removeMemberAction);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const list = usePagedSearch(view.members, (m) => m.name);
  return (
    <Card snowCap className="p-0 sm:p-0">
      <PeekingReindeer className="right-8 hidden lg:block" delay="1s" />
      <div className="px-4 pt-4 sm:px-5 sm:pt-5">
        <CardHeader title="Players" aside={`${view.stats.verified} of ${view.members.length} verified`} />
        {list.showSearch && <SearchBox className="mb-4" value={list.query} onChange={list.setQuery} placeholder="Search players" label="Search players" />}
      </div>
      {list.total === 0 && <NoMatches query={list.query} className="border-t border-slate-100" />}
      <ul className="divide-y divide-slate-100 border-t border-slate-100">
        {list.items.map((member, i) => (
          <li key={member.id} className="flex items-center gap-3 px-4 py-3 animate-rise sm:px-5" style={{ animationDelay: `${i * 40}ms` }}>
            <Avatar initials={member.initials} tone={member.tone} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium">
                {member.name}
                {member.isMe && <span className="text-slate-400"> (you)</span>}
              </p>
              <p className="text-[13px] text-slate-500" suppressHydrationWarning>
                {member.verified ? `Joined ${timeAgo(member.joinedAt)}` : "Code sent, not verified yet"}
              </p>
            </div>
            <MemberStatus member={member} />
            {view.viewer.isOrganizer && !member.isOrganizer && (
              <button
                aria-label={`Remove ${member.name}`}
                disabled={remove.pending}
                onClick={() => {
                  setRemovingId(member.id);
                  void remove.run({ groupId: view.id, memberId: member.id });
                }}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-wait"
              >
                {remove.pending && removingId === member.id ? <Spinner /> : <Icon name="x" size={16} />}
              </button>
            )}
          </li>
        ))}
      </ul>
      {list.showPager && <Pager className="border-t border-slate-100 px-4 py-3 sm:px-5" page={list.page} pageCount={list.pageCount} total={list.total} onPage={list.setPage} />}
    </Card>
  );
}

function MemberStatus({ member }: { member: MemberView }) {
  if (member.isOrganizer) {
    return (
      <span className="flex items-center gap-1 text-[13px] font-medium text-amber-700">
        <Icon name="crown" size={14} /> Organizer
      </span>
    );
  }
  if (!member.verified) {
    return (
      <span className="flex items-center gap-1.5 text-[13px] font-medium text-amber-700">
        <span className="size-1.5 rounded-full bg-amber-500" /> Pending code
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-[13px] text-slate-600">
      <span className="flex size-4 items-center justify-center rounded-full bg-red-600 text-white"><Icon name="check" size={10} strokeWidth={3} /></span>
      Verified
    </span>
  );
}

function BudgetCard({ view }: { view: GroupView }) {
  return (
    <Card className="flex items-center gap-3">
      <span className="text-slate-500"><Icon name="tag" /></span>
      <span className="flex-1 text-[15px] text-slate-600">Budget per gift</span>
      <span className="text-[15px] font-semibold tabular-nums">{formatMoney(view.budget, view.currency)} max</span>
    </Card>
  );
}

function WaitingCard() {
  return (
    <Card>
      <p className="text-[15px] font-medium">Waiting for the organizer</p>
      <p className="mt-1 text-sm text-slate-500">You&apos;ll get an email when wishlists open. Invite more friends meanwhile.</p>
    </Card>
  );
}

function ReleaseCard({ view }: { view: GroupView }) {
  const [hours, setHours] = useState<number>(DEFAULT_CLOSE_AFTER_HOURS);
  const release = useServerAction(releaseFormsAction);
  const pending = view.members.filter((m) => !m.verified);
  const enough = view.stats.verified >= RULES.minPlayers;
  const now = useNow();
  const closesAt = now === null ? null : new Date(now + hours * 3600 * 1000);

  return (
    <Card className="space-y-4">
      <OrganizerLabel />
      {pending.length > 0 && (
        <Notice>
          <strong className="font-semibold">{pending.map((m) => m.name).join(", ")}</strong>{" "}
          {pending.length === 1 ? "hasn't" : "haven't"} verified. Release now and they&apos;ll sit this round out.
        </Notice>
      )}
      <p className={cn("flex items-center gap-2 text-sm", enough ? "text-slate-700" : "text-red-700")}>
        <Icon name={enough ? "check" : "alert"} size={16} />
        {view.stats.verified} verified · at least {RULES.minPlayers} needed to draw
      </p>
      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Wishlists close after</p>
        <div role="radiogroup" className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1">
          {CLOSE_AFTER_OPTIONS.map((option) => (
            <button
              key={option.hours}
              role="radio"
              aria-checked={hours === option.hours}
              onClick={() => setHours(option.hours)}
              className={cn(
                "h-9 rounded-lg text-sm font-medium transition",
                hours === option.hours ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {closesAt && `Closes ${closesAt.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} · `}
          new joins lock at release
        </p>
      </div>
      <Button
        block
        snowCap
        icon={<Icon name="send" />}
        disabled={!enough}
        loading={release.pending}
        onClick={() => release.run({ groupId: view.id, closeAfterHours: hours })}
      >
        Release gift forms
      </Button>
    </Card>
  );
}
