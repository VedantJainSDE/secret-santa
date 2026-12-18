"use client";

import { useState } from "react";
import { createGroupAction, joinGroupAction } from "@/app/actions/group";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { BudgetFields, type BudgetDraft } from "@/components/group/budget-fields";
import { useServerAction } from "@/hooks/use-server-action";

const toGroup = ({ code }: { code: string }) => `/group/${code}`;

/** Signed-in home card: create a group, or join one with a code. */
export function StartPanel() {
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [budget, setBudget] = useState<BudgetDraft>({ budgetMin: "300", budgetMax: "500" });
  const create = useServerAction(createGroupAction, { sound: "join", navigateTo: toGroup });
  const join = useServerAction(joinGroupAction, { sound: "join", navigateTo: toGroup });

  const onCreate = async () => {
    const result = await create.run({ name, ...budget });
    // The page keeps its state when you come back to it, so close and reset the form now.
    if (result.ok) {
      setCreating(false);
      setName("");
    }
  };
  const onJoin = async () => {
    if ((await join.run({ code })).ok) setCode("");
  };

  return (
    <>
      <Button block snowCap icon={<Icon name="plus" />} onClick={() => setCreating(true)}>
        Create a group
      </Button>

      <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or join with a code
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void onJoin();
        }}
      >
        <Input
          aria-label="Group code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="XMAS-7722"
          className="font-mono uppercase tracking-[0.08em]"
        />
        <Button type="submit" variant="secondary" loading={join.pending} className="flex-none">
          Join
        </Button>
      </form>

      <Modal open={creating} onClose={() => setCreating(false)} title="Create a group" description="You'll get a code to share with your crew.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void onCreate();
          }}
        >
          <Field label="Group name" htmlFor="group-name">
            <Input id="group-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="The Holiday Squad" />
          </Field>
          <BudgetFields value={budget} onChange={setBudget} />
          <Button type="submit" block snowCap loading={create.pending}>
            Create group
          </Button>
        </form>
      </Modal>
    </>
  );
}
