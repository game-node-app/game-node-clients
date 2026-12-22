import { formatPlaytime } from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCustomization } from "#@/components/wrapped/card/recapCustomization";

/*
 * With the hours hidden, the games count takes the hero's place and the
 * playtime of each game is left out.
 */

/** The card's hero figure: `hoursText`, or the number of games. */
export function getRecapHero(
  hoursText: string,
  games: number,
  custom?: RecapCustomization,
): string {
  return custom?.hideHours ? `${games}` : hoursText;
}

/** Key of the line under the hero; both take a `count` of games. */
export function getRecapPlayedKey(custom?: RecapCustomization) {
  return custom?.hideHours
    ? "mobile.wrapped.card.gamesUnit"
    : "mobile.wrapped.card.playedAcross";
}

/** A game's playtime, empty when the hours are hidden. */
export function formatRecapPlaytime(
  seconds: number,
  custom?: RecapCustomization,
): string {
  return custom?.hideHours ? "" : formatPlaytime(seconds);
}
