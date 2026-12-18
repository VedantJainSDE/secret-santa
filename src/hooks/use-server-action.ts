"use client";

import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";
import type { ActionResult } from "@/lib/result";
import { playSound, type SoundEffect } from "@/lib/sound/player";
import { useToast } from "@/components/ui/toast";
import { useBusy } from "./use-busy";

type Options<O> = {
  /** Effect to play on success instead of the default chime (which only plays with a toast). */
  sound?: SoundEffect;
  /** Page to open on success. `pending` stays true until it has loaded, so the button keeps spinning. */
  navigateTo?: (data: O) => string;
};

/**
 * Call a server action with a pending flag, the page-wide loader, automatic toasts and their sounds.
 * Resolves to { ok: true, data } or { ok: false } once the action finishes.
 */
export function useServerAction<I, O>(action: (input: I) => Promise<ActionResult<O>>, { sound, navigateTo }: Options<O> = {}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();
  useBusy(pending);

  const run = useCallback(
    (input: I) =>
      new Promise<{ ok: true; data: O } | { ok: false }>((resolve) => {
        startTransition(async () => {
          const result = await action(input);
          if (result.ok) {
            if (result.message) toast.success(result.message);
            if (sound) playSound(sound);
            else if (result.message) playSound("success");
            // Code after an await leaves the transition, so start the navigation as part of it again.
            if (navigateTo) startTransition(() => router.push(navigateTo(result.data)));
            resolve({ ok: true, data: result.data });
          } else {
            toast.error(result.error);
            playSound("error");
            resolve({ ok: false });
          }
        });
      }),
    [action, toast, sound, navigateTo, router],
  );

  return { run, pending };
}
