import { pickBackdropImage } from "#@/components/wrapped/card/recapBackdropImages";
import { formatHours } from "#@/components/wrapped/card/recapCardTheme";
import { getRecapHero } from "#@/components/wrapped/card/recapHours";
import {
  getRankedGames,
  type RecapCardProps,
} from "#@/components/wrapped/card/recapCardTypes";
import {
  getBackdropBlur,
  getBackdropOpacity,
  getRecapAccent,
  getRecapExtraStat,
  pickBackdropGame,
  RECAP_BACKDROP_BLUR,
  RECAP_BACKDROP_OPACITY,
} from "#@/components/wrapped/card/recapCustomization";
import type { RecapMediaTemplate } from "#@/components/wrapped/card/recapMedia";
import { getPlatformShortName } from "#@/components/wrapped/util/recapPlatform";
import { getShortGenreName } from "#@/components/wrapped/util/wrappedPersonality";

/** Everything a template derives from its props before laying itself out. */
export function getRecapCardData(
  { summary, figures, games, custom }: RecapCardProps,
  template: RecapMediaTemplate,
) {
  const ranked = getRankedGames(summary, games);
  const backdropGame = pickBackdropGame(ranked, custom);
  const extra = getRecapExtraStat(summary, custom);

  return {
    ranked,
    top: ranked[0],
    accent: getRecapAccent(custom),
    art: {
      game: backdropGame,
      imageUrl: pickBackdropImage(backdropGame, custom),
      opacity: getBackdropOpacity(RECAP_BACKDROP_OPACITY[template], custom),
      blur: getBackdropBlur(RECAP_BACKDROP_BLUR[template], custom),
    },
    /** The optional figure, left out when there is nothing to brag about. */
    extra: Number(extra.value) > 0 ? extra : undefined,
    hours: getRecapHero(
      `${formatHours(figures.hours)}h`,
      figures.games,
      custom,
    ),
    /** The windows of the drawn cards only have room for the short name. */
    genre:
      summary.topGenre &&
      (template === "desktop" || template === "battle" || template === "versus")
        ? getShortGenreName(summary.topGenre.name).split("/")[0]!.trim()
        : summary.topGenre?.name || "-",
    platform: getPlatformShortName(summary.topPlatform?.name) ?? "-",
    change: custom?.showComparison ? figures.changePercent : null,
  };
}

/** "▲ 28%" for the opt-in comparison, where a chip does not fit the layout. */
export function formatRecapTrend(percent: number): string {
  const arrow = percent > 0 ? "▲" : percent < 0 ? "▼" : "–";
  return `${arrow} ${Math.abs(percent)}%`;
}
