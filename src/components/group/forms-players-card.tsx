"use client";

import { useState } from "react";
import { addMemberAction, removeMemberAction } from "@/app/actions/group";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { NoMatches, Pager, SearchBox } from "@/components/ui/paging-controls";
import { usePagedSearch } from "@/hooks/use-paged-search";
import { useServerAction } from "@/hooks/use-server-action";
import { RULES } from "@/lib/constants";
import type { GroupView, MemberView } from "@/lib/group-view";

/**
 * Organizer's player list while wishlists are open: who has finished, and adding or removing people.
 * Joining by code is closed at this stage, so latecomers are added here by name and email.
 */
export function FormsPlayersCard({ view }: { view: GroupView }) {
  const list = usePagedSearch(view.members, (m) => m.name);
  const [adding, setAdding] = useState(false);
  const [person, setPerson] = useState({ name: "", email: "" });
  const [removing, setRemoving] = useState<MemberView | null>(null);
  const add = useServerAction(addMemberAction, { sound: "join" });
  const remove = useServerAction(removeMemberAction);
  const canRemove = view.members.length > RULES.minPlayers;

  const submitAdd = async () => {
    if ((await add.run({ groupId: view.id, ...person })).ok) {
      setAdding(false);
      setPerson({ name: "", email: "" });
    }
  };
  const confirmRemove = async () => {
    if (removing && (await remove.run({ groupId: view.id, memberId: removing.id })).ok) setRemoving(null);
  };

  return (
    <Card className="p-0 sm:p-0">
      <div className="px-4 pt-4 sm:px-5 sm:pt-5">
        <CardHeader title="Players" aside={<span className="tabular-nums">{view.members.length}</span>} />
        {list.showSearch && <SearchBox className="mb-3" value={list.query} onChange={list.setQuery} placeholder="Search players" label="Search players in this group" />}
      </div>
      {list.total === 0 && <NoMatches query={list.query} className="border-t border-slate-100" />}
      <ul className="divide-y divide-slate-100 border-t border-slate-100">
        {list.items.map((member) => (
          <li key={member.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
            <Avatar initials={member.initials} tone={member.tone} size={32} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {member.name}
                {member.isMe && <span className="text-slate-400"> (you)</span>}
              </p>
              <Status member={member} />
            </div>
            {!member.isOrganizer && (
              <button
                type="button"
                aria-label={`Remove ${member.name}`}
                title={canRemove ? "Remove from group" : `A draw needs at least ${RULES.minPlayers} players`}
                disabled={!canRemove}
                onClick={() => setRemoving(member)}
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="x" size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {list.showPager && <Pager className="border-t border-slate-100 px-4 py-3 sm:px-5" page={list.page} pageCount={list.pageCount} total={list.total} onPage={list.setPage} />}
      <div className="border-t border-slate-100 p-4 sm:px-5">
        <Button variant="secondary" block icon={<Icon name="plus" />} onClick={() => setAdding(true)}>
          Add a player
        </Button>
      </div>

      <Modal
        open={adding}
        onClose={() => !add.pending && setAdding(false)}
        title="Add a player"
        description="Joining by code closed when wishlists opened. We'll email them a link straight to their wishlist."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submitAdd();
          }}
        >
          <Field label="Their name" htmlFor="add-name">
            <Input id="add-name" autoFocus value={person.name} maxLength={40} onChange={(e) => setPerson({ ...person, name: e.target.value })} placeholder="Sarah M." />
          </Field>
          <Field label="Their email" htmlFor="add-email">
            <Input id="add-email" type="email" inputMode="email" autoComplete="off" value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} placeholder="sarah@example.com" />
          </Field>
          <Button type="submit" block loading={add.pending} icon={<Icon name="send" size={16} />}>
            Add and email them
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => void confirmRemove()}
        loading={remove.pending}
        title={`Remove ${removing?.name ?? "this player"}?`}
        description="Their wishlist goes too, along with any blocks that involve them. They won't be in the draw."
        confirmLabel="Remove"
      />
    </Card>
  );
}

function Status({ member }: { member: MemberView }) {
  if (member.submitted) {
    return (
      <p className="flex items-center gap-1 text-[12px] font-medium text-emerald-700">
        <Icon name="check" size={12} strokeWidth={2.5} /> Wishlist locked in
      </p>
    );
  }
  if (!member.verified) return <p className="text-[12px] font-medium text-amber-700">Added by email, hasn&apos;t signed in yet</p>;
  return <p className="text-[12px] text-slate-500">Still writing</p>;
}
