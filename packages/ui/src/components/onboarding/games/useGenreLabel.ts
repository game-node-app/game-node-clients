import { useTranslation } from "@repo/locales";

/** IGDB's fixed genre names, which the catalogue only serves in English. */
const GENRE_LABEL_KEYS = {
  "Point-and-click": "onboarding.games.genres.pointAndClick",
  Fighting: "onboarding.games.genres.fighting",
  Shooter: "onboarding.games.genres.shooter",
  Music: "onboarding.games.genres.music",
  Platform: "onboarding.games.genres.platform",
  Puzzle: "onboarding.games.genres.puzzle",
  Racing: "onboarding.games.genres.racing",
  "Real Time Strategy (RTS)": "onboarding.games.genres.rts",
  "Role-playing (RPG)": "onboarding.games.genres.rpg",
  Simulator: "onboarding.games.genres.simulator",
  Sport: "onboarding.games.genres.sport",
  Strategy: "onboarding.games.genres.strategy",
  "Turn-based strategy (TBS)": "onboarding.games.genres.tbs",
  Tactical: "onboarding.games.genres.tactical",
  "Hack and slash/Beat 'em up": "onboarding.games.genres.hackAndSlash",
  "Quiz/Trivia": "onboarding.games.genres.quiz",
  Pinball: "onboarding.games.genres.pinball",
  Adventure: "onboarding.games.genres.adventure",
  Indie: "onboarding.games.genres.indie",
  Arcade: "onboarding.games.genres.arcade",
  "Visual Novel": "onboarding.games.genres.visualNovel",
  "Card & Board Game": "onboarding.games.genres.cardAndBoard",
  MOBA: "onboarding.games.genres.moba",
} as const;

function isKnownGenre(genre: string): genre is keyof typeof GENRE_LABEL_KEYS {
  return Object.hasOwn(GENRE_LABEL_KEYS, genre);
}

/** Short, localized name of a catalogue genre; unknown genres stay as served. */
export function useGenreLabel() {
  const { t } = useTranslation();

  return (genre: string): string =>
    isKnownGenre(genre) ? t(GENRE_LABEL_KEYS[genre]) : genre;
}
