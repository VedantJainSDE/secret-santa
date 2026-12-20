"use server";

import { z } from "zod";
import { parse, requireUser, runAction } from "@/server/action";
import * as groups from "@/server/groups/commands";
import {
  addMemberSchema,
  answerSchema,
  createGroupSchema,
  groupCodeSchema,
  groupIdSchema,
  questionSchema,
  releaseFormsSchema,
  updateBudgetSchema,
  wishesSchema,
} from "@/lib/validation";

export async function createGroupAction(input: { name: string; budgetMin: number | string; budgetMax: number | string }) {
  return runAction(async () => {
    const user = await requireUser();
    return groups.createGroup(user.id, parse(createGroupSchema, input));
  });
}

export async function joinGroupAction(input: { code: string }) {
  return runAction(async () => {
    const user = await requireUser();
    return groups.joinGroup(user.id, parse(groupCodeSchema, input.code));
  });
}

export async function updateBudgetAction(input: { groupId: string; budgetMin: number | string; budgetMax: number | string }) {
  return runAction(async () => {
    const user = await requireUser();
    const { groupId, ...budget } = parse(updateBudgetSchema, input);
    await groups.updateBudget(user.id, groupId, budget);
  }, { message: "Budget updated." });
}

export async function addMemberAction(input: { groupId: string; name: string; email: string }) {
  return runAction(async () => {
    const user = await requireUser();
    const { groupId, ...person } = parse(addMemberSchema, input);
    return groups.addMember(user.id, groupId, person);
  }, { message: ({ name }) => `${name} was added and emailed a link.` });
}

export async function removeMemberAction(input: { groupId: string; memberId: string }) {
  return runAction(async () => {
    const user = await requireUser();
    const { groupId, memberId } = parse(groupIdSchema.extend({ memberId: z.string().min(1) }), input);
    await groups.removeMember(user.id, groupId, memberId);
  }, { message: "Player removed." });
}

export async function releaseFormsAction(input: { groupId: string; closeAfterHours: number }) {
  return runAction(async () => {
    const user = await requireUser();
    const { groupId, closeAfterHours } = parse(releaseFormsSchema, input);
    await groups.releaseForms(user.id, groupId, closeAfterHours);
  }, { message: "Wishlists are open. Everyone's been emailed." });
}

export async function saveWishesAction(input: z.input<typeof wishesSchema>) {
  return runAction(async () => {
    const user = await requireUser();
    const data = parse(wishesSchema, input);
    await groups.saveWishes(user.id, data);
    return { locked: data.lock };
  });
}

export async function drawNamesAction(input: { groupId: string; relax?: boolean }) {
  return runAction(async () => {
    const user = await requireUser();
    const { groupId } = parse(groupIdSchema, input);
    return groups.drawNames(user.id, groupId, input.relax === true);
  });
}

export async function setGiftReadyAction(input: { groupId: string; ready: boolean }) {
  return runAction(async () => {
    const user = await requireUser();
    const { groupId } = parse(groupIdSchema, input);
    await groups.setGiftReady(user.id, groupId, input.ready === true);
  });
}

export async function askQuestionAction(input: { groupId: string; text: string }) {
  return runAction(async () => {
    const user = await requireUser();
    const { groupId, text } = parse(questionSchema, input);
    await groups.askQuestion(user.id, groupId, text);
  }, { message: "Sent anonymously." });
}

export async function answerQuestionAction(input: { groupId: string; text: string }) {
  return runAction(async () => {
    const user = await requireUser();
    const { groupId, text } = parse(answerSchema, input);
    await groups.answerQuestion(user.id, groupId, text);
  }, { message: "Reply sent anonymously." });
}

export async function revealAllAction(input: { groupId: string }) {
  return runAction(async () => {
    const user = await requireUser();
    await groups.revealAll(user.id, parse(groupIdSchema, input).groupId);
  });
}

/** `leaving`: called from the group's own page, which navigates away instead of re-rendering into a 404. */
export async function deleteGroupAction(input: { groupId: string; leaving?: boolean }) {
  return runAction(async () => {
    const user = await requireUser();
    return groups.deleteGroup(user.id, parse(groupIdSchema, input).groupId);
  }, { message: ({ name }) => `“${name}” was deleted.`, refresh: input.leaving !== true });
}

export async function startNewRoundAction(input: { groupId: string }) {
  return runAction(async () => {
    const user = await requireUser();
    return groups.startNewRound(user.id, parse(groupIdSchema, input).groupId);
  }, { refresh: false });
}

