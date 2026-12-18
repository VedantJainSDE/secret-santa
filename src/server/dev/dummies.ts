import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { EMOJI_PALETTE, PLEASE_NO_PRESETS, RULES } from "@/lib/constants";
import { PAGE_SIZE, pageCount } from "@/lib/paging";
import { createSession } from "../auth/session";
import { db } from "../db";
import { announceGroupChange } from "../live/changes";
import { assertUser, UserError } from "../errors";

// Local testing helpers behind /dev. Everything here refuses to run outside `next dev`,
// so the page and its actions do nothing on Vercel even though they are deployed.

/** Dummy players get addresses on a reserved test domain, which can never receive mail. */
export const DUMMY_DOMAIN = "dummy.test";
const isDummy = { email: { endsWith: `@${DUMMY_DOMAIN}` } };

export const devToolsEnabled = process.env.NODE_ENV === "development";

function assertDevTools() {
  if (!devToolsEnabled) throw new UserError("Dev tools only work on a local dev server (npm run dev).");
}

const NAMES = [
  "Aarav Shah", "Priya Nair", "Rohan Mehta", "Ananya Iyer", "Kabir Singh", "Meera Joshi", "Arjun Rao",
  "Isha Kapoor", "Vikram Das", "Sara Thomas", "Dev Malhotra", "Nisha Gupta", "Leo Fernandes", "Tara Menon",
  "Neil Bose", "Zoya Khan", "Rahul Verma", "Diya Patel", "Omar Sheikh", "Kavya Reddy",
];

const RIDDLES = [
  "I run on chai and deadlines.",
  "Ask me about my plant collection.",
  "Never seen without headphones.",
  "My desk has more snacks than files.",
  "I'm always the first to the dance floor.",
  "Mornings are not my thing.",
  "I've read every book on the office shelf.",
  "Spicy food is my love language.",
];

/** `count` distinct items, in random order. */
function sample<T>(list: readonly T[], count: number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/** Create verified dummy players, optionally joining them to a group that is still in the lobby. */
export async function createDummies(count: number, groupCode?: string) {
  assertDevTools();
  assertUser(Number.isInteger(count) && count >= 1 && count <= 20, "Add between 1 and 20 dummies at a time.");

  let groupId: string | null = null;
  if (groupCode) {
    const group = await db.group.findUnique({
      where: { code: groupCode.trim().toUpperCase() },
      select: { id: true, stage: true, _count: { select: { members: true } } },
    });
    assertUser(group, "No group with that code.");
    assertUser(group.stage === "LOBBY", "Dummies can only join a group that is still in the lobby.");
    assertUser(group._count.members + count <= RULES.maxPlayers, `Groups are limited to ${RULES.maxPlayers} players.`);
    groupId = group.id;
  }

  // Names repeat only when asking for more dummies than there are names.
  const names = Array.from({ length: count }, (_, i) => NAMES[i % NAMES.length]);
  const now = new Date();
  const users = await db.$transaction(
    sample(names, count).map((name) =>
      db.user.create({
        data: {
          name,
          email: `${name.split(" ")[0].toLowerCase()}.${randomBytes(3).toString("hex")}@${DUMMY_DOMAIN}`,
          emailVerifiedAt: now,
        },
        select: { id: true },
      }),
    ),
  );
  if (groupId) {
    await db.groupMember.createMany({ data: users.map((u) => ({ groupId: groupId, userId: u.id })) });
    await announceGroupChange(groupId);
  }
  return users.length;
}

/** Lock in random wishes (no blocks) for every dummy in the group who hasn't submitted yet. */
export async function fillDummyWishes(groupId: string) {
  assertDevTools();
  const group = await db.group.findUnique({ where: { id: groupId }, select: { stage: true } });
  assertUser(group?.stage === "FORMS", "Wishlists aren't open in that group.");

  const pending = await db.groupMember.findMany({
    where: { groupId, submittedAt: null, user: isDummy },
    select: { id: true },
  });
  const now = new Date();
  await db.$transaction(
    pending.map(({ id }) =>
      db.groupMember.update({
        where: { id },
        data: {
          riddle: RIDDLES[randomInt(RIDDLES.length)],
          emojiClue: sample(EMOJI_PALETTE, RULES.emojiClueLength),
          pleaseNo: sample(PLEASE_NO_PRESETS, randomInt(3)),
          submittedAt: now,
        },
      }),
    ),
  );
  if (pending.length) await announceGroupChange(groupId);
  return pending.length;
}

/** Switch this browser to any local user, skipping the email code. */
export async function signInAs(userId: string) {
  assertDevTools();
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true, name: true } });
  assertUser(user, "User not found.");
  await createSession(user.id);
  return user.name;
}

/** Delete every dummy player and every group a dummy organized. */
export async function deleteDummies() {
  assertDevTools();
  const [groups, users] = await db.$transaction([
    db.group.deleteMany({ where: { organizer: isDummy } }),
    db.user.deleteMany({ where: isDummy }),
  ]);
  return { groups: groups.count, users: users.count };
}

type Paging = { q: string; page: number };

/**
 * What the dev page lists: one page each of users and groups (newest first, searchable), plus the
 * lobbies for the "join group" picker and how many dummies exist.
 */
export async function loadDevData(paging: { users: Paging; groups: Paging }) {
  assertDevTools();
  const userWhere = paging.users.q
    ? { OR: [{ name: { contains: paging.users.q, mode: "insensitive" as const } }, { email: { contains: paging.users.q, mode: "insensitive" as const } }] }
    : {};
  const groupWhere = paging.groups.q
    ? { OR: [{ name: { contains: paging.groups.q, mode: "insensitive" as const } }, { code: { contains: paging.groups.q.toUpperCase() } }] }
    : {};

  const [userTotal, allUsers, groupTotal, allGroups, dummyCount, lobbies] = await Promise.all([
    db.user.count({ where: userWhere }),
    db.user.count(),
    db.group.count({ where: groupWhere }),
    db.group.count(),
    db.user.count({ where: isDummy }),
    db.group.findMany({ where: { stage: "LOBBY" }, orderBy: { createdAt: "desc" }, take: 50, select: { code: true, name: true } }),
  ]);
  const userPage = Math.min(paging.users.page, pageCount(userTotal));
  const groupPage = Math.min(paging.groups.page, pageCount(groupTotal));

  const [users, groups] = await Promise.all([
    db.user.findMany({
      where: userWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (userPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, name: true, email: true, emailVerifiedAt: true, _count: { select: { memberships: true } } },
    }),
    db.group.findMany({
      where: groupWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (groupPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        code: true,
        name: true,
        stage: true,
        members: { select: { submittedAt: true, user: { select: { email: true } } } },
      },
    }),
  ]);

  const dummy = (email: string) => email.endsWith(`@${DUMMY_DOMAIN}`);
  return {
    dummyCount,
    lobbies,
    users: {
      total: userTotal,
      unfilteredTotal: allUsers,
      page: userPage,
      pageCount: pageCount(userTotal),
      items: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        dummy: dummy(u.email),
        verified: u.emailVerifiedAt !== null,
        groups: u._count.memberships,
      })),
    },
    groups: {
      total: groupTotal,
      unfilteredTotal: allGroups,
      page: groupPage,
      pageCount: pageCount(groupTotal),
      items: groups.map((g) => ({
        id: g.id,
        code: g.code,
        name: g.name,
        stage: g.stage,
        players: g.members.length,
        dummies: g.members.filter((m) => dummy(m.user.email)).length,
        waitingDummies: g.members.filter((m) => dummy(m.user.email) && !m.submittedAt).length,
        submitted: g.members.filter((m) => m.submittedAt).length,
      })),
    },
  };
}

export type DevData = Awaited<ReturnType<typeof loadDevData>>;
