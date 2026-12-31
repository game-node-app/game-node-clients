import type { CSSProperties } from "react";

/** Type, color and outline helpers of the RPG and Versus cards. */

/** Low-resolution letters of an old console. */
export const bitType = (size: number, color: string): CSSProperties => ({
  fontFamily: "'Recap Bit', monospace",
  fontSize: size,
  lineHeight: 0.86,
  color,
});

/** Slanted heavy letters of a fighting game. */
export const fightType = (size: number, color: string): CSSProperties => ({
  fontFamily: "'Recap Fight', sans-serif",
  fontSize: size,
  fontWeight: 900,
  lineHeight: 0.9,
  color,
  whiteSpace: "nowrap",
});

/**
 * Size that keeps `text` on one line of `width`, never above `max`. `em` is
 * how wide the typeface's average character is.
 */
export function fitLine(
  text: string,
  width: number,
  max: number,
  em: number,
): number {
  return Math.min(max, Math.floor(width / (em * Math.max(1, text.length))));
}

/** Mixes two `#RRGGBB` colors; `share` (0 to 1) is how much of `to` goes in. */
export function mixInk(from: string, to: string, share: number): string {
  const channel = (color: string, start: number) =>
    parseInt(color.slice(start, start + 2), 16);

  return `#${[1, 3, 5]
    .map((start) =>
      Math.round(
        channel(from, start) * (1 - share) + channel(to, start) * share,
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * An outline around text as a `text-shadow` value. Text strokes grow inwards
 * where `paint-order` is not supported, and a shadow never does.
 */
export function outlineShadow(
  size: number,
  color: string,
  x: number = 0,
  y: number = 0,
): string {
  const steps = Math.max(12, Math.round(size * 2.5));
  return Array.from({ length: steps }, (_, index) => {
    const angle = (index / steps) * Math.PI * 2;
    const left = (Math.cos(angle) * size + x).toFixed(1);
    const top = (Math.sin(angle) * size + y).toFixed(1);
    return `${left}px ${top}px 0 ${color}`;
  }).join(", ");
}
