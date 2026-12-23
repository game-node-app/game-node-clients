export const NODE_DASH_MAX_TEXT = 250;
export const NODE_DASH_WIDTH = 1080;
export const NODE_DASH_HEIGHT = 1350;

/** The craft categories of The Game Awards. */
export const NODE_DASH_CRITERIA = [
  "direction",
  "narrative",
  "art",
  "music",
  "audio",
] as const;

export type NodeDashCriterion = (typeof NODE_DASH_CRITERIA)[number];

export interface NodeDashDraft {
  game: { id: number; name: string; coverUrl?: string | null } | null;
  text: string;
  /** `null` until chosen; the other scores are optional. */
  score: number | null;
  /** 0 or absent leaves the criterion off the card. */
  criteria: Partial<Record<NodeDashCriterion, number>>;
}

/** What fills the card behind the review. */
export type NodeDashBackground =
  /** An official image of the game; `url: null` takes the first one. */
  | { kind: "art"; url: string | null }
  | { kind: "photo"; src: string | null }
  | { kind: "video"; file: File | null; url: string | null };

export type NodeDashBackgroundKind = NodeDashBackground["kind"];

export const EMPTY_NODE_DASH_DRAFT: NodeDashDraft = {
  game: null,
  text: "",
  score: null,
  criteria: {},
};

export const DEFAULT_NODE_DASH_BACKGROUND: NodeDashBackground = {
  kind: "art",
  url: null,
};

/** Line breaks would push the card's content off its fixed height. */
export const normalizeNodeDashText = (text: string) =>
  text.replace(/\s+/g, " ").trim();

export const isNodeDashReady = (draft: NodeDashDraft) =>
  draft.game != null &&
  draft.score != null &&
  normalizeNodeDashText(draft.text).length > 0;
