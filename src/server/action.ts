import "server-only";
import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/result";
import { getCurrentUser, type CurrentUser } from "./auth/session";
import { UserError } from "./errors";

/** Parse input with zod; the first issue becomes the user-facing message. */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new UserError(result.error.issues[0]?.message ?? "Invalid input");
  return result.data;
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new UserError("Please sign in first.");
  return user;
}

/**
 * Run an action body and turn the outcome into an ActionResult.
 * Expected failures (UserError) become messages; anything else is logged and hidden.
 * On success the current page is refreshed so the UI shows the new state.
 * `message` (a toast) can be built from the result.
 */
export async function runAction<T>(
  body: () => Promise<T>,
  options: { message?: string | ((data: T) => string); refresh?: boolean } = {},
): Promise<ActionResult<T>> {
  try {
    const data = await body();
    if (options.refresh !== false) refresh();
    const message = typeof options.message === "function" ? options.message(data) : options.message;
    return ok(data, message);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof UserError) return fail(error.message);
    console.error(error);
    return fail("Something went wrong. Please try again.");
  }
}
