import { AwardsGameCover } from "#@/components/awards/shared/AwardsGameCover";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { cn } from "#@/util";
import type { Game } from "@repo/wrapper/server";

export interface EventCardCoversProps {
  /**
   * Hydrated games, already in display order. Entries that did not resolve are
   * skipped, so a failed game read degrades to fewer covers (or none).
   */
  games: Array<Game | null | undefined>;
  max?: number;
  /** Spreads the covers across the full width, side by side (mobile card). */
  stretch?: boolean;
  className?: string;
}

/**
 * Cover strip of the event cards (frame `5444:2410`): the games the card is
 * about, overlapped so four of them fit in the narrow layouts. Inside the
 * compact Awards art column (below 160 px) the same covers become a 2x2
 * mosaic instead of a strip, so they are always visible.
 */
export function EventCardCovers({
  games,
  max = 4,
  stretch = false,
  className,
}: EventCardCoversProps) {
  const visibleGames = games
    .filter((game): game is Game => game != null)
    .slice(0, max);

  if (visibleGames.length === 0) {
    return null;
  }

  return (
    <div
      data-testid={"event-card-covers"}
      style={
        stretch
          ? {
              gridTemplateColumns: `repeat(${visibleGames.length}, minmax(0, 1fr))`,
            }
          : undefined
      }
      className={cn(
        "w-full",
        stretch
          ? "grid gap-2"
          : "grid grid-cols-2 gap-2 @[160px]:flex @[160px]:items-end @[160px]:-space-x-6",
        className,
      )}
    >
      {visibleGames.map((game, index) => (
        <div
          key={game.id}
          style={{ zIndex: visibleGames.length - index }}
          className={cn(
            "aspect-[3/4] overflow-hidden rounded-md border-2 border-paper-1 shadow-lg",
            stretch ? "w-full" : "w-full shrink-0 @[160px]:w-16",
            index > 0 &&
              "shadow-[0_8px_24px_color-mix(in_srgb,var(--gn-scrim)_40%,transparent)]",
          )}
        >
          <AwardsGameCover
            game={game}
            size={ImageSize.COVER_SMALL}
            className={"h-full"}
          />
        </div>
      ))}
    </div>
  );
}
