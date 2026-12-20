import { describe, expect, it } from "vitest";
import { addMemberSchema, answerSchema, questionSchema, wishesSchema } from "./validation";

const text = (n: number) => "a".repeat(n);
const wishes = (riddle: string) => ({ groupId: "g", riddle, emojiClue: [], pleaseNo: [], blockedMemberIds: [], lock: false });

describe("long text limits", () => {
  it("takes a 1000-character riddle, question and answer", () => {
    expect(wishesSchema.safeParse(wishes(text(1000))).success).toBe(true);
    expect(questionSchema.safeParse({ groupId: "g", text: text(1000) }).success).toBe(true);
    expect(answerSchema.safeParse({ groupId: "g", text: text(1000) }).success).toBe(true);
  });
  it("refuses 1001 characters", () => {
    expect(wishesSchema.safeParse(wishes(text(1001))).success).toBe(false);
    expect(questionSchema.safeParse({ groupId: "g", text: text(1001) }).success).toBe(false);
    expect(answerSchema.safeParse({ groupId: "g", text: text(1001) }).success).toBe(false);
  });
});

describe("adding a player", () => {
  it("normalises the email", () => {
    expect(addMemberSchema.parse({ groupId: "g", name: " Sam ", email: " Sam@Example.COM " })).toEqual({ groupId: "g", name: "Sam", email: "sam@example.com" });
  });
  it("needs a name and a real email", () => {
    expect(addMemberSchema.safeParse({ groupId: "g", name: "", email: "sam@example.com" }).error?.issues[0]?.message).toBe("Enter their name");
    expect(addMemberSchema.safeParse({ groupId: "g", name: "Sam", email: "nope" }).success).toBe(false);
  });
});
