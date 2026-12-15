import dayjs from "dayjs";
import { UserConnectionDto, UserPlaytime } from "@repo/wrapper/server";
import { HOME_V5_SOURCE_CONNECTION } from "./heroSync";

export type HomeV5StoreLabelKey =
  | "home.v5.hero.stores.steam"
  | "home.v5.hero.stores.playstation"
  | "home.v5.hero.stores.xbox"
  | "home.v5.hero.stores.epicGames"
  | "home.v5.hero.stores.gog"
  | "home.v5.hero.stores.nintendo"
  | "home.v5.hero.stores.amazonGames"
  | "home.v5.hero.stores.retroAchievements";

const STORE_LABEL_KEYS: Record<UserConnectionDto.type, HomeV5StoreLabelKey> = {
  [UserConnectionDto.type.STEAM]: "home.v5.hero.stores.steam",
  [UserConnectionDto.type.PSN]: "home.v5.hero.stores.playstation",
  [UserConnectionDto.type.XBOX]: "home.v5.hero.stores.xbox",
  [UserConnectionDto.type.EPICGAMES]: "home.v5.hero.stores.epicGames",
  [UserConnectionDto.type.GOG]: "home.v5.hero.stores.gog",
  [UserConnectionDto.type.NINTENDO]: "home.v5.hero.stores.nintendo",
  [UserConnectionDto.type.AMAZONGAMES]: "home.v5.hero.stores.amazonGames",
  [UserConnectionDto.type.RETROACHIEVEMENTS]:
    "home.v5.hero.stores.retroAchievements",
};

/** Translation key of the store name shown by the sync and suggestion copy. */
export function getHomeV5StoreLabelKey(
  type: UserConnectionDto.type,
): HomeV5StoreLabelKey {
  return STORE_LABEL_KEYS[type];
}

/** Store that can sync the given playtime source, if any. */
export function getHomeV5SourceStore(
  source: UserPlaytime.source | undefined,
): UserConnectionDto.type | undefined {
  return source ? HOME_V5_SOURCE_CONNECTION[source] : undefined;
}

/** Locale used by `Intl`/dayjs for the Home copy. */
export function getHomeV5Locale(language: string | undefined): string {
  return language?.toLowerCase().startsWith("pt") ? "pt-BR" : "en";
}

export type HomeV5RelativeTime =
  | { kind: "now" }
  | { kind: "minutes"; count: number }
  | { kind: "hours"; count: number }
  | { kind: "days"; count: number };

/**
 * Short relative time of the sync line ("há 2 h" / "2 h ago"). It is split so
 * the caller translates it; values below a minute mean "now".
 */
export function getHomeV5RelativeTime(
  value: string | null | undefined,
  now: Date = new Date(),
): HomeV5RelativeTime | undefined {
  if (!value) return undefined;
  const date = dayjs(value);
  if (!date.isValid()) return undefined;

  const minutes = Math.max(
    0,
    Math.floor(now.getTime() - date.valueOf()) / 60000,
  );
  if (minutes < 1) return { kind: "now" };
  if (minutes < 60) return { kind: "minutes", count: Math.floor(minutes) };

  const hours = minutes / 60;
  if (hours < 24) return { kind: "hours", count: Math.floor(hours) };

  return { kind: "days", count: Math.floor(hours / 24) };
}

export type HomeV5LastPlayed =
  | { kind: "today" }
  | { kind: "yesterday" }
  | { kind: "daysAgo"; count: number };

function startOfDay(value: dayjs.Dayjs): number {
  return value.startOf("day").valueOf();
}

/**
 * "jogou hoje/ontem/há N dias". Calendar days, so a session at 23:50 reads
 * "today" the next morning only if it was actually the previous day.
 */
export function getHomeV5LastPlayed(
  value: string | null | undefined,
  now: Date = new Date(),
): HomeV5LastPlayed | undefined {
  if (!value) return undefined;
  const date = dayjs(value);
  if (!date.isValid()) return undefined;

  const days = Math.round(
    (startOfDay(dayjs(now)) - startOfDay(date)) / (24 * 60 * 60 * 1000),
  );
  if (days <= 0) return { kind: "today" };
  if (days === 1) return { kind: "yesterday" };
  return { kind: "daysAgo", count: days };
}

/** Long month name of "Na sua estante desde março". */
export function formatHomeV5Month(
  value: string | null | undefined,
  language: string | undefined,
): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return new Intl.DateTimeFormat(getHomeV5Locale(language), {
    month: "long",
  }).format(date);
}

/** Calendar date of "Suas horas pararam de atualizar em 9 de dezembro". */
export function formatHomeV5ShortDate(
  value: string | null | undefined,
  language: string | undefined,
): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return new Intl.DateTimeFormat(getHomeV5Locale(language), {
    day: "numeric",
    month: "long",
  }).format(date);
}
