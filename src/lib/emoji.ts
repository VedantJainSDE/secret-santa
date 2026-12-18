// Recognising "one emoji" for the three-emoji clue, shared by the picker and server validation.
// An emoji can be several code points (👍🏽, 🇮🇳, 👩‍💻, 1️⃣), so we work on grapheme clusters.

/** Unicode's list of recommended emoji (needs the regex `v` flag: Node 20+, modern browsers). */
const RGI = (() => {
  try {
    return new RegExp("^\\p{RGI_Emoji}$", "v");
  } catch {
    return null;
  }
})();

// Fallback for older browsers: a pictograph, flag pair or keycap, with modifiers and ZWJ sequences.
const FALLBACK =
  /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3)(?:[\uFE0F\u20E3]|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic}\uFE0F?)*$/u;

const MAX_LENGTH = 32; // longest real emoji sequences are well under this

/** True when `text` is exactly one emoji. */
export function isEmoji(text: string): boolean {
  if (!text || text.length > MAX_LENGTH) return false;
  return (RGI ?? FALLBACK).test(text);
}

/** Every emoji in `text`, in order (anything else is ignored). */
export function findEmojis(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return [...segmenter.segment(text)].map((s) => s.segment).filter(isEmoji);
}
