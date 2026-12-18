"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import {
  chooseTrack,
  getServerSoundState,
  getSoundState,
  subscribeSound,
  toggleSound,
  TRACKS,
  unlockSound,
} from "@/lib/sound/player";
import { Icon } from "./icon";

// Events that count as a user gesture for starting audio on desktop and mobile browsers.
const GESTURES = ["pointerup", "touchend", "keydown"] as const;

/**
 * Floating music player, mounted once in the root layout so the carols carry on across pages.
 * Left half turns sound on or off; right half opens the track menu (Mix or one carol).
 * Until the first tap it pulses, and that first tap anywhere starts the music (if sound is on).
 * Hidden on the entry page, whose own button starts the music.
 */
export function SoundControl() {
  const sound = useSyncExternalStore(subscribeSound, getSoundState, getServerSoundState);
  const playing = sound.enabled && sound.ready;
  const waiting = sound.enabled && !sound.ready;
  const onEntryPage = usePathname() === "/";

  useEffect(() => {
    if (!waiting) return;
    const onGesture = (event: Event) => {
      // Taps on sound controls are handled by their own clicks (which would otherwise undo this one).
      if (event.target instanceof Element && event.target.closest("[data-sound-control]")) return;
      unlockSound();
    };
    GESTURES.forEach((name) => window.addEventListener(name, onGesture, { capture: true, passive: true }));
    return () => GESTURES.forEach((name) => window.removeEventListener(name, onGesture, { capture: true }));
  }, [waiting]);

  if (onEntryPage) return null;
  const trackTitle = TRACKS.find((t) => t.id === sound.track)?.title ?? "Mix";

  return (
    <div data-sound-control className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30">
      <TrackMenu track={sound.track} nowPlaying={playing ? sound.nowPlaying : null} label={trackTitle}>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={playing}
          aria-label={playing ? "Turn Christmas music off" : "Play Christmas music"}
          title={playing ? "Music on" : "Music off"}
          className="relative flex size-11 flex-none items-center justify-center rounded-full text-red-600 transition hover:bg-red-50 active:scale-95"
        >
          {waiting && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-red-400/30" />}
          <Icon name={playing ? "sound" : waiting ? "music" : "mute"} size={20} />
        </button>
      </TrackMenu>
    </div>
  );
}

/** The pill (sound button + track picker) and the menu that opens above it. */
function TrackMenu({ track, nowPlaying, label, children }: { track: string; nowPlaying: string | null; label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    selected.current?.focus();
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      {open && (
        <div
          role="menu"
          aria-label="Christmas music"
          className="absolute bottom-full right-0 mb-2 w-[18.5rem] max-w-[calc(100vw-2rem)] animate-rise rounded-2xl bg-white p-1.5 text-slate-900 shadow-xl ring-1 ring-slate-200"
        >
          <div className="px-3 pb-2 pt-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-red-700">Christmas music</p>
            <p className="mt-0.5 truncate text-[13px] text-slate-500">{nowPlaying ? `Now playing: ${nowPlaying}` : "Sound is off"}</p>
          </div>
          {TRACKS.map((t) => {
            const active = t.id === track;
            return (
              <button
                key={t.id}
                ref={active ? selected : undefined}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  chooseTrack(t.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm outline-none transition hover:bg-slate-50 focus-visible:bg-slate-50",
                  active && "bg-red-50 hover:bg-red-50",
                )}
              >
                <span className={cn("flex size-8 flex-none items-center justify-center rounded-lg", active ? "bg-red-600 text-white" : "bg-slate-100 text-slate-500")}>
                  <Icon name={t.id === "mix" ? "shuffle" : "music"} size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{t.title}</span>
                  {t.id === "mix" && <span className="block text-xs text-slate-500">Every carol, shuffled</span>}
                </span>
                {active && <Icon name="check" size={16} className="text-red-600" />}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center rounded-full bg-white/95 shadow-lg ring-1 ring-slate-200 backdrop-blur">
        {children}
        <span aria-hidden className="h-5 w-px bg-slate-200" />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Choose music (now: ${label})`}
          className="flex h-11 items-center gap-1.5 rounded-full pl-2.5 pr-3.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <span className="max-w-[7.5rem] truncate">{label}</span>
          <Icon name="up" size={14} className={cn("text-slate-400 transition", open && "rotate-180")} />
        </button>
      </div>
    </div>
  );
}
