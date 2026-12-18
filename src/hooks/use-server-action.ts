"use client";

import { useCallback, useTransition } from "react";
import type { ActionResult } from "@/lib/result";
import { playSound, type SoundEffect } from "@/lib/sound/player";
import { useToast } from "@/components/ui/toast";

type Options = {
  /** Effect to play on success instead of the default chime (which only plays with a toast). */
  sound?: SoundEffect;
};

/**
 * Call a server action with a pending flag, automatic toasts and their sounds.
 * Resolves to { ok: true, data } or { ok: false } once the action finishes.
 */
export function useServerAction<I, O>(action: (input: I) => Promise<ActionResult<O>>, { sound }: Options = {}) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const run = useCallback(
    (input: I) =>
      new Promise<{ ok: true; data: O } | { ok: false }>((resolve) => {
        startTransition(async () => {
          const result = await action(input);
          if (result.ok) {
            if (result.message) toast.success(result.message);
            if (sound) playSound(sound);
            else if (result.message) playSound("success");
            resolve({ ok: true, data: result.data });
          } else {
            toast.error(result.error);
            playSound("error");
            resolve({ ok: false });
          }
        });
      }),
    [action, toast, sound],
  );

  return { run, pending };
}
