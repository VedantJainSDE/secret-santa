import "server-only";
import { after } from "next/server";
import { RULES } from "@/lib/constants";
import { checkFeasibility, draw, relaxBlocks, type Block } from "@/lib/matching";
import type { WishesData } from "@/lib/validation";
import { Prisma } from "@/generated/prisma/client";
import { db } from "../db";
import { announceGroupChange } from "../live/changes";
import { assertUser, UserError } from "../errors";
import { sendMany } from "../mail";
import { addedToGroupEmail, formsOpenEmail, matchReadyEmail, reminderEmail } from "../mail/templates";
import { generateGroupCode } from "./codes";

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Load a group and check the caller organizes it. */
async function requireOrganizer(userId: string, groupId: string) {
  const group = await db.group.findUnique({ where: { id: groupId } });
  assertUser(group, "Group not found.");
  assertUser(group.organizerId === userId, "Only the organizer can do that.");
  return group;
}

/** Load the caller's membership (with its group) or fail. */
async function requireMember(userId: string, groupId: string) {
  const member = await db.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
    include: { group: true },
  });
  assertUser(member, "You're not in this group.");
  return member;
}

const isUniqueViolation = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

/**
 * Send notifications after the response is sent, so actions stay fast.
 * Email is kept to the moments a player has to act: sign-in codes, wishlists opening, one reminder
 * before the deadline (only to those who haven't finished) and the draw. Everything else (questions,
 * replies, the reveal) shows up live on the group page instead.
 */
function notifyLater(build: () => Promise<Parameters<typeof sendMany>[0]>) {
  after(async () => sendMany(await build()));
}

/**
 * Everyone in the group. Unverified lobby players are dropped when wishlists open, so from then on
 * the only unverified members are people the organizer added by email, who should hear about the draw.
 */
const membersToNotify = (groupId: string) =>
  db.groupMember.findMany({
    where: { groupId },
    select: { user: { select: { email: true, name: true } } },
  });

/** While wishlists are open and the deadline hasn't passed. */
const wishlistsOpen = (group: { stage: string; formsCloseAt: Date | null }) =>
  group.stage === "FORMS" && (!group.formsCloseAt || group.formsCloseAt > new Date());

// ─── Lobby ──────────────────────────────────────────────────────────────────

type Budget = { budgetMin: number; budgetMax: number };

export async function createGroup(userId: string, input: { name: string } & Budget) {
  // Codes are random; retry on the rare collision with the unique index.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.group.create({
        data: {
          code: generateGroupCode(),
          name: input.name,
          budgetMin: input.budgetMin,
          budgetMax: input.budgetMax,
          organizerId: userId,
          members: { create: { userId } },
        },
        select: { code: true },
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw new Error("Could not allocate a group code");
}

export async function joinGroup(userId: string, code: string) {
  const group = await db.group.findUnique({
    where: { code },
    select: { id: true, stage: true, _count: { select: { members: true } } },
  });
  assertUser(group, "No group with that code.");

  const existing = await db.groupMember.findUnique({
    where: { groupId_userId: { groupId: group.id, userId } },
    select: { id: true },
  });
  if (existing) {
    await announceGroupChange(group.id); // they may have just verified
    return { code };
  }

  assertUser(group.stage === "LOBBY", "This group has already started, so it's closed to new players.");
  assertUser(group._count.members < RULES.maxPlayers, `Groups are limited to ${RULES.maxPlayers} players.`);
  await db.groupMember.create({ data: { groupId: group.id, userId } });
  await announceGroupChange(group.id);
  return { code };
}

export async function updateBudget(userId: string, groupId: string, { budgetMin, budgetMax }: Budget) {
  const group = await requireOrganizer(userId, groupId);
  assertUser(group.stage === "LOBBY" || group.stage === "FORMS", "The budget is locked once names are drawn.");
  await db.group.update({ where: { id: groupId }, data: { budgetMin, budgetMax } });
  await announceGroupChange(groupId);
}

/**
 * Remove a player in the lobby, or while wishlists are open (their wishlist and blocks go with them,
 * and blocks other players set against them are dropped too). Once names are drawn, nobody leaves.
 */
export async function removeMember(userId: string, groupId: string, memberId: string) {
  const group = await requireOrganizer(userId, groupId);
  assertUser(group.stage === "LOBBY" || wishlistsOpen(group), "Players can't be removed once names are drawn.");
  const member = await db.groupMember.findFirst({ where: { id: memberId, groupId }, select: { userId: true } });
  assertUser(member, "Player not found.");
  assertUser(member.userId !== userId, "You can't remove yourself as organizer.");
  if (group.stage === "FORMS") {
    const count = await db.groupMember.count({ where: { groupId } });
    assertUser(count - 1 >= RULES.minPlayers, `A draw needs at least ${RULES.minPlayers} players, so nobody else can leave.`);
  }
  await db.groupMember.delete({ where: { id: memberId } });
  await announceGroupChange(groupId);
}

/**
 * While wishlists are open, joining by code is closed, so the organizer adds latecomers by name and
 * email. They get one email with a link; signing in from it lands them on their wishlist.
 * An existing account keeps its own name.
 */
export async function addMember(userId: string, groupId: string, input: { name: string; email: string }) {
  const group = await requireOrganizer(userId, groupId);
  assertUser(wishlistsOpen(group), "Players can only be added while wishlists are open.");
  const count = await db.groupMember.count({ where: { groupId } });
  assertUser(count < RULES.maxPlayers, `Groups are limited to ${RULES.maxPlayers} players.`);

  const user = await db.user.upsert({
    where: { email: input.email },
    create: { email: input.email, name: input.name },
    update: {},
    select: { id: true, name: true, email: true },
  });
  try {
    await db.groupMember.create({ data: { groupId, userId: user.id } });
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError(`${user.name} is already in this group.`);
    throw error;
  }
  await announceGroupChange(groupId);

  const organizer = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true } });
  notifyLater(async () => [
    addedToGroupEmail(user, { name: group.name, code: group.code, closesAt: group.formsCloseAt, organizer: organizer.name }),
  ]);
  return { name: user.name };
}

/**
 * Open wishlists. Unverified players are dropped ("they sit this round out")
 * and the group stops accepting new joins.
 */
export async function releaseForms(userId: string, groupId: string, closeAfterHours: number) {
  const group = await requireOrganizer(userId, groupId);
  assertUser(group.stage === "LOBBY", "Wishlists are already open.");

  const verified = await db.groupMember.count({ where: { groupId, user: { emailVerifiedAt: { not: null } } } });
  assertUser(verified >= RULES.minPlayers, `You need at least ${RULES.minPlayers} verified players.`);

  const formsCloseAt = new Date(Date.now() + closeAfterHours * 60 * 60 * 1000);
  await db.$transaction([
    db.groupMember.deleteMany({ where: { groupId, user: { emailVerifiedAt: null } } }),
    db.group.update({ where: { id: groupId }, data: { stage: "FORMS", formsCloseAt } }),
  ]);
  await announceGroupChange(groupId);

  notifyLater(async () =>
    (await membersToNotify(groupId)).map(({ user }) =>
      formsOpenEmail(user, { name: group.name, code: group.code, closesAt: formsCloseAt }),
    ),
  );
}

// ─── Wishlists ──────────────────────────────────────────────────────────────

export async function saveWishes(userId: string, input: WishesData) {
  const me = await requireMember(userId, input.groupId);
  assertUser(me.group.stage === "FORMS", "Wishlists are closed.");
  assertUser(!me.group.formsCloseAt || me.group.formsCloseAt > new Date(), "Wishlists are closed.");

  const blockIds = input.blockedMemberIds.filter((id) => id !== me.id);
  assertUser(blockIds.length <= RULES.maxBlocks, `You can block up to ${RULES.maxBlocks} people.`);

  // One query gives us the player list and every block in the group.
  const [memberIds, exclusions] = await Promise.all([
    db.groupMember.findMany({ where: { groupId: input.groupId }, select: { id: true } }),
    db.exclusion.findMany({ where: { groupId: input.groupId }, select: { memberId: true, excludedMemberId: true } }),
  ]);
  const ids = memberIds.map((m) => m.id);
  assertUser(blockIds.every((id) => ids.includes(id)), "You can only block players in this group.");

  // Reject a block set that would leave no fair draw, instead of finding out at the deadline.
  const others: Block[] = exclusions.filter((e) => e.memberId !== me.id).map((e) => [e.memberId, e.excludedMemberId]);
  const mine: Block[] = blockIds.map((id) => [me.id, id]);
  assertUser(checkFeasibility(ids, [...others, ...mine]).ok, "Those blocks would make a fair draw impossible. Try fewer.");

  await db.$transaction([
    db.groupMember.update({
      where: { id: me.id },
      data: {
        riddle: input.riddle,
        emojiClue: input.emojiClue,
        pleaseNo: input.pleaseNo,
        ...(input.lock ? { submittedAt: new Date() } : {}),
      },
    }),
    db.exclusion.deleteMany({ where: { memberId: me.id } }),
    db.exclusion.createMany({
      data: blockIds.map((excludedMemberId) => ({ groupId: input.groupId, memberId: me.id, excludedMemberId })),
    }),
  ]);
  await announceGroupChange(input.groupId);
}

// ─── Draw ───────────────────────────────────────────────────────────────────

export type DrawOutcome = { ok: true; droppedBlocks: number } | { ok: false; conflictedNames: string[] };

/**
 * Draw names for a group in FORMS. Atomic and idempotent: the stage change
 * FORMS → MATCHED is the lock, so two concurrent callers can't both draw.
 * With `relax`, the fewest blocks needed are ignored to make a draw possible.
 */
export async function runDraw(groupId: string, { relax }: { relax: boolean }): Promise<DrawOutcome> {
  class Conflict extends Error {
    constructor(readonly names: string[]) {
      super("conflict");
    }
  }

  try {
    const outcome = await db.$transaction(async (tx) => {
      const claimed = await tx.group.updateMany({
        where: { id: groupId, stage: "FORMS" },
        data: { stage: "MATCHED", drawnAt: new Date() },
      });
      if (claimed.count === 0) throw new UserError("Names have already been drawn.");

      const [members, exclusions] = await Promise.all([
        tx.groupMember.findMany({ where: { groupId }, select: { id: true, user: { select: { name: true } } } }),
        tx.exclusion.findMany({ where: { groupId }, select: { memberId: true, excludedMemberId: true } }),
      ]);
      const ids = members.map((m) => m.id);
      let blocks: Block[] = exclusions.map((e) => [e.memberId, e.excludedMemberId]);
      let droppedBlocks = 0;

      if (relax) {
        const relaxed = relaxBlocks(ids, blocks);
        blocks = relaxed.blocks;
        droppedBlocks = relaxed.dropped.length;
      }

      const result = draw(ids, blocks);
      if (!result.ok) {
        const names = new Map(members.map((m) => [m.id, m.user.name]));
        throw new Conflict(result.conflicted.map((id) => names.get(id) ?? "Unknown"));
      }

      await tx.match.createMany({ data: result.pairs.map((pair) => ({ groupId, ...pair })) });
      return { ok: true as const, droppedBlocks };
    });

    await announceGroupChange(groupId);
    const group = await db.group.findUniqueOrThrow({ where: { id: groupId }, select: { name: true, code: true } });
    notifyLater(async () => (await membersToNotify(groupId)).map(({ user }) => matchReadyEmail(user, group)));
    return outcome;
  } catch (error) {
    if (error instanceof Conflict) return { ok: false, conflictedNames: error.names };
    throw error;
  }
}

export async function drawNames(userId: string, groupId: string, relax: boolean) {
  const group = await requireOrganizer(userId, groupId);
  assertUser(group.stage === "FORMS", "Names can only be drawn while wishlists are open.");
  return runDraw(groupId, { relax });
}

/**
 * Draw every group whose deadline has passed. Called by the cron route and,
 * as a fallback, when anyone opens a group page after its deadline.
 * Auto draws always relax blocks: there is nobody around to resolve conflicts.
 */
export async function drawDueGroups(groupId?: string) {
  const due = await db.group.findMany({
    where: { stage: "FORMS", formsCloseAt: { lte: new Date() }, ...(groupId ? { id: groupId } : {}) },
    select: { id: true },
  });
  for (const { id } of due) {
    try {
      await runDraw(id, { relax: true });
    } catch (error) {
      if (!(error instanceof UserError)) console.error(`Auto draw failed for group ${id}:`, error);
    }
  }
  return due.length;
}

// ─── After the draw ─────────────────────────────────────────────────────────

async function requireMyMatch(userId: string, groupId: string) {
  const me = await requireMember(userId, groupId);
  assertUser(me.group.stage === "MATCHED" || me.group.stage === "REVEALED", "Names haven't been drawn yet.");
  const match = await db.match.findUnique({ where: { giverId: me.id }, include: { question: true } });
  assertUser(match, "You weren't part of this draw.");
  return { me, match };
}

export async function setGiftReady(userId: string, groupId: string, ready: boolean) {
  const me = await requireMember(userId, groupId);
  assertUser(me.group.stage === "MATCHED", "Gifts can be marked ready after the draw.");
  await db.groupMember.update({ where: { id: me.id }, data: { giftReadyAt: ready ? new Date() : null } });
  await announceGroupChange(groupId);
}

export async function askQuestion(userId: string, groupId: string, text: string) {
  const { me, match } = await requireMyMatch(userId, groupId);
  assertUser(me.group.stage === "MATCHED", "The game is over.");
  try {
    await db.anonymousQA.create({ data: { matchId: match.id, question: text } });
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError("You've already asked your one question.");
    throw error;
  }
  await announceGroupChange(groupId);
}

export async function answerQuestion(userId: string, groupId: string, text: string) {
  const me = await requireMember(userId, groupId);
  assertUser(me.group.stage === "MATCHED", "The game is over.");
  const match = await db.match.findUnique({ where: { receiverId: me.id }, include: { question: true } });
  assertUser(match?.question, "Your Santa hasn't asked anything yet.");
  assertUser(!match.question.answer, "You've already replied.");

  await db.anonymousQA.update({ where: { id: match.question.id }, data: { answer: text, answeredAt: new Date() } });
  await announceGroupChange(groupId);
}

export async function revealAll(userId: string, groupId: string) {
  const group = await requireOrganizer(userId, groupId);
  assertUser(group.stage === "MATCHED", "Draw names before revealing.");
  await db.group.update({ where: { id: groupId }, data: { stage: "REVEALED", revealedAt: new Date() } });
  await announceGroupChange(groupId);
}

/**
 * Delete a group for everyone, at any stage. Members, wishlists, blocks, matches and questions
 * go with it (cascading foreign keys). Open group pages hear about it over the live stream.
 */
export async function deleteGroup(userId: string, groupId: string) {
  const group = await requireOrganizer(userId, groupId);
  await db.group.delete({ where: { id: groupId } });
  await announceGroupChange(groupId);
  return { name: group.name };
}

/** Same crew, fresh round: a new group in the lobby with every player copied over. */
export async function startNewRound(userId: string, groupId: string) {
  const group = await requireOrganizer(userId, groupId);
  assertUser(group.stage === "REVEALED", "Finish this round first.");
  const { code } = await createGroup(userId, { name: group.name, budgetMin: group.budgetMin, budgetMax: group.budgetMax });
  const next = await db.group.findUniqueOrThrow({ where: { code }, select: { id: true } });
  const members = await db.groupMember.findMany({ where: { groupId, userId: { not: userId } }, select: { userId: true } });
  await db.groupMember.createMany({ data: members.map((m) => ({ groupId: next.id, userId: m.userId })) });
  return { code };
}

/** Email players who haven't locked in their wishes, once, about a day before the deadline. */
export async function sendDueReminders() {
  const soon = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const groups = await db.group.findMany({
    where: { stage: "FORMS", reminderSentAt: null, formsCloseAt: { lte: soon, gt: new Date() } },
    select: { id: true, name: true, code: true },
  });
  for (const group of groups) {
    // Claim first so overlapping cron runs never double-send.
    const claimed = await db.group.updateMany({ where: { id: group.id, reminderSentAt: null }, data: { reminderSentAt: new Date() } });
    if (claimed.count === 0) continue;
    const pending = await db.groupMember.findMany({
      where: { groupId: group.id, submittedAt: null },
      select: { user: { select: { email: true, name: true } } },
    });
    await sendMany(pending.map(({ user }) => reminderEmail(user, group)));
  }
  return groups.length;
}
