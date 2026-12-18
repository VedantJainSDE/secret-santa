"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { useBusy } from "@/hooks/use-busy";
import { cn } from "@/lib/cn";
import { playSound, turnSoundOff, turnSoundOn } from "@/lib/sound/player";

/**
 * The entry page's one button. The tap is the user gesture browsers require before audio,
 * so it turns the music on, rings a welcome jingle and opens the app. The root layout stays
 * mounted across the navigation, so the music keeps playing.
 *
 * "Entering" is the navigation's own pending state rather than a flag we set, so it clears once
 * /home has loaded, and the button is fresh again when the user comes back to this page.
 */
export function EnterButton({ className }: { className?: string }) {
  const router = useRouter();
  const [entering, startEntering] = useTransition();
  useBusy(entering);

  useEffect(() => {
    router.prefetch("/home");
  }, [router]);

  function enter() {
    turnSoundOn();
    playSound("join");
    startEntering(() => router.push("/home"));
  }

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <button
        type="button"
        onClick={enter}
        disabled={entering}
        className="group relative inline-flex h-16 items-center gap-3 overflow-hidden rounded-full bg-white pl-2.5 pr-8 text-lg font-semibold text-red-700 shadow-[0_24px_60px_-16px_rgba(40,0,0,0.7),0_0_0_7px_rgba(255,255,255,0.14)] transition duration-300 hover:scale-[1.04] hover:shadow-[0_28px_70px_-16px_rgba(40,0,0,0.75),0_0_0_10px_rgba(255,255,255,0.18)] active:scale-[0.98] disabled:cursor-wait"
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-red-600 text-white transition group-hover:rotate-[-8deg]">
          <Icon name="music" size={20} />
        </span>
        {entering ? "Opening the world of Secret Santa…" : "Enter the world of Secret Santa"}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 animate-shimmer bg-gradient-to-r from-transparent via-amber-100/80 to-transparent"
        />
      </button>
      <p className="mt-5 text-[13px] text-red-100/90">
        Christmas music plays as you enter.{" "}
        {/* data-sound-control stops the page-wide "first tap starts music" listener from firing first. */}
        <Link href="/home" data-sound-control onClick={turnSoundOff} className="font-semibold text-white underline-offset-4 hover:underline">
          Enter quietly
        </Link>
      </p>
    </div>
  );
}
