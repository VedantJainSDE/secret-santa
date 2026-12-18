import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { OTP } from "@/lib/constants";
import { env } from "../env";

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** HMAC so a leaked database cannot be brute-forced offline without AUTH_SECRET. */
export const hashOtp = (email: string, code: string) =>
  createHmac("sha256", env.AUTH_SECRET).update(`${email}:${code}`).digest("hex");

export const generateOtp = () => randomInt(0, 10 ** OTP.length).toString().padStart(OTP.length, "0");

export const generateToken = () => randomBytes(32).toString("base64url");

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
