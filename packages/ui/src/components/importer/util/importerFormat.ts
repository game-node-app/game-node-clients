import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import type { TFunction } from "i18next";
import { ImporterBatchImportRequestDto } from "@repo/wrapper/server";
import "dayjs/locale/pt-br";

dayjs.extend(relativeTime);

export const IMPORTER_VALID_SOURCES = [
  "steam",
  "psn",
  "xbox",
  "epicgames",
  "nintendo",
  "gog",
  "amazongames",
] as const;

export type ImporterSource = (typeof IMPORTER_VALID_SOURCES)[number];

export type ImporterOrderBy = "playtime" | "lastPlayed" | "name";

export type ImporterRowStatus =
  | "idle"
  | "queued"
  | "importing"
  | "imported"
  | "failed";

type ImporterErrorLike = {
  status?: unknown;
  message?: unknown;
  body?: { errorCode?: unknown } | null;
};

/**
 * A private library is a final answer: the source refused to expose the
 * profile, so retrying won't help. The current API reports it as a
 * `LIBRARY_PRIVATE` error code on a 400 response; older payloads only carried
 * a message mentioning "private", which stays supported for compatibility.
 */
export function isPrivateLibraryError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;

  const candidate = err as ImporterErrorLike;

  if (candidate.body?.errorCode === "LIBRARY_PRIVATE") {
    return true;
  }

  return (
    candidate.status === 400 &&
    typeof candidate.message === "string" &&
    /private/i.test(candidate.message)
  );
}

/**
 * Where the user turns their library public on the source. Null when the
 * provider has no mapped privacy page.
 */
export function getProviderPrivacyUrl(
  source: string,
  sourceUserId?: string | null,
): string | null {
  switch (source) {
    case "steam":
      return sourceUserId
        ? `https://steamcommunity.com/profiles/${encodeURIComponent(sourceUserId)}/edit/settings`
        : "https://steamcommunity.com/my/edit/settings";
    case "psn":
      return "https://www.playstation.com/acct/privacy";
    case "xbox":
      return "https://account.xbox.com/settings";
    default:
      return null;
  }
}

/**
 * Human playtime for an importer row. Zero/unknown returns null so the UI can
 * omit the column, and anything below an hour is shown as "< 1 h".
 */
export function formatImporterPlaytime(
  minutes: number | null | undefined,
  t: TFunction,
): string | null {
  if (minutes == null) return null;

  if (minutes > 0 && minutes < 60) {
    return t("importer.redesign.row.lessThanOneHour");
  }

  return t("importer.redesign.row.hours", {
    count: Math.round(minutes / 60),
  });
}

/**
 * Relative last-played label in the app's language ("2 days ago" /
 * "há 2 dias"). Invalid dates return null instead of DayJS' "Invalid Date".
 */
export function formatRelativeTime(
  isoDate: string | null | undefined,
  language?: string,
): string | null {
  if (isoDate == null) return null;

  const parsed = dayjs(isoDate);
  if (!parsed.isValid()) return null;

  const isPortuguese = (language ?? "en").toLowerCase().startsWith("pt");

  return parsed.locale(isPortuguese ? "pt-br" : "en").fromNow();
}

/** Case- and accent-insensitive form used by the importer queue search. */
function normalizeImporterSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Splits the typed query into terms; every term must appear in a game name for
 * it to match, so word order and extra words do not hide a result.
 */
export function getImporterSearchTerms(query: string): string[] {
  return normalizeImporterSearchText(query).split(/\s+/).filter(Boolean);
}

export function matchesImporterSearch(
  name: string,
  terms: readonly string[],
): boolean {
  if (terms.length === 0) return true;

  const normalizedName = normalizeImporterSearchText(name);

  return terms.every((term) => normalizedName.includes(term));
}

export interface ImporterStatusOption {
  value: ImporterBatchImportRequestDto.status;
  label: string;
}

export function getImporterStatusOptions(t: TFunction): ImporterStatusOption[] {
  return [
    {
      value: ImporterBatchImportRequestDto.status.PLANNED,
      label: t("collectionEntry.statuses.planned"),
    },
    {
      value: ImporterBatchImportRequestDto.status.PLAYING,
      label: t("collectionEntry.statuses.playing"),
    },
    {
      value: ImporterBatchImportRequestDto.status.FINISHED,
      label: t("collectionEntry.statuses.finished"),
    },
    {
      value: ImporterBatchImportRequestDto.status.ONGOING,
      label: t("collectionEntry.statuses.ongoing"),
    },
    {
      value: ImporterBatchImportRequestDto.status.DROPPED,
      label: t("collectionEntry.statuses.dropped"),
    },
  ];
}
