import { useTranslation } from "@repo/locales";
import {
  IconCheck,
  IconPlayerPlay,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { useDailyStatusLabel } from "#@/components/daily/result/DailyStatusBadge";
import { formatDailyDate } from "#@/components/daily/util/formatDailyDate";
import {
  formatDailyTime,
  isWordSearchMode,
} from "#@/components/daily/util/wordSearchTime";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

export interface DailyArchiveEntry {
  id: number;
  number: number;
  /** "YYYY-MM-DD". */
  date: string;
  mode: string;
  result?: { status: string; attempts: number };
}

const STATUS_STYLES: Record<string, { className: string; icon: Icon }> = {
  won: {
    className:
      "border-transparent bg-[var(--mantine-color-teal-light)] text-[var(--mantine-color-teal-light-color)]",
    icon: IconCheck,
  },
  lost: {
    className:
      "border-transparent bg-[var(--mantine-color-red-light)] text-[var(--mantine-color-red-light-color)]",
    icon: IconX,
  },
  in_progress: {
    className:
      "border-transparent bg-[var(--mantine-color-yellow-light)] text-[var(--mantine-color-yellow-light-color)]",
    icon: IconPlayerPlay,
  },
};
const NOT_PLAYED = "border-line-strong bg-paper-4 text-foreground";

/** 2023-01-01 was a Sunday, so day N of that week is weekday N - 1. */
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7].map(
  (day) => new Date(Date.UTC(2023, 0, day)),
);

const Month = ({
  month,
  entries,
}: {
  /** "YYYY-MM". */
  month: string;
  entries: DailyArchiveEntry[];
}) => {
  const { i18n } = useTranslation();
  const getStatusLabel = useDailyStatusLabel();
  const locale = i18n.language || "en";
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const byDay = new Map(
    entries.map((entry) => [Number(entry.date.slice(8, 10)), entry]),
  );
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: "narrow",
    timeZone: "UTC",
  });

  return (
    <section className={"rounded-xl border border-line bg-paper-6 p-3 sm:p-4"}>
      <h3 className={"m-0 mb-3 text-base font-bold first-letter:uppercase"}>
        {new Intl.DateTimeFormat(locale, {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(first)}
      </h3>
      <div className={"grid grid-cols-7 gap-1.5 text-center"}>
        {WEEKDAYS.map((day) => (
          <span
            key={day.getTime()}
            aria-hidden
            className={"text-xs font-semibold uppercase text-dimmed"}
          >
            {weekday.format(day)}
          </span>
        ))}
        {Array.from({ length: first.getUTCDay() }, (_, blank) => (
          <span key={`blank-${blank}`} />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1;
          const entry = byDay.get(day);
          if (!entry) {
            return (
              <span
                key={day}
                className={
                  "flex aspect-square items-center justify-center text-sm text-dimmed opacity-60"
                }
              >
                {day}
              </span>
            );
          }

          const style = entry.result && STATUS_STYLES[entry.result.status];
          const StatusIcon = style?.icon;
          const label = `#${entry.number}, ${formatDailyDate(entry.date, locale)}: ${getStatusLabel(entry.mode, entry.result)}`;

          return (
            <Link
              key={day}
              href={`/daily/${entry.mode}?puzzle=${entry.id}`}
              className={
                "block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand-5"
              }
            >
              <span
                title={label}
                aria-label={label}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center gap-0.5 rounded-md border transition-transform hover:scale-105",
                  style?.className ?? NOT_PLAYED,
                )}
              >
                <span className={"text-sm font-bold leading-none"}>{day}</span>
                {StatusIcon && (
                  <span
                    className={
                      "flex items-center gap-0.5 text-[10px] leading-none"
                    }
                  >
                    <StatusIcon size={11} aria-hidden />
                    {entry.result?.status === "won" &&
                      isWordSearchMode(entry.mode) &&
                      formatDailyTime(entry.result.attempts)}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

/** Past puzzles on a calendar, one card per month, newest first. */
const DailyArchiveCalendar = ({
  entries,
}: {
  entries: DailyArchiveEntry[];
}) => {
  const months = new Map<string, DailyArchiveEntry[]>();
  for (const entry of entries) {
    const month = entry.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), entry]);
  }

  return (
    <div
      className={
        "grid w-full max-w-4xl grid-cols-1 items-start gap-4 md:grid-cols-2"
      }
    >
      {[...months].map(([month, monthEntries]) => (
        <Month key={month} month={month} entries={monthEntries} />
      ))}
    </div>
  );
};

export { DailyArchiveCalendar };
