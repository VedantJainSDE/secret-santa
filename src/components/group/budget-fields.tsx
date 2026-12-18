"use client";

import { Input } from "@/components/ui/field";

export type BudgetDraft = { budgetMin: string; budgetMax: string };

const digits = (value: string) => value.replace(/\D/g, "").slice(0, 7);

/** Two side-by-side amounts, "from" and "up to". Equal amounts mean a fixed budget. */
export function BudgetFields({ value, onChange, idPrefix = "budget" }: { value: BudgetDraft; onChange: (value: BudgetDraft) => void; idPrefix?: string }) {
  const min = Number(value.budgetMin || 0);
  const max = Number(value.budgetMax || 0);
  const inverted = value.budgetMin !== "" && value.budgetMax !== "" && min > max;

  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium text-slate-700">Budget per gift (₹)</legend>
      <div className="flex items-center gap-2">
        <label className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-medium text-slate-400">From</span>
          <Input
            id={`${idPrefix}-min`}
            aria-label="Lowest amount"
            inputMode="numeric"
            value={value.budgetMin}
            onChange={(e) => onChange({ ...value, budgetMin: digits(e.target.value) })}
            placeholder="0"
            className="pl-12 text-right font-mono"
          />
        </label>
        <span aria-hidden className="text-slate-400">–</span>
        <label className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-medium text-slate-400">Up to</span>
          <Input
            id={`${idPrefix}-max`}
            aria-label="Highest amount"
            inputMode="numeric"
            value={value.budgetMax}
            onChange={(e) => onChange({ ...value, budgetMax: digits(e.target.value) })}
            placeholder="500"
            className="pl-14 text-right font-mono"
          />
        </label>
      </div>
      <p className={inverted ? "text-xs font-medium text-red-600" : "text-xs text-slate-500"}>
        {inverted ? "The lowest amount can't be more than the highest." : "Use the same amount twice for a fixed budget. You can change it until names are drawn."}
      </p>
    </fieldset>
  );
}
