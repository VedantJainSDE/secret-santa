import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { SESSION } from "@/lib/constants";
import { db } from "../db";
import { usesHttps } from "../env";
import { generateToken, sha256 } from "./crypto";

export type CurrentUser = { id: string; name: string; email: string };

/** Start a session and set the HttpOnly cookie. Call from a server action. */
export async function createSession(userId: string) {
  const token = generateToken();
  await db.session.create({
    data: {
      userId,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + SESSION.maxAgeSeconds * 1000),
    },
  });
  (await cookies()).set(SESSION.cookieName, token, {
    httpOnly: true,
    secure: usesHttps,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION.maxAgeSeconds,
  });
}

/**
 * The signed-in user, or null. One indexed lookup (Session.tokenHash),
 * deduplicated per request with React's cache().
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION.cookieName)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    select: { expiresAt: true, user: { select: { id: true, name: true, email: true } } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.user;
});

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION.cookieName)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  store.delete(SESSION.cookieName);
}
