import { GameFigureImage } from "#@/components/game/figure/GameFigureImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { Game } from "@repo/wrapper/server";
import { cn } from "#@/util";
import { ReactNode } from "react";

export interface GameInfoOverviewGamesRowProps {
  title: string;
  games: Game[];
  action?: ReactNode;
  /** `data-slot` of the section, used by the tests. */
  slot: string;
  /** Extra classes per cover, e.g. to hide previews past the row's columns. */
  getItemClassName?: (index: number) => string | undefined;
}

/**
 * IGDB covers are 264 × 354 (3:4). The design's 222 × 263 frame is wider than
 * that, which clipped the bottom of every cover (titles, logos), so the row
 * keeps the covers' own proportion.
 */
const COVER_RATIO = 264 / 354;

/**
 * Wide screens get more, smaller columns (5 → 7 from 1920 px → 8 from
 * 2560 px) so the covers keep roughly the design's size instead of growing
 * with the container.
 *
 * "Jogos similares" and relation rows: section title, optional action and a
 * row of equal covers on desktop, a horizontal scroller on mobile.
 */
export function GameInfoOverviewGamesRow({
  title,
  games,
  action,
  slot,
  getItemClassName,
}: GameInfoOverviewGamesRowProps) {
  if (games.length === 0) return null;

  return (
    <section className="flex w-full flex-col gap-3 lg:gap-4" data-slot={slot}>
      <header className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-[16px] leading-snug font-semibold text-foreground">
          {title}
        </h2>
        {action != undefined && <div className="shrink-0">{action}</div>}
      </header>
      <div
        className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-5 lg:overflow-visible 2xl:grid-cols-7 3xl:grid-cols-8"
        data-slot={`${slot}-row`}
      >
        {games.map((game, index) => (
          <div
            key={game.id}
            className={cn(
              "w-[140px] shrink-0 lg:w-auto",
              getItemClassName?.(index),
            )}
          >
            <GameFigureImage
              game={game}
              ratio={COVER_RATIO}
              imageSize={ImageSize.COVER_BIG_2X}
              imageProps={{
                radius: undefined,
                className:
                  "h-auto max-h-full w-full [--image-radius:8px] lg:[--image-radius:4px]",
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
