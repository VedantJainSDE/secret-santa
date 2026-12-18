"use client";

import { startNewRoundAction } from "@/app/actions/group";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { NoMatches, Pager, SearchBox } from "@/components/ui/paging-controls";
import { usePagedSearch } from "@/hooks/use-paged-search";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/cn";
import type { ChainLink, GroupView } from "@/lib/group-view";
import { GroupBody } from "./group-header";

export function PartyStage({ view }: { view: GroupView }) {
  const chain = view.chain ?? [];
  const total = view.members.length;
  const list = usePagedSearch(chain, (link) => `${link.giver.name} ${link.receiver.name}`);

  return (
    <GroupBody
      main={
        <Card snowCap>
          <CardHeader
            title="Gift chain"
            aside={
              <span className="flex items-center gap-1.5 text-amber-700">
                <Icon name="repeat" size={14} /> {isSingleLoop(chain) ? "One loop, no one left out" : "Everyone gives, everyone gets"}
              </span>
            }
          />
          <div className="grid items-center gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
            <Ring chain={chain} />
            <div className="min-w-0 space-y-3">
              {list.showSearch && <SearchBox value={list.query} onChange={list.setQuery} placeholder="Find a Santa or giftee" label="Search who had who" />}
              {list.total === 0 && <NoMatches query={list.query} />}
              <ol className="flex flex-col gap-2">
                {list.items.map((link, i) => (
                  <ChainRow key={`${link.giver.name}-${link.receiver.name}-${i}`} link={link} index={i} />
                ))}
              </ol>
              {list.showPager && <Pager page={list.page} pageCount={list.pageCount} total={list.total} onPage={list.setPage} />}
            </div>
          </div>
        </Card>
      }
      aside={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat value={`${view.stats.giftsReady} of ${total}`} label="gifts marked ready" />
            <Stat value={String(view.stats.answered)} label="questions answered" />
          </div>
          <ThanksCard view={view} />
        </>
      }
    />
  );
}

function isSingleLoop(chain: ChainLink[]) {
  return chain.length > 0 && chain.at(-1)!.receiver.name === chain[0].giver.name;
}

function ChainRow({ link, index }: { link: ChainLink; index: number }) {
  return (
    <li
      className={cn(
        "flex h-[52px] animate-rise items-center gap-2 rounded-xl border px-3",
        link.giver.isMe ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white",
      )}
      style={{ animationDelay: `${100 + index * 80}ms` }}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <Avatar initials={link.giver.initials} tone={link.giver.tone} size={30} />
        <span className="truncate text-sm font-medium">{link.giver.isMe ? "You" : link.giver.name}</span>
      </span>
      <span className="flex items-center gap-0.5 text-red-500" aria-label="gives to">
        <span className="h-px w-6 border-t-[1.5px] border-dashed border-red-200" />
        <Icon name="right" size={14} />
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-end gap-2">
        <span className="truncate text-sm font-medium">{link.receiver.name}</span>
        <Avatar initials={link.receiver.initials} tone={link.receiver.tone} size={30} />
      </span>
    </li>
  );
}

/** Everyone around a circle, with a gift travelling the loop. */
function Ring({ chain }: { chain: ChainLink[] }) {
  const people = chain.map((l) => l.giver);
  const r = 112;
  return (
    <div className="relative mx-auto hidden size-[300px] md:block" aria-hidden>
      <svg className="absolute inset-0" viewBox="0 0 300 300">
        <circle cx="150" cy="150" r={r} fill="none" stroke="#FECACA" strokeWidth="1.5" strokeDasharray="6 6" />
      </svg>
      <div className="absolute inset-0 animate-spin-slow">
        <span className="absolute left-[198px] top-[45px] text-amber-500"><Icon name="gift" size={18} /></span>
      </div>
      <div className="absolute inset-[90px] flex flex-col items-center justify-center text-center">
        <span className="text-4xl font-semibold tracking-[-0.03em] text-red-600 tabular-nums">{people.length}</span>
        <span className="text-xs text-slate-500">Santas, one party</span>
      </div>
      {people.map((person, i) => {
        const angle = -Math.PI / 2 + (i / people.length) * Math.PI * 2;
        return (
          <span
            key={i}
            className="absolute animate-rise rounded-full ring-[3px] ring-white"
            style={{ left: 150 + Math.cos(angle) * r - 20, top: 150 + Math.sin(angle) * r - 20, animationDelay: `${200 + i * 80}ms` }}
          >
            <Avatar initials={person.initials} tone={person.tone} size={40} />
          </span>
        );
      })}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Card className="px-4 py-3.5">
      <p className="text-2xl font-semibold tracking-[-0.02em] text-red-600 tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500">{label}</p>
    </Card>
  );
}

function ThanksCard({ view }: { view: GroupView }) {
  const newRound = useServerAction(startNewRoundAction, { navigateTo: ({ code }) => `/group/${code}` });
  return (
    <Card>
      <h3 className="text-[15px] font-semibold">Thanks for playing{view.viewer.name ? `, ${view.viewer.name.split(" ")[0]}` : ""}</h3>
      <p className="mt-1 text-[13px] text-slate-500">
        {view.viewer.isOrganizer ? "Keep the crew for next year's round." : "Ask the organizer to start the next round."}
      </p>
      {view.viewer.isOrganizer && (
        <Button
          block
          snowCap
          className="mt-4"
          icon={<Icon name="repeat" />}
          loading={newRound.pending}
          onClick={() => newRound.run({ groupId: view.id })}
        >
          Start a new round
        </Button>
      )}
    </Card>
  );
}
