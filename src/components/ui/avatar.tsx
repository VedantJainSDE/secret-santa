import { cn } from "@/lib/cn";

// On-palette colours, assigned by join order so neighbours never clash.
const tones = [
  "bg-red-600 text-white",
  "bg-amber-500 text-amber-950",
  "bg-red-100 text-red-800",
  "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  "bg-red-800 text-white",
  "bg-rose-100 text-rose-800",
];

export function Avatar({ initials, tone, size = 36, className }: { initials: string; tone: number; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      className={cn("inline-flex flex-none items-center justify-center rounded-full font-semibold", tones[tone % tones.length], className)}
    >
      {initials}
    </span>
  );
}
