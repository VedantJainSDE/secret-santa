"use server";

import { runAction } from "@/server/action";
import { createDummies, deleteDummies, fillDummyWishes, signInAs } from "@/server/dev/dummies";

// Local-only testing actions for /dev. Each helper refuses to run outside `next dev`.

const players = (n: number) => `${n} dummy ${n === 1 ? "player" : "players"}`;

export async function createDummiesAction(input: { count: number; groupCode?: string }) {
  return runAction(() => createDummies(Number(input.count), input.groupCode || undefined), {
    message: (n) => `Added ${players(n)}${input.groupCode ? ` to ${input.groupCode.toUpperCase()}` : ""}.`,
  });
}

export async function fillDummyWishesAction(input: { groupId: string }) {
  return runAction(() => fillDummyWishes(input.groupId), {
    message: (n) => (n ? `Locked in wishes for ${players(n)}.` : "Every dummy has already submitted."),
  });
}

export async function signInAsAction(input: { userId: string }) {
  return runAction(() => signInAs(input.userId), { message: (name) => `Signed in as ${name}.` });
}

export async function deleteDummiesAction() {
  return runAction(deleteDummies, {
    message: ({ users, groups }) => `Deleted ${players(users)} and ${groups} of their groups.`,
  });
}
