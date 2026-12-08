import { GameFigureImage } from "#@/components/game/figure/GameFigureImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { Game } from "@repo/wrapper/server";
import { ReactNode } from "react";

export interface GameInfoOverviewGamesRowProps {
  title: string;
  games: Game[];
  action?: ReactNode;
  /** `data-slot` of the section, used by the tests. */
  slot: string;
}

/** Cover aspect of the design: 5 columns of ≈222 × 263 px. */
const COVER_RATIO = 222 / 263;

/**
 * "Jogos similares" and relation rows: section title, optional action and a
 * row of equal covers on desktop, a horizontal scroller on mobile.
 */
export function GameInfoOverviewGamesRow({
  title,
  games,
  action,
  slot,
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
        className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-5 lg:overflow-visible"
        data-slot={`${slot}-row`}
      >
        {games.map((game) => (
          <div key={game.id} className="w-[140px] shrink-0 lg:w-auto">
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
