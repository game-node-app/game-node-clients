import { useRelatedGames } from "#@/components/game/hooks/useRelatedGames";
import { GameInfoOverviewGamesRow } from "#@/components/game/info/overview/GameInfoOverviewGamesRow";
import { useNearViewport } from "#@/components/general/hooks/useNearViewport";
import {
  getRelatedGamesForRelations,
  type GameRelatedRelation,
} from "#@/components/game/info/overview/getRelatedGamesForRelations";
import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { useState } from "react";

/** Similar covers the desktop grid shows before "See more". */
const SIMILAR_GAMES_PREVIEW = 5;
/** Preview on wide screens, matching the row's columns (7 from 2xl, 8 from 3xl). */
const SIMILAR_GAMES_PREVIEW_2XL = 7;
const SIMILAR_GAMES_PREVIEW_3XL = 8;

/**
 * Hides collapsed desktop grid previews past the columns the current
 * breakpoint shows. The mobile horizontal carousel always shows every cover,
 * so the classes only kick in from `lg` (the grid breakpoint) up.
 */
function getPreviewItemClassName(index: number) {
  if (index >= SIMILAR_GAMES_PREVIEW_3XL) return "lg:hidden";
  if (index >= SIMILAR_GAMES_PREVIEW_2XL) return "lg:hidden 3xl:block";
  if (index >= SIMILAR_GAMES_PREVIEW) return "lg:hidden 2xl:block";
  return undefined;
}

const RELATED_ROWS = [
  {
    titleKey: "game.extra.otherVersions",
    relations: ["remasters", "remakes", "expandedGames"],
  },
  { titleKey: "game.extra.remakeOf", relations: ["remakeOf"] },
  { titleKey: "game.extra.remasterOf", relations: ["remasterOf"] },
  { titleKey: "game.extra.expandedGameOf", relations: ["expandedGameOf"] },
  { titleKey: "game.extra.expansionOf", relations: ["expansionOf"] },
  { titleKey: "game.extra.expansions", relations: ["expansions"] },
  { titleKey: "game.extra.dlcOf", relations: ["dlcOf"] },
  { titleKey: "game.extra.dlcs", relations: ["dlcs"] },
] as const satisfies readonly {
  titleKey: string;
  relations: readonly GameRelatedRelation[];
}[];

export interface GameInfoOverviewRelatedProps {
  gameId: number;
}

/**
 * Full-width footer of the overview: similar games (every cover in the mobile
 * carousel, 5-column preview expandable on the desktop grid) and every other
 * relation the game has (other versions, remakes, DLCs…), each rendered with
 * the same row style and only when it has games.
 */
export function GameInfoOverviewRelated({
  gameId,
}: GameInfoOverviewRelatedProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  // Footer of the page: its relations are only read once it is about to be
  // seen, not with the first paint of the overview.
  const { ref: sectionRef, isNearViewport } = useNearViewport<HTMLDivElement>({
    rootMargin: "400px",
  });
  const related = useRelatedGames(gameId, { enabled: isNearViewport }).data;

  const similarGames = related?.similarGames ?? [];

  return (
    <div ref={sectionRef} className="flex w-full flex-col gap-4">
      <GameInfoOverviewGamesRow
        slot="overview-similar-games"
        title={t("game.extra.similarGames")}
        games={similarGames}
        getItemClassName={expanded ? undefined : getPreviewItemClassName}
        action={
          similarGames.length > SIMILAR_GAMES_PREVIEW ? (
            <button
              type="button"
              onClick={() => setExpanded((current) => !current)}
              className={cn(
                // The mobile carousel shows every cover, so only the desktop
                // grid needs expand/collapse.
                "hidden text-[13px] font-medium text-brand lg:inline",
                // Nothing left to expand when the wide preview already shows all.
                !expanded &&
                  similarGames.length <= SIMILAR_GAMES_PREVIEW_2XL &&
                  "2xl:hidden",
                !expanded &&
                  similarGames.length <= SIMILAR_GAMES_PREVIEW_3XL &&
                  "3xl:hidden",
              )}
            >
              {expanded
                ? t("game.page.overview.seeLess")
                : t("game.page.overview.seeMore")}
            </button>
          ) : undefined
        }
      />
      {RELATED_ROWS.map((row) => {
        const games = getRelatedGamesForRelations(related, row.relations);
        if (games.length === 0) return null;

        return (
          <GameInfoOverviewGamesRow
            key={row.titleKey}
            slot={`overview-related-${row.relations.join("-")}`}
            title={t(row.titleKey)}
            games={games}
          />
        );
      })}
    </div>
  );
}
