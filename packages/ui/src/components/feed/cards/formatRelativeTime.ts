const MINUTE_SECONDS = 60;
const HOUR_SECONDS = 60 * MINUTE_SECONDS;
const DAY_SECONDS = 24 * HOUR_SECONDS;
const MONTH_SECONDS = 30 * DAY_SECONDS;
const YEAR_SECONDS = 365 * DAY_SECONDS;

/**
 * Localized relative time (`agora`, `há 2 horas`, `há 10 dias`).
 * Days are kept until 30 days so 7-30 day old items never show "0 months".
 */
export function formatFeedRelativeTime(
  dateISO: string,
  language: string,
): string {
  const timestamp = new Date(dateISO).getTime();
  if (!Number.isFinite(timestamp)) return "";

  const diffSeconds = Math.round((timestamp - Date.now()) / 1000);
  const absolute = Math.abs(diffSeconds);
  const formatter = new Intl.RelativeTimeFormat(language, {
    numeric: "auto",
  });

  if (absolute < MINUTE_SECONDS) return formatter.format(diffSeconds, "second");
  if (absolute < HOUR_SECONDS)
    return formatter.format(Math.round(diffSeconds / MINUTE_SECONDS), "minute");
  if (absolute < DAY_SECONDS)
    return formatter.format(Math.round(diffSeconds / HOUR_SECONDS), "hour");
  if (absolute < MONTH_SECONDS)
    return formatter.format(Math.round(diffSeconds / DAY_SECONDS), "day");
  if (absolute < YEAR_SECONDS)
    return formatter.format(Math.round(diffSeconds / MONTH_SECONDS), "month");

  return formatter.format(Math.round(diffSeconds / YEAR_SECONDS), "year");
}
