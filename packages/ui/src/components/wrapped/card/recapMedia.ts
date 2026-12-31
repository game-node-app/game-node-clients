import type { RecapCardFormat } from "#@/components/wrapped/card/recapCardFormats";

/** The templates a photo or clip can be the background of. */
export type RecapMediaTemplate =
  | "poster"
  | "dash"
  | "bento"
  | "aura"
  | "magazine"
  | "trading"
  | "podiumWide"
  | "magazineWide"
  | "desktop"
  | "battle"
  | "versus"
  | "tradingWide"
  | "leaderboardWide"
  | "mosaicWide"
  | "receipt"
  | "leaderboard"
  | "mosaic"
  | "summary"
  | "post"
  | "postRanking"
  | "postHero"
  | "postPodium"
  | "postStats";

export interface RecapMediaRect {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

/**
 * Area of each template that its background media (a photo or a clip) fills,
 * in card pixels. It is where the blurred cover art is drawn when there is no
 * media, and where the video export draws the clip, so the card and the
 * encoder share one definition.
 */
export const RECAP_MEDIA_RECTS: Record<RecapMediaTemplate, RecapMediaRect> = {
  poster: { x: 0, y: 0, width: 1080, height: 1300, radius: 0 },
  dash: { x: 0, y: 0, width: 1080, height: 1250, radius: 0 },
  // The top game tile of the bento grid.
  bento: { x: 48, y: 155, width: 984, height: 620, radius: 40 },
  // The whole card: the glow is drawn over it.
  aura: { x: 0, y: 0, width: 1080, height: 1920, radius: 0 },
  receipt: { x: 0, y: 0, width: 1080, height: 1920, radius: 0 },
  leaderboard: { x: 0, y: 0, width: 1080, height: 1920, radius: 0 },
  mosaic: { x: 0, y: 0, width: 1080, height: 1920, radius: 0 },
  magazine: { x: 0, y: 0, width: 1080, height: 1920, radius: 0 },
  // Story areas; the other formats are in `getRecapMediaRect`.
  desktop: { x: 196, y: 152, width: 850, height: 424, radius: 0 },
  battle: { x: 0, y: 0, width: 1080, height: 1920, radius: 0 },
  versus: { x: 0, y: 0, width: 1080, height: 1920, radius: 0 },
  trading: { x: 0, y: 0, width: 1080, height: 1920, radius: 0 },
  podiumWide: { x: 0, y: 0, width: 1600, height: 900, radius: 0 },
  magazineWide: { x: 0, y: 0, width: 1600, height: 900, radius: 0 },
  tradingWide: { x: 0, y: 0, width: 1600, height: 900, radius: 0 },
  leaderboardWide: { x: 0, y: 0, width: 1600, height: 900, radius: 0 },
  mosaicWide: { x: 0, y: 0, width: 1600, height: 900, radius: 0 },
  summary: { x: 0, y: 0, width: 1600, height: 900, radius: 0 },
  post: { x: 0, y: 0, width: 1200, height: 1350, radius: 0 },
  postRanking: { x: 0, y: 0, width: 1200, height: 1350, radius: 0 },
  postHero: { x: 0, y: 0, width: 1200, height: 1350, radius: 0 },
  postPodium: { x: 0, y: 0, width: 1200, height: 1350, radius: 0 },
  postStats: { x: 0, y: 0, width: 1200, height: 1350, radius: 0 },
};

/**
 * Whether the media fades into the card's ground at the bottom (the ones that
 * hang from the top of the card) or is darkened evenly (a tile or the whole
 * card).
 */
export const RECAP_MEDIA_FADES: Record<RecapMediaTemplate, boolean> = {
  poster: true,
  dash: true,
  bento: false,
  aura: false,
  magazine: false,
  desktop: false,
  battle: false,
  versus: false,
  trading: false,
  podiumWide: false,
  magazineWide: false,
  tradingWide: false,
  leaderboardWide: false,
  mosaicWide: false,
  receipt: false,
  leaderboard: false,
  mosaic: false,
  summary: false,
  post: false,
  postRanking: false,
  postHero: false,
  postPodium: false,
  postStats: false,
};

const FORMAT_RECTS: Partial<
  Record<RecapMediaTemplate, Partial<Record<RecapCardFormat, RecapMediaRect>>>
> = {
  desktop: {
    feed: { x: 190, y: 132, width: 610, height: 262, radius: 0 },
    post: { x: 190, y: 140, width: 976, height: 300, radius: 0 },
  },
  battle: {
    feed: { x: 0, y: 0, width: 1600, height: 900, radius: 0 },
    post: { x: 0, y: 0, width: 1200, height: 1350, radius: 0 },
  },
  versus: {
    feed: { x: 0, y: 0, width: 1600, height: 900, radius: 0 },
    post: { x: 0, y: 0, width: 1200, height: 1350, radius: 0 },
  },
};

/** The media area of a template that is drawn in more than one format. */
export function getRecapMediaRect(
  template: RecapMediaTemplate,
  format?: RecapCardFormat,
): RecapMediaRect {
  return (
    (format && FORMAT_RECTS[template]?.[format]) ?? RECAP_MEDIA_RECTS[template]
  );
}
