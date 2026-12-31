import { createContext, useContext, type CSSProperties } from "react";

/** How the user framed the picture behind the card. */
export interface RecapArtFrame {
  /** Point of the picture kept in view, from 0 (left, top) to 1. */
  x: number;
  y: number;
  /** From 1 (fills the area) to `RECAP_ART_ZOOM_MAX`. */
  zoom: number;
}

export const DEFAULT_RECAP_ART_FRAME: RecapArtFrame = {
  x: 0.5,
  y: 0.5,
  zoom: 1,
};

export const RECAP_ART_ZOOM_MAX = 2;

/** Provided around a card; `null` keeps the centered picture. */
export const RecapArtFrameContext = createContext<RecapArtFrame | null>(null);

/** Keeps a value in range, so a drag cannot push the picture off its area. */
export function clampRecapArt(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Styles that frame an `object-fit: cover` image. The zoom scales from the
 * focus point, and the clip keeps the scaled image inside its own box.
 */
export function getRecapArtFrameStyle(
  frame: RecapArtFrame | null,
): CSSProperties | undefined {
  if (!frame) return undefined;

  const { x, y, zoom } = frame;
  const position = `${x * 100}% ${y * 100}%`;
  const hidden = 1 - 1 / zoom;
  const inset = [y, 1 - x, 1 - y, x]
    .map((share) => `${share * hidden * 100}%`)
    .join(" ");

  return {
    objectPosition: position,
    ...(zoom > 1 && {
      transform: `scale(${zoom})`,
      transformOrigin: position,
      clipPath: `inset(${inset})`,
    }),
  };
}

export function useRecapArtFrameStyle(): CSSProperties | undefined {
  return getRecapArtFrameStyle(useContext(RecapArtFrameContext));
}
