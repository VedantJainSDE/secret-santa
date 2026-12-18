"use client";

import { useCallback, useTransition } from "react";
import type { ActionResult } from "@/lib/result";
import { useToast } from "@/components/ui/toast";

/**
 * Call a server action with a pending flag and automatic toasts.
 * Resolves to { ok: true, data } or { ok: false } once the action finishes.
 */
export function useServerAction<I, O>(action: (input: I) => Promise<ActionResult<O>>) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  const run = useCallback(
    (input: I) =>
      new Promise<{ ok: true; data: O } | { ok: false }>((resolve) => {
        startTransition(async () => {
          const result = await action(input);
          if (result.ok) {
            if (result.message) toast.success(result.message);
            resolve({ ok: true, data: result.data });
          } else {
            toast.error(result.error);
            resolve({ ok: false });
          }
        });
      }),
    [action, toast],
  );

  return { run, pending };
}
