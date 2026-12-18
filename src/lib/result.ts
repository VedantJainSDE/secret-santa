/** What every server action returns, so the UI can show a toast either way. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string };

export const ok = <T = undefined>(data?: T, message?: string): ActionResult<T> =>
  ({ ok: true, data: data as T, message });

export const fail = (error: string): ActionResult<never> => ({ ok: false, error });
