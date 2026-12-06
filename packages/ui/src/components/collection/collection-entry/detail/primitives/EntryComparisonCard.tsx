import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { formatLibraryDate } from "#@/components/library/util/formatLibraryEntry";
import type { EntryRecordEntry } from "./EntryRecordFields";

export interface EntryComparisonCardProps {
  /** Name of the library owner (the other side of "Você e …"). */
  ownerName: string;
  /** Owner entry; `null`/`undefined` renders "—" in the entry-derived rows. */
  ownerEntry?: EntryRecordEntry | null;
  /** Viewer entry; `null`/`undefined` renders "—". */
  viewerEntry?: EntryRecordEntry | null;
  ownerPlaytimeSeconds?: number | null;
  viewerPlaytimeSeconds?: number | null;
  ownerRating?: number | null;
  viewerRating?: number | null;
  /**
   * Mobile `M9′` section layout: title outside, tighter card and only the
   * Tempo / Plataformas / Começou / Concluiu rows.
   */
  compact?: boolean;
  onEditOwnRecord: () => void;
  hasOwnEntry: boolean;
  className?: string;
}

interface ComparisonRow {
  key: string;
  label: string;
  owner?: string;
  viewer?: string;
}

/**
 * Figma `W8′ Card · Você e Ana` / `M9′ Seção · Você e Ana`: the owner and the
 * viewer side by side for rating, playtime, platforms and dates, with the CTA
 * to edit (or add) the viewer's own record.
 */
export function EntryComparisonCard({
  ownerName,
  ownerEntry,
  viewerEntry,
  ownerPlaytimeSeconds,
  viewerPlaytimeSeconds,
  ownerRating,
  viewerRating,
  compact = false,
  onEditOwnRecord,
  hasOwnEntry,
  className,
}: EntryComparisonCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";

  const formatHours = (seconds?: number | null) =>
    seconds == null
      ? undefined
      : t("library.cover.hours", {
          hours: new Intl.NumberFormat(locale, {
            maximumFractionDigits: 0,
          }).format(Math.max(0, Math.round(seconds / 3600))),
        });
  const formatRating = (rating?: number | null) =>
    rating == null
      ? undefined
      : new Intl.NumberFormat(locale, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }).format(rating);
  const formatPlatforms = (entry?: EntryRecordEntry | null) =>
    entry?.ownedPlatforms
      .map((platform) => platform.abbreviation || platform.name)
      .filter((value) => value.length > 0)
      .join(", ") || undefined;
  const formatCollections = (entry?: EntryRecordEntry | null) =>
    entry?.collections.map((collection) => collection.name).join(", ") ||
    undefined;
  const formatDate = (value?: string | null) =>
    formatLibraryDate(value, locale);

  const rows: ComparisonRow[] = [
    ...(!compact
      ? [
          {
            key: "rating",
            label: t("library.entryPage.comparison.rating"),
            owner: formatRating(ownerRating),
            viewer: formatRating(viewerRating),
          },
        ]
      : []),
    {
      key: "playtime",
      label: t("library.entryPage.comparison.playtime"),
      owner: formatHours(ownerPlaytimeSeconds),
      viewer: formatHours(viewerPlaytimeSeconds),
    },
    {
      key: "platforms",
      label: t("library.entryPage.comparison.platforms"),
      owner: formatPlatforms(ownerEntry),
      viewer: formatPlatforms(viewerEntry),
    },
    {
      key: "started",
      label: t("library.entryPage.comparison.started"),
      owner: formatDate(ownerEntry?.startedAt),
      viewer: formatDate(viewerEntry?.startedAt),
    },
    {
      key: "finished",
      label: t("library.entryPage.comparison.finished"),
      owner: formatDate(ownerEntry?.finishedAt),
      viewer: formatDate(viewerEntry?.finishedAt),
    },
    ...(!compact
      ? [
          {
            key: "collections",
            label: t("library.entryPage.comparison.collections"),
            owner: formatCollections(ownerEntry),
            viewer: formatCollections(viewerEntry),
          },
        ]
      : []),
  ];

  const header = (
    <>
      <div className="flex w-full items-center gap-3 py-[9px] text-[13px]">
        <span className="w-[92px] shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 font-semibold text-nav-muted">
          {ownerName}
        </span>
        <span className="min-w-0 flex-1 font-semibold text-nav-muted">
          {t("library.entryPage.comparison.you")}
        </span>
      </div>
      {rows.map((row) => (
        <div
          key={row.key}
          className="flex w-full items-center gap-3 border-t border-nav-border py-[9px] text-[13px]"
        >
          <span className="w-[92px] shrink-0 text-dimmed-1">{row.label}</span>
          <span
            className={cn(
              "min-w-0 flex-1 font-medium",
              row.owner ? "text-nav-text" : "text-dimmed-1",
            )}
          >
            {row.owner ?? "—"}
          </span>
          <span
            className={cn(
              "min-w-0 flex-1 font-medium",
              row.viewer ? "text-nav-text" : "text-dimmed-1",
            )}
          >
            {row.viewer ?? "—"}
          </span>
        </div>
      ))}
    </>
  );

  const action = (
    <button
      type="button"
      onClick={onEditOwnRecord}
      className="flex h-9 w-full items-center justify-center rounded-[4px] border border-nav-border bg-nav-raised px-4 text-[14px] font-medium text-nav-text transition-colors hover:bg-nav-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      data-slot="entry-comparison-action"
    >
      {hasOwnEntry
        ? t("library.entryPage.comparison.editMine")
        : t("library.entryPage.comparison.addToMine")}
    </button>
  );

  const title = t("library.entryPage.comparison.title", {
    username: ownerName,
  });

  if (compact) {
    return (
      <section
        className={cn("flex w-full flex-col gap-2", className)}
        data-slot="entry-comparison-card"
      >
        <p className="text-[15px] font-semibold text-nav-text">{title}</p>
        <div className="flex w-full flex-col rounded-[12px] border border-nav-border bg-nav-surface p-3.5">
          {header}
          {action}
        </div>
      </section>
    );
  }

  return (
    <section
      className={cn(
        "flex w-full flex-col gap-4 rounded-[16px] border border-nav-border bg-nav-surface p-5",
        className,
      )}
      data-slot="entry-comparison-card"
    >
      <p className="text-[16px] font-semibold text-nav-text">{title}</p>
      <div className="flex w-full flex-col">{header}</div>
      {action}
    </section>
  );
}
