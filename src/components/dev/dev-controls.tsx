"use client";

import { useState } from "react";
import { createDummiesAction, deleteDummiesAction, fillDummyWishesAction, signInAsAction } from "@/app/actions/dev";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { useServerAction } from "@/hooks/use-server-action";

const selectClass =
  "h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3 text-[15px] outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20";

/** How many dummies to create, and optionally which lobby they join. */
export function AddDummiesForm({ lobbies }: { lobbies: { code: string; name: string }[] }) {
  const [count, setCount] = useState("3");
  const [groupCode, setGroupCode] = useState(lobbies[0]?.code ?? "");
  const create = useServerAction(createDummiesAction);

  return (
    <form
      className="grid gap-3 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        void create.run({ count: Number(count), groupCode: groupCode || undefined });
      }}
    >
      <Field label="How many" htmlFor="dummy-count">
        <Input id="dummy-count" type="number" min={1} max={20} value={count} onChange={(e) => setCount(e.target.value)} />
      </Field>
      <Field label="Join group" htmlFor="dummy-group" hint={lobbies.length ? undefined : "No group is in the lobby, so dummies won't join one."}>
        <select id="dummy-group" className={selectClass} value={groupCode} onChange={(e) => setGroupCode(e.target.value)}>
          <option value="">Don&apos;t join a group</option>
          {lobbies.map((g) => (
            <option key={g.code} value={g.code}>
              {g.name} ({g.code})
            </option>
          ))}
        </select>
      </Field>
      <Button type="submit" loading={create.pending} icon={<Icon name="users" />}>
        Add dummies
      </Button>
    </form>
  );
}

export function FillWishesButton({ groupId, waiting }: { groupId: string; waiting: number }) {
  const fill = useServerAction(fillDummyWishesAction);
  return (
    <Button size="sm" variant="outline" loading={fill.pending} onClick={() => fill.run({ groupId })}>
      Fill {waiting} dummy {waiting === 1 ? "wishlist" : "wishlists"}
    </Button>
  );
}

export function SignInAsButton({ userId, current }: { userId: string; current: boolean }) {
  const signIn = useServerAction(signInAsAction);
  if (current) return <span className="text-sm font-semibold text-emerald-700">Signed in</span>;
  return (
    <Button size="sm" variant="secondary" loading={signIn.pending} onClick={() => signIn.run({ userId })}>
      Sign in as
    </Button>
  );
}

export function DeleteDummiesButton({ disabled }: { disabled: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const remove = useServerAction(deleteDummiesAction);
  return (
    <>
      <Button size="sm" variant="ghost" disabled={disabled} onClick={() => setConfirming(true)}>
        Delete all dummies
      </Button>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => remove.run(undefined).then(() => setConfirming(false))}
        loading={remove.pending}
        title="Delete every dummy player?"
        description="Groups organized by a dummy are deleted too. Groups you made keep running, minus their dummy players."
        confirmLabel="Delete dummies"
      />
    </>
  );
}
