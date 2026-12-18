import { Icon } from "@/components/ui/icon";

export function OrganizerLabel({ text = "Organizer" }: { text?: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-red-700">
      <span className="text-red-600"><Icon name="crown" size={14} /></span>
      {text}
    </span>
  );
}
