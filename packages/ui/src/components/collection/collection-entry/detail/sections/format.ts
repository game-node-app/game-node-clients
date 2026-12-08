import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/pt-br";

dayjs.extend(relativeTime);

/** dayjs locale of the UI language (`pt-BR` and `en` are the supported ones). */
export function getEntryDayjsLocale(language: string | undefined): string {
  return language?.toLowerCase().startsWith("pt") ? "pt-br" : "en";
}

/** Relative time used by the sync meta ("2 hours ago" / "há 2 horas"). */
export function formatEntryRelativeTime(
  value: string | undefined,
  language: string | undefined,
): string | undefined {
  if (!value) return undefined;
  const date = dayjs(value);
  if (!date.isValid()) return undefined;
  return date.locale(getEntryDayjsLocale(language)).fromNow();
}

/** Locale rating with one decimal place ("5,0" in pt-BR, "4.0" in en). */
export function formatEntryRating(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

const HTML_ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
};

/** HTML of a review reduced to a single plain-text line for the excerpt. */
export function stripEntryHtml(content: string | null | undefined): string {
  if (!content) return "";
  return content
    .replace(/<[^>]*>/g, " ")
    .replace(
      /&(nbsp|amp|lt|gt|quot|#39|apos);/g,
      (entity) => HTML_ENTITIES[entity] ?? entity,
    )
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Journal dates arrive as `YYYY-MM-DD` (see `JournalPlaylogGroupDto`) or the
 * legacy `DD-MM-YYYY`, which `Date` does not parse reliably. Converts them to
 * an ISO date for formatting.
 */
export function parseEntryJournalDate(
  value: string | null | undefined,
): string | undefined {
  if (!value) return undefined;
  const dayFirst = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  const yearFirst = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  // Local midnight keeps the calendar day in every timezone; a bare
  // `YYYY-MM-DD` is parsed as UTC and shifts a day west of Greenwich.
  const iso = dayFirst
    ? `${dayFirst[3]}-${dayFirst[2]}-${dayFirst[1]}T00:00:00`
    : yearFirst
      ? `${value}T00:00:00`
      : value;
  return dayjs(iso).isValid() ? iso : undefined;
}
