/**
 * Native export sizes of the recap card, in pixels. Templates lay themselves
 * out in these units, so the exported image never depends on the screen.
 */
export const RECAP_CARD_FORMATS = {
  story: { width: 1080, height: 1920 },
  feed: { width: 1600, height: 900 },
  /** 8:9, how X shows each of two images of a post. */
  post: { width: 1200, height: 1350 },
} as const;

export type RecapCardFormat = keyof typeof RECAP_CARD_FORMATS;

/** The formats of the game share card, which has no post layout. */
export const SHARE_CARD_FORMATS = ["story", "feed"] as const;

export type ShareCardFormat = (typeof SHARE_CARD_FORMATS)[number];

/** Tallest the preview gets, so a Story card does not push the options off screen. */
export const RECAP_PREVIEW_MAX_HEIGHT = 720;

/**
 * Tallest preview of the wide layouts: the window height minus header, title,
 * the stage's label row and format switch, and paddings, so the card fills the
 * preview area on large screens; never below the default.
 */
export const getRecapPreviewMaxHeight = (viewportHeight: number) =>
  Math.max(RECAP_PREVIEW_MAX_HEIGHT, viewportHeight - 300);

/**
 * CSS box with the size `RecapCardPreview` ends up with, without measuring
 * anything. Placeholders use it so the loaded card does not move the page.
 */
export function getRecapPreviewBox(format: RecapCardFormat, maxHeight: number) {
  const { width, height } = RECAP_CARD_FORMATS[format];

  return {
    width: `min(100%, ${Math.min(width, (maxHeight * width) / height)}px)`,
    aspectRatio: `${width} / ${height}`,
  };
}

/**
 * Scale that fits the native card in the preview container: never above 1,
 * never wider than the container and never taller than the preview limit.
 * It is 0 until the container is measured, so the native-size card never takes
 * part in the page layout.
 */
export function getRecapPreviewScale(
  containerWidth: number,
  format: RecapCardFormat,
  maxHeight: number = RECAP_PREVIEW_MAX_HEIGHT,
): number {
  const size = RECAP_CARD_FORMATS[format];
  if (!(containerWidth > 0)) return 0;

  return Math.min(1, containerWidth / size.width, maxHeight / size.height);
}
