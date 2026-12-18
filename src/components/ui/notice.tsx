import type { ReactNode } from "react";
import { Icon } from "./icon";

/** Amber callout for warnings that need attention but aren't errors. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2.5 rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-[13px] leading-[18px] text-amber-900">
      <span className="mt-px text-amber-700"><Icon name="alert" size={16} /></span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
