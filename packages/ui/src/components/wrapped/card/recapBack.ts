import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import { formatRecapPlaytime } from "#@/components/wrapped/card/recapHours";
import type { RecapMediaTemplate } from "#@/components/wrapped/card/recapMedia";

/** Covers a back side holds in every format. */
export const RECAP_BACK_LIMIT = 12;

export interface RecapBackProps extends RecapCardProps {
  template: RecapMediaTemplate;
  gameIds: number[];
}

/**
 * The games of a back side with their time in the period, which is empty when
 * the hours are hidden or the server is older and does not send it.
 */
export function getRecapBackEntries({
  summary,
  games,
  custom,
  gameIds,
}: RecapBackProps) {
  return gameIds.map((gameId) => {
    const played = summary.playedGames?.find((item) => item.gameId === gameId);
    return {
      gameId,
      game: games.find((item) => item.id === gameId),
      time: played
        ? formatRecapPlaytime(played.totalPlaytimeSeconds, custom)
        : "",
    };
  });
}
