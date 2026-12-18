"use client";

import { useState } from "react";
import { updateBudgetAction } from "@/app/actions/group";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { useServerAction } from "@/hooks/use-server-action";
import { formatBudget } from "@/lib/format";
import type { GroupView } from "@/lib/group-view";
import { BudgetFields, type BudgetDraft } from "./budget-fields";

/** Budget per gift; the organizer can change the range until names are drawn. */
export function BudgetCard({ view }: { view: GroupView }) {
  const editable = view.viewer.isOrganizer && (view.stage === "LOBBY" || view.stage === "FORMS");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<BudgetDraft>({ budgetMin: "", budgetMax: "" });
  const save = useServerAction(updateBudgetAction);

  const edit = () => {
    setDraft({ budgetMin: String(view.budgetMin), budgetMax: String(view.budgetMax) });
    setOpen(true);
  };
  const submit = async () => {
    const result = await save.run({ groupId: view.id, ...draft });
    if (result.ok) setOpen(false);
  };

  return (
    <Card className="flex items-center gap-3">
      <span className="text-slate-500"><Icon name="tag" /></span>
      <span className="flex-1 text-[15px] text-slate-600">Budget per gift</span>
      <span className="text-[15px] font-semibold tabular-nums">{formatBudget(view, view.currency)}</span>
      {editable && (
        <button
          type="button"
          onClick={edit}
          aria-label="Edit budget"
          className="-mr-1 flex size-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-red-600"
        >
          <Icon name="pen" size={16} />
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Edit budget" description="Everyone in the group sees the new range straight away.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <BudgetFields value={draft} onChange={setDraft} idPrefix="edit-budget" />
          <Button type="submit" block loading={save.pending}>
            Save budget
          </Button>
        </form>
      </Modal>
    </Card>
  );
}
