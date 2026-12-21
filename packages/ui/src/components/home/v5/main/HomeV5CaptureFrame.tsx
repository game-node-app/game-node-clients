import type { CSSProperties, ReactNode } from "react";
import { cn } from "#@/util";
import classes from "./captures.module.css";

export interface HomeV5CaptureFrameTile {
  id: string;
  node: ReactNode;
}

/** The side the new photos come in from. */
const SIDES = ["top", "bottom", "left", "right"] as const;
export type HomeV5CaptureSide = (typeof SIDES)[number];

/** A side that looks random but is the same on every render of a swap. */
export function pickHomeV5CaptureSide(
  turn: number,
  frame: number,
): HomeV5CaptureSide {
  let hash = Math.imul(turn * 31 + frame + 1, 2654435761);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
  hash ^= hash >>> 13;
  return SIDES[hash >>> 30]!;
}

/** Where the gap goes on the leaving photos: the edge facing the new ones. */
const SEAM: Record<HomeV5CaptureSide, string> = {
  top: "12px 0 0 0",
  bottom: "0 0 12px 0",
  left: "0 0 0 12px",
  right: "0 12px 0 0",
};

export interface HomeV5CaptureFrameProps {
  tiles: HomeV5CaptureFrameTile[];
  /** What the frame showed one swap ago; the same tiles when it did not change. */
  previous: HomeV5CaptureFrameTile[];
  side: HomeV5CaptureSide;
  /** Holds this frame's swap back, so the frames move as a wave. */
  delayMs: number;
  /** Size of the frame inside the mosaic. */
  className: string;
}

/**
 * A fixed place in the captures mosaic. On a swap the new photos grow in from
 * one side while the old ones shrink away against the opposite one.
 */
export function HomeV5CaptureFrame({
  tiles,
  previous,
  side,
  delayMs,
  className,
}: HomeV5CaptureFrameProps) {
  const contentKey = tiles.map((tile) => tile.id).join();
  const previousKey = previous.map((tile) => tile.id).join();
  const swapped = contentKey !== previousKey;
  const newFirst = side === "top" || side === "left";

  const render = (
    key: string,
    content: HomeV5CaptureFrameTile[],
    state?: string,
  ) => (
    <div
      key={key}
      aria-hidden={state === classes.leaving || undefined}
      inert={state === classes.leaving}
      className={cn(classes.slot, state)}
    >
      {content.map((tile) => (
        <div key={tile.id} className={"flex min-h-0 flex-1 basis-0 flex-col"}>
          {tile.node}
        </div>
      ))}
    </div>
  );

  const current = render(
    contentKey,
    tiles,
    swapped ? classes.entering : undefined,
  );
  const old = swapped
    ? render(previousKey, previous, classes.leaving)
    : null;

  return (
    <div
      className={cn(
        "flex overflow-hidden",
        side === "left" || side === "right" ? "flex-row" : "flex-col",
        className,
      )}
      style={
        {
          "--swap-delay": `${delayMs}ms`,
          "--swap-seam": SEAM[side],
        } as CSSProperties
      }
    >
      {newFirst ? [current, old] : [old, current]}
    </div>
  );
}
