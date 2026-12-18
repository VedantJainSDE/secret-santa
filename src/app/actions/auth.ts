"use server";

import { requestOtp, verifyOtp } from "@/server/auth/otp";
import { createSession, destroySession } from "@/server/auth/session";
import { parse, runAction } from "@/server/action";
import { joinGroup } from "@/server/groups/commands";
import { requestCodeSchema, verifyCodeSchema } from "@/lib/validation";

/** Step 1: email a code. From an invite link, the player shows up as "pending" right away. */
export async function requestCodeAction(input: { email: string; name?: string; groupCode?: string }) {
  return runAction(
    async () => {
      const { email, name, groupCode } = parse(requestCodeSchema, input);
      const user = await requestOtp(email, name);
      if (groupCode) await joinGroup(user.id, groupCode);
    },
    { refresh: false, message: "Code sent. Check your inbox." },
  );
}

/** Step 2: check the code, remember this device, and join the invite's group. */
export async function verifyCodeAction(input: { email: string; code: string; groupCode?: string }) {
  return runAction(async () => {
    const { email, code, groupCode } = parse(verifyCodeSchema, input);
    const userId = await verifyOtp(email, code);
    await createSession(userId);
    if (groupCode) await joinGroup(userId, groupCode);
  });
}

export async function signOutAction() {
  return runAction(() => destroySession());
}
