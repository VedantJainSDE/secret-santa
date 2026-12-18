import "server-only";
import { randomInt } from "node:crypto";

const WORDS = ["XMAS", "SNOW", "GIFT", "STAR", "BELL", "TREE", "DEER", "WRAP", "MINT", "NOEL", "GLOW", "PINE"];

/** A short, readable join code such as XMAS-7722 (120,000 combinations). */
export function generateGroupCode() {
  const word = WORDS[randomInt(WORDS.length)];
  const digits = randomInt(10_000).toString().padStart(4, "0");
  return `${word}-${digits}`;
}
