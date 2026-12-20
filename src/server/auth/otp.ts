import "server-only";
import { OTP } from "@/lib/constants";
import { db } from "../db";
import { UserError } from "../errors";
import { announceGroupChange } from "../live/changes";
import { sendMail } from "../mail";
import { otpEmail } from "../mail/templates";
import { generateOtp, hashOtp, safeEqual } from "./crypto";

/**
 * Email a fresh 6-digit code. Rate limited per email:
 * one per minute and five per hour. Older codes stop working.
 */
export async function requestOtp(email: string, name?: string) {
  const now = Date.now();
  const recent = await db.otpCode.findMany({
    where: { email, createdAt: { gte: new Date(now - 60 * 60 * 1000) } },
    select: { createdAt: true },
    orderBy: { createdAt: "desc" },
    take: OTP.maxPerHour,
  });
  if (recent.length >= OTP.maxPerHour) throw new UserError("Too many codes requested. Try again in an hour.");
  const last = recent[0]?.createdAt.getTime();
  if (last && now - last < OTP.resendCooldownSeconds * 1000) {
    const wait = Math.ceil((OTP.resendCooldownSeconds * 1000 - (now - last)) / 1000);
    throw new UserError(`Please wait ${wait}s before asking for another code.`);
  }

  // Create the account on first contact; the name is only set while unverified,
  // so nobody can rename an existing player by typing their email.
  const user = await db.user.upsert({
    where: { email },
    create: { email, name: name ?? email.split("@")[0] },
    update: {},
    select: { id: true, name: true, emailVerifiedAt: true },
  });
  if (name && !user.emailVerifiedAt && user.name !== name) {
    await db.user.update({ where: { id: user.id }, data: { name } });
  }

  const code = generateOtp();
  await db.$transaction([
    db.otpCode.updateMany({ where: { email, consumedAt: null }, data: { consumedAt: new Date(now) } }),
    db.otpCode.create({
      data: { email, codeHash: hashOtp(email, code), expiresAt: new Date(now + OTP.ttlMinutes * 60 * 1000) },
    }),
  ]);

  await sendMail(otpEmail({ to: email, name: name ?? user.name, code }));
  return user;
}

/** Check a code. Returns the verified user id, or throws a UserError. */
export async function verifyOtp(email: string, code: string): Promise<string> {
  const otp = await db.otpCode.findFirst({
    where: { email, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!otp || otp.expiresAt < new Date()) throw new UserError("That code has expired. Request a new one.");
  if (otp.attempts >= OTP.maxAttempts) throw new UserError("Too many wrong tries. Request a new code.");

  if (!safeEqual(otp.codeHash, hashOtp(email, code))) {
    const { attempts } = await db.otpCode.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    const left = OTP.maxAttempts - attempts;
    throw new UserError(left > 0 ? `Wrong code. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong tries. Request a new code.");
  }

  const before = await db.user.findUnique({ where: { email }, select: { emailVerifiedAt: true } });
  const [, user] = await db.$transaction([
    db.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } }),
    db.user.update({ where: { email }, data: { emailVerifiedAt: new Date() }, select: { id: true } }),
  ]);

  // First sign-in: groups they're already in (e.g. added by an organizer) now show them as verified.
  if (!before?.emailVerifiedAt) {
    const memberships = await db.groupMember.findMany({ where: { userId: user.id }, select: { groupId: true } });
    await Promise.all(memberships.map((m) => announceGroupChange(m.groupId)));
  }
  return user.id;
}
