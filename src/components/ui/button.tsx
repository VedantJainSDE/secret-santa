import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SnowCap } from "@/components/festive/snow-cap";
import { Spinner } from "./spinner";

const variants = {
  primary: "bg-red-600 text-white shadow-[0_8px_20px_-8px_rgba(220,38,38,0.6)] hover:bg-red-700 border border-red-700/40",
  secondary: "bg-white text-slate-900 border border-slate-200 hover:bg-slate-50",
  outline: "bg-white text-red-700 border border-red-200 hover:bg-red-50",
  gold: "bg-amber-500 text-amber-950 border border-amber-600/40 hover:bg-amber-400",
  ghost: "text-slate-600 hover:bg-slate-100",
  glass: "bg-white/10 text-white border border-white/20 hover:bg-white/20",
} as const;

const sizes = { sm: "h-9 px-3 text-sm rounded-lg", md: "h-11 px-4 text-[15px] rounded-[10px]", lg: "h-12 px-5 text-base rounded-xl" } as const;

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  icon?: ReactNode;
  snowCap?: boolean;
  block?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  snowCap = false,
  block = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        block && "w-full",
        className,
      )}
    >
      {snowCap && <SnowCap />}
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
}
