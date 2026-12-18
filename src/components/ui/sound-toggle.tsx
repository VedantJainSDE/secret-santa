"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getServerSoundState, getSoundState, subscribeSound, toggleSound, unlockSound } from "@/lib/sound/player";
import { Icon } from "./icon";

// Events that count as a user gesture for starting audio on desktop and mobile browsers.
const GESTURES = ["pointerup", "touchend", "keydown"] as const;

/**
 * Floating music button, mounted once in the root layout so the carols carry on across pages.
 * Until the first tap the button pulses; that first tap anywhere starts the music (if sound is on).
 */
export function SoundToggle() {
  const { enabled, ready } = useSyncExternalStore(subscribeSound, getSoundState, getServerSoundState);
  const playing = enabled && ready;
  const waiting = enabled && !ready;

  useEffect(() => {
    if (!waiting) return;
    const onGesture = (event: Event) => {
      // A tap on this button is handled by its own click, which would otherwise toggle straight back off.
      if (event.target instanceof Element && event.target.closest("[data-sound-toggle]")) return;
      unlockSound();
    };
    GESTURES.forEach((name) => window.addEventListener(name, onGesture, { capture: true, passive: true }));
    return () => GESTURES.forEach((name) => window.removeEventListener(name, onGesture, { capture: true }));
  }, [waiting]);

  return (
    <button
      type="button"
      data-sound-toggle
      onClick={toggleSound}
      aria-pressed={playing}
      aria-label={playing ? "Turn Christmas music off" : "Play Christmas music"}
      title={playing ? "Music on" : "Music off"}
      className="fixed right-4 z-30 flex size-11 items-center justify-center rounded-full bg-white/90 text-red-600 shadow-lg ring-1 ring-slate-200 backdrop-blur transition hover:bg-white active:scale-95 bottom-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {waiting && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-red-400/30" />}
      <Icon name={playing ? "sound" : waiting ? "music" : "mute"} size={20} />
    </button>
  );
}
