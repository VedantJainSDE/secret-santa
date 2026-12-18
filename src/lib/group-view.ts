/**
 * The shape the group page renders. Built on the server for one viewer, so it
 * only ever contains what that viewer is allowed to see: nobody receives
 * another player's blocks, and matches stay hidden until the reveal.
 */

export type Stage = "LOBBY" | "FORMS" | "MATCHED" | "REVEALED";

export type MemberView = {
  id: string;
  name: string;
  initials: string;
  /** Avatar colour index (join order). */
  tone: number;
  isOrganizer: boolean;
  isMe: boolean;
  verified: boolean;
  joinedAt: string;
  submitted: boolean;
};

export type Wishlist = {
  riddle: string;
  emojiClue: string[];
  pleaseNo: string[];
};

export type MyWishes = Wishlist & {
  submitted: boolean;
  blockedMemberIds: string[];
  /** Members you can't block, because doing so would make a fair draw impossible. */
  unsafeBlockIds: string[];
};

export type MyMatch = {
  receiver: Person & Wishlist;
  giftReady: boolean;
  /** The one anonymous question you (as Santa) asked, and the reply if any. */
  question: { text: string; answer: string | null } | null;
};

export type Person = { name: string; initials: string; tone: number };

export type ChainLink = { giver: Person & { isMe: boolean }; receiver: Person };

export type GroupView = {
  id: string;
  code: string;
  name: string;
  budgetMin: number;
  budgetMax: number;
  currency: string;
  stage: Stage;
  formsCloseAt: string | null;
  viewer: { signedIn: boolean; name: string | null; isMember: boolean; isOrganizer: boolean };
  members: MemberView[];
  stats: { verified: number; submitted: number; giftsReady: number; answered: number };
  wishes: MyWishes | null;
  match: MyMatch | null;
  /** A question your own Santa asked you. */
  santaQuestion: { id: string; text: string; answer: string | null } | null;
  chain: ChainLink[] | null;
};

export type GroupSummary = {
  id: string;
  code: string;
  name: string;
  stage: Stage;
  members: number;
  isOrganizer: boolean;
};
