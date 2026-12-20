import { z } from "zod";
import { isEmoji } from "./emoji";
import { OTP, RULES } from "./constants";

const trimmed = (max: number) => z.string().trim().max(max);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address"));

export const nameSchema = trimmed(40).min(1, "Enter your name");

export const groupCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{4}-\d{4}$/, "Codes look like XMAS-7722");

export const requestCodeSchema = z.object({
  email: emailSchema,
  name: nameSchema.optional(),
  /** Present when signing in from an invite link: we add the player as pending. */
  groupCode: groupCodeSchema.optional(),
});

export const verifyCodeSchema = z.object({
  email: emailSchema,
  code: z.string().trim().regex(new RegExp(`^\\d{${OTP.length}}$`), `Enter the ${OTP.length}-digit code`),
  groupCode: groupCodeSchema.optional(),
});

const amount = (label: string) =>
  z.coerce.number({ error: `Enter the ${label} amount` }).int("Whole numbers only").min(0, "Amounts can't be negative").max(1_000_000, "That's a very generous budget. Keep it under 10 lakh.");

/** A budget range; set both ends to the same amount for a fixed budget. */
const budgetRange = z.object({
  budgetMin: amount("lowest"),
  budgetMax: amount("highest").min(1, "Set the highest amount"),
});
const minAtMostMax = (b: { budgetMin: number; budgetMax: number }) => b.budgetMin <= b.budgetMax;
const minAtMostMaxError = { message: "The lowest amount can't be more than the highest", path: ["budgetMin"] };

export const createGroupSchema = budgetRange
  .extend({ name: trimmed(60).min(2, "Give your group a name") })
  .refine(minAtMostMax, minAtMostMaxError);

export const releaseFormsSchema = z.object({
  groupId: z.string().min(1),
  closeAfterHours: z.coerce.number().int().min(1).max(24 * 14),
});

export const wishesSchema = z.object({
  groupId: z.string().min(1),
  riddle: trimmed(RULES.riddleMaxLength),
  emojiClue: z
    .array(z.string().refine(isEmoji, "Each clue slot takes one emoji"))
    .max(RULES.emojiClueLength),
  pleaseNo: z
    .array(trimmed(RULES.pleaseNoMaxLength).min(1))
    .max(RULES.pleaseNoMax)
    .transform((items) => [...new Set(items)]),
  blockedMemberIds: z
    .array(z.string().min(1))
    .max(RULES.maxBlocks, `You can block up to ${RULES.maxBlocks} people`)
    .transform((ids) => [...new Set(ids)]),
  lock: z.boolean().default(false),
});

export const questionSchema = z.object({
  groupId: z.string().min(1),
  text: trimmed(RULES.questionMaxLength).min(3, "Ask a full question"),
});

export const answerSchema = z.object({
  groupId: z.string().min(1),
  text: trimmed(RULES.answerMaxLength).min(1, "Write a reply"),
});

export const groupIdSchema = z.object({ groupId: z.string().min(1) });

export const addMemberSchema = z.object({
  groupId: z.string().min(1),
  name: trimmed(40).min(1, "Enter their name"),
  email: emailSchema,
});

export const updateBudgetSchema = budgetRange
  .extend({ groupId: z.string().min(1) })
  .refine(minAtMostMax, minAtMostMaxError);

export type WishesInput = z.input<typeof wishesSchema>;
export type WishesData = z.output<typeof wishesSchema>;
