import "server-only";
import { initials } from "@/lib/format";
import type { ChainLink, GroupSummary, GroupView, MemberView, MyMatch, MyWishes } from "@/lib/group-view";
import { checkFeasibility, type Block } from "@/lib/matching";
import { RULES } from "@/lib/constants";
import { PAGE_SIZE, pageCount, type Page } from "@/lib/paging";
import { db } from "../db";
import type { CurrentUser } from "../auth/session";
import { drawDueGroups } from "./commands";

export type GroupYear = number | "all";

export type MyGroupsPage = Page<GroupSummary> & {
  year: GroupYear;
  /** Years the user has groups in (newest first, always including this year), with counts. */
  years: { year: number; count: number }[];
  /** Groups in the chosen year before searching: decides whether a search box is worth showing. */
  unfilteredTotal: number;
  /** Groups in any year: zero means a brand-new player. */
  allTotal: number;
};

/**
 * One page of the user's groups, newest first, for one year (by when the group was created, UTC)
 * or all years, optionally filtered by name or code. Per-year counts come from one grouped query;
 * a search adds one count. Every query uses the GroupMember.userId index.
 */
export async function listMyGroups(userId: string, { q = "", page = 1, year }: { q?: string; page?: number; year: GroupYear }): Promise<MyGroupsPage> {
  const inYear =
    year === "all" ? {} : { createdAt: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } };
  const search = q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { code: { contains: q.toUpperCase() } }] } : {};
  const where = { userId, group: { ...inYear, ...search } };

  const [perYear, searched] = await Promise.all([
    db.$queryRaw<{ year: number; count: number }[]>`
      select extract(year from g."createdAt" at time zone 'UTC')::int as year, count(*)::int as count
      from "GroupMember" m join "Group" g on g.id = m."groupId"
      where m."userId" = ${userId}
      group by 1 order by 1 desc`,
    q ? db.groupMember.count({ where }) : null,
  ]);

  const thisYear = new Date().getUTCFullYear();
  const years = perYear.some((y) => y.year === thisYear) ? perYear : [{ year: thisYear, count: 0 }, ...perYear].sort((a, b) => b.year - a.year);
  const allTotal = perYear.reduce((sum, y) => sum + y.count, 0);
  const unfilteredTotal = year === "all" ? allTotal : (perYear.find((y) => y.year === year)?.count ?? 0);
  const total = searched ?? unfilteredTotal;

  const current = Math.min(page, pageCount(total));
  const rows = total
    ? await db.groupMember.findMany({
        where,
        orderBy: [{ joinedAt: "desc" }, { id: "desc" }],
        skip: (current - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          group: {
            select: { id: true, code: true, name: true, stage: true, organizerId: true, _count: { select: { members: true } } },
          },
        },
      })
    : [];
  return {
    items: rows.map(({ group }) => ({
      id: group.id,
      code: group.code,
      name: group.name,
      stage: group.stage,
      members: group._count.members,
      isOrganizer: group.organizerId === userId,
    })),
    total,
    page: current,
    pageCount: pageCount(total),
    year,
    years,
    unfilteredTotal,
    allTotal,
  };
}

/** Only the fields a viewer may see; stage-specific data is loaded on demand. */
const groupSelect = {
  id: true,
  code: true,
  name: true,
  budgetMin: true,
  budgetMax: true,
  currency: true,
  stage: true,
  formsCloseAt: true,
  organizerId: true,
  members: {
    orderBy: { joinedAt: "asc" },
    select: {
      id: true,
      userId: true,
      joinedAt: true,
      submittedAt: true,
      giftReadyAt: true,
      user: { select: { name: true, emailVerifiedAt: true } },
    },
  },
} as const;

/**
 * Everything the group page needs for one viewer, in at most three queries.
 * Returns null when the code doesn't exist.
 */
export async function getGroupView(code: string, user: CurrentUser | null): Promise<GroupView | null> {
  let group = await db.group.findUnique({ where: { code }, select: groupSelect });
  if (!group) return null;

  // Deadline passed but the cron hasn't run yet: draw now so nobody waits.
  if (group.stage === "FORMS" && group.formsCloseAt && group.formsCloseAt <= new Date()) {
    await drawDueGroups(group.id);
    group = (await db.group.findUnique({ where: { code }, select: groupSelect }))!;
  }

  const me = user ? group.members.find((m) => m.userId === user.id) ?? null : null;
  const members: MemberView[] = group.members.map((m, index) => ({
    id: m.id,
    name: m.user.name,
    initials: initials(m.user.name),
    tone: index,
    isOrganizer: m.userId === group.organizerId,
    isMe: m.id === me?.id,
    verified: m.user.emailVerifiedAt !== null,
    joinedAt: m.joinedAt.toISOString(),
    submitted: m.submittedAt !== null,
  }));

  const view: GroupView = {
    id: group.id,
    code: group.code,
    name: group.name,
    budgetMin: group.budgetMin,
    budgetMax: group.budgetMax,
    currency: group.currency,
    stage: group.stage,
    formsCloseAt: group.formsCloseAt?.toISOString() ?? null,
    viewer: {
      signedIn: user !== null,
      name: user?.name ?? null,
      isMember: me !== null,
      isOrganizer: user?.id === group.organizerId,
    },
    members,
    stats: {
      verified: members.filter((m) => m.verified).length,
      submitted: members.filter((m) => m.submitted).length,
      giftsReady: group.members.filter((m) => m.giftReadyAt).length,
      answered: 0,
    },
    wishes: null,
    match: null,
    santaQuestion: null,
    chain: null,
  };

  if (!me) return view;

  if (group.stage === "FORMS") {
    view.wishes = await loadMyWishes(group.id, me.id, members.map((m) => m.id));
  }

  if (group.stage === "MATCHED" || group.stage === "REVEALED") {
    const [giving, receiving, answered] = await Promise.all([
      db.match.findUnique({
        where: { giverId: me.id },
        select: {
          question: { select: { question: true, answer: true } },
          receiver: { select: { id: true, riddle: true, emojiClue: true, pleaseNo: true, user: { select: { name: true } } } },
        },
      }),
      db.match.findUnique({
        where: { receiverId: me.id },
        select: { question: { select: { id: true, question: true, answer: true } } },
      }),
      db.anonymousQA.count({ where: { match: { groupId: group.id }, answer: { not: null } } }),
    ]);

    view.stats.answered = answered;
    if (giving) {
      const receiver = giving.receiver;
      view.match = {
        receiver: {
          name: receiver.user.name,
          initials: initials(receiver.user.name),
          tone: members.find((m) => m.id === receiver.id)?.tone ?? 0,
          riddle: receiver.riddle,
          emojiClue: receiver.emojiClue,
          pleaseNo: receiver.pleaseNo,
        },
        giftReady: me.giftReadyAt !== null,
        question: giving.question ? { text: giving.question.question, answer: giving.question.answer } : null,
      } satisfies MyMatch;
    }
    if (receiving?.question) {
      view.santaQuestion = { id: receiving.question.id, text: receiving.question.question, answer: receiving.question.answer };
    }
  }

  if (group.stage === "REVEALED") {
    view.chain = await loadChain(group.id, members);
  }

  return view;
}

async function loadMyWishes(groupId: string, myId: string, memberIds: string[]): Promise<MyWishes> {
  const [mine, exclusions] = await Promise.all([
    db.groupMember.findUniqueOrThrow({
      where: { id: myId },
      select: { riddle: true, emojiClue: true, pleaseNo: true, submittedAt: true },
    }),
    db.exclusion.findMany({ where: { groupId }, select: { memberId: true, excludedMemberId: true } }),
  ]);

  const myBlocks = exclusions.filter((e) => e.memberId === myId).map((e) => e.excludedMemberId);
  const otherBlocks: Block[] = exclusions.filter((e) => e.memberId !== myId).map((e) => [e.memberId, e.excludedMemberId]);
  const current: Block[] = [...otherBlocks, ...myBlocks.map((id) => [myId, id] as Block)];

  // Which extra block would leave no fair draw? Only worth checking while you can still add one.
  const unsafeBlockIds =
    myBlocks.length >= RULES.maxBlocks
      ? []
      : memberIds.filter(
          (id) => id !== myId && !myBlocks.includes(id) && !checkFeasibility(memberIds, [...current, [myId, id]]).ok,
        );

  return {
    riddle: mine.riddle,
    emojiClue: mine.emojiClue,
    pleaseNo: mine.pleaseNo,
    submitted: mine.submittedAt !== null,
    blockedMemberIds: myBlocks,
    unsafeBlockIds,
  };
}

/** The reveal, ordered as one walk around each loop: A → B → C → … */
async function loadChain(groupId: string, members: MemberView[]): Promise<ChainLink[]> {
  const matches = await db.match.findMany({ where: { groupId }, select: { giverId: true, receiverId: true } });
  const byId = new Map(members.map((m) => [m.id, m]));
  const next = new Map(matches.map((m) => [m.giverId, m.receiverId]));
  const start = members.find((m) => m.isMe)?.id ?? matches[0]?.giverId;

  const ordered: ChainLink[] = [];
  const seen = new Set<string>();
  const walk = (from: string) => {
    for (let giver = from; !seen.has(giver) && next.has(giver); giver = next.get(giver)!) {
      seen.add(giver);
      const g = byId.get(giver);
      const r = byId.get(next.get(giver)!);
      if (g && r) {
        ordered.push({
          giver: { name: g.name, initials: g.initials, tone: g.tone, isMe: g.isMe },
          receiver: { name: r.name, initials: r.initials, tone: r.tone },
        });
      }
    }
  };
  if (start) walk(start);
  for (const m of matches) walk(m.giverId);
  return ordered;
}

/**
 * A cheap fingerprint of everything other players can change in a group: stage, budget, deadline
 * (including whether it has passed), who has joined, verified, submitted or marked their gift ready,
 * and questions asked or answered. The group page polls it and refreshes only when it changes.
 * One round trip, one pass over the group's members and matches.
 */
export async function getGroupVersion(code: string): Promise<string | null> {
  const rows = await db.$queryRaw<{ version: string }[]>`
    select concat_ws('|',
      g.stage, g."budgetMin", g."budgetMax", g.name, g."formsCloseAt", g."formsCloseAt" <= now(),
      (select concat_ws(',', count(*), count(u."emailVerifiedAt"), count(m."submittedAt"), count(m."giftReadyAt"), max(m."joinedAt"))
         from "GroupMember" m join "User" u on u.id = m."userId" where m."groupId" = g.id),
      (select concat_ws(',', count(q.id), count(q.answer))
         from "Match" x left join "AnonymousQA" q on q."matchId" = x.id where x."groupId" = g.id)
    ) as version
    from "Group" g where g.code = ${code}`;
  return rows[0]?.version ?? null;
}

export async function getGroupIdByCode(code: string) {
  const group = await db.group.findUnique({ where: { code }, select: { id: true } });
  return group?.id ?? null;
}
