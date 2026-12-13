import { type CSSProperties, useMemo } from "react";
import { cn } from "#@/util";
import {
  ONBOARDING_COVER_WALL,
  ONBOARDING_MARQUEE_CYCLE_MS,
  ONBOARDING_MARQUEE_REFERENCE_CYCLE_PX,
} from "../constants";
import type { OnboardingCover, OnboardingCoverWallDirection } from "../types";
import classes from "./CoverWall.module.css";

export interface CoverWallProps {
  covers: OnboardingCover[];
  /** `columns` is the wide mural, `rows` the compact one. */
  direction: OnboardingCoverWallDirection;
  className?: string;
}

type WallTile = OnboardingCover | null;

function splitIntoTracks(covers: OnboardingCover[], trackCount: number) {
  const tracks: OnboardingCover[][] = Array.from(
    { length: trackCount },
    () => [],
  );

  covers.forEach((cover, index) => {
    tracks[index % trackCount].push(cover);
  });

  return tracks;
}

/**
 * The living mural: cover tiles looping forever in three vertical columns (or
 * two horizontal rows on compact). Each track repeats its contents and
 * translates exactly one copy, so the loop is seamless; the duration keeps the
 * 18s per 795px speed from the motion spec. Decorative only, images lazy.
 * Tracks are padded with skeleton tiles when there are not enough covers.
 */
export function CoverWall({ covers, direction, className }: CoverWallProps) {
  const isColumns = direction === "columns";
  const geometry = isColumns
    ? ONBOARDING_COVER_WALL.columns
    : ONBOARDING_COVER_WALL.rows;
  const copies = ONBOARDING_COVER_WALL.copies;

  const tracks = useMemo(() => {
    const buckets = splitIntoTracks(covers, geometry.tracks);

    return buckets.map((bucket, trackIndex) => {
      const base: WallTile[] = [...bucket];

      while (base.length < geometry.minTilesPerTrack) base.push(null);

      const tiles: WallTile[] = [];

      for (let copy = 0; copy < copies; copy += 1) {
        for (const tile of base) tiles.push(tile);
      }

      const cyclePx =
        base.length * (isColumns ? geometry.tileHeight : geometry.tileWidth) +
        base.length * geometry.gap;
      const durationMs =
        (cyclePx / ONBOARDING_MARQUEE_REFERENCE_CYCLE_PX) *
        ONBOARDING_MARQUEE_CYCLE_MS;

      return {
        key: trackIndex,
        tiles,
        // Alternate directions: up/down/up on columns, left/right on rows.
        reverse: trackIndex % 2 === 1,
        style: {
          "--cw-duration": `${Math.round(durationMs)}ms`,
        } as CSSProperties,
      };
    });
  }, [covers, geometry, copies, isColumns]);

  const wallStyle = {
    "--cw-tile-width": `${geometry.tileWidth}px`,
    "--cw-tile-height": `${geometry.tileHeight}px`,
    "--cw-gap": `${geometry.gap}px`,
    "--cw-copies": copies,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      className={cn(
        classes.wall,
        isColumns ? classes.columns : classes.rows,
        className,
      )}
      style={wallStyle}
    >
      {tracks.map((track) => (
        <div
          key={track.key}
          className={cn(classes.track, track.reverse && classes.reverse)}
          style={track.style}
        >
          {track.tiles.map((tile, index) =>
            tile ? (
              <div
                key={`${track.key}-${index}-${tile.id}`}
                className={classes.tile}
              >
                <img
                  alt=""
                  className={classes.cover}
                  src={tile.url}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </div>
            ) : (
              <div
                key={`${track.key}-skeleton-${index}`}
                className={cn(classes.tile, classes.skeleton)}
              />
            ),
          )}
        </div>
      ))}
    </div>
  );
}
