import { describe, expect, it } from "vitest";
import { findEmojis, isEmoji } from "./emoji";
import { wishesSchema } from "./validation";

describe("isEmoji", () => {
  it.each(["🎁", "☕", "🕯️", "👍🏽", "🇮🇳", "👩‍💻", "❤️‍🔥", "1️⃣", "🧑🏾‍🎄"])("accepts %s", (e) => expect(isEmoji(e)).toBe(true));
  it.each(["", "a", "ab", "🎁🎁", "😀 ", "1", "#", "<script>"])("rejects %j", (e) => expect(isEmoji(e)).toBe(false));
});

describe("findEmojis", () => {
  it("pulls emojis out of typed text, keeping multi-part ones whole", () => {
    expect(findEmojis("hi 🎄 and 👩‍💻!")).toEqual(["🎄", "👩‍💻"]);
  });
});

describe("wishes emoji clue", () => {
  const base = { groupId: "g1", riddle: "", pleaseNo: [], blockedMemberIds: [] };
  it("accepts any emoji, not just the palette", () => {
    expect(wishesSchema.safeParse({ ...base, emojiClue: ["🦄", "🇮🇳", "👩‍💻"] }).success).toBe(true);
  });
  it("rejects text and more than three", () => {
    expect(wishesSchema.safeParse({ ...base, emojiClue: ["hello"] }).success).toBe(false);
    expect(wishesSchema.safeParse({ ...base, emojiClue: ["🎁", "🎄", "⛄", "🦌"] }).success).toBe(false);
  });
});
