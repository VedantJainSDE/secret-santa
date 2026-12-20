/** Game rules shared by the server and the UI. */
export const RULES = {
  minPlayers: 3,
  maxPlayers: 100,
  maxBlocks: 3,
  emojiClueLength: 3,
  riddleMaxLength: 1000,
  pleaseNoMax: 8,
  pleaseNoMaxLength: 32,
  questionMaxLength: 1000,
  answerMaxLength: 1000,
} as const;

export const OTP = {
  length: 6,
  ttlMinutes: 10,
  maxAttempts: 5,
  resendCooldownSeconds: 60,
  maxPerHour: 5,
} as const;

export const SESSION = {
  cookieName: "ss_session",
  /** "Remember this device": ten years. */
  maxAgeSeconds: 10 * 365 * 24 * 60 * 60,
} as const;

/** Options for "Wishlists close after", in hours. */
export const CLOSE_AFTER_OPTIONS = [
  { hours: 24, label: "24h" },
  { hours: 48, label: "48h" },
  { hours: 72, label: "72h" },
  { hours: 168, label: "7d" },
] as const;

export const DEFAULT_CLOSE_AFTER_HOURS = 48;

export const EMOJI_PALETTE = [
  "☕", "📖", "🧦", "🎨", "🎧", "🌿", "🍫", "🧩", "🎮", "🕯️", "🧣", "🎵", "🍵", "🌲",
] as const;

export const PLEASE_NO_PRESETS = [
  "No mugs", "No candles", "No sweets", "No perfume", "No socks", "No alcohol", "No gift cards",
] as const;
