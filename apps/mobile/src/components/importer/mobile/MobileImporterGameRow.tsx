import { useTranslation } from "@repo/locales";
import {
  cn,
  formatImporterPlaytime,
  formatRelativeTime,
  getCoverUrl,
  getSizedImageUrl,
  ImageSize,
  type ImporterItem,
  type ImporterRowStatus,
} from "@repo/ui";
import {
  IconAlertCircle,
  IconCheck,
  IconCircleCheck,
  IconClock,
  IconLoader2,
  IconPhoto,
} from "@tabler/icons-react";

interface Props {
  item: ImporterItem;
  selected: boolean;
  rowState: ImporterRowStatus;
  onToggle: (gameId: number) => void;
}

/**
 * 44×58 @2x cover from the IGDB CDN. Non-IGDB URLs come back from
 * `getSizedImageUrl` as a placeholder string, so they fall back to the raw
 * cover instead of rendering broken text as a src.
 */
function getRowCoverUrl(item: ImporterItem): string | undefined {
  const rawCoverUrl = getCoverUrl(item.game);
  if (!rawCoverUrl) return undefined;

  const sizedCoverUrl = getSizedImageUrl(rawCoverUrl, ImageSize.COVER_SMALL_2X);
  if (!sizedCoverUrl || !/^https?:/i.test(sizedCoverUrl)) return rawCoverUrl;

  return sizedCoverUrl;
}

/**
 * One row of the mobile importer queue (Figma `Importer Mobile / Game row`).
 * The whole 70px row is the touch target while the game can still be
 * selected; rows that are already in the library or being imported are
 * non-interactive and drop the checkbox slot.
 */
export function MobileImporterGameRow({
  item,
  selected,
  rowState,
  onToggle,
}: Props) {
  const { t, i18n } = useTranslation();

  // Keep the explicit session pill visible after the post-import refetch flips
  // `isInLibrary` to true, until the user continues to a fresh browsing pass.
  const isImportedNow = rowState === "imported";
  const inLibrary = item.isInLibrary && !isImportedNow;
  const interactive =
    !item.isInLibrary &&
    rowState !== "queued" &&
    rowState !== "importing" &&
    rowState !== "imported";
  const active = selected || rowState === "importing";

  const hours = formatImporterPlaytime(item.playtimeMinutes, t);
  const relativeTime = formatRelativeTime(item.lastPlayedAt, i18n.language);
  const playedLower = relativeTime
    ? t("importer.redesign.row.playedAgoLower", { time: relativeTime })
    : null;
  const meta =
    hours && playedLower ? `${hours} · ${playedLower}` : (hours ?? playedLower);

  const coverUrl = getRowCoverUrl(item);

  const rightStatus =
    rowState === "queued" ? (
      <span className="flex shrink-0 items-center gap-1">
        <IconClock size={14} className="shrink-0 text-dimmed-1" />
        <span className="whitespace-nowrap text-[12px] text-dimmed-1">
          {t("importer.redesign.row.queued")}
        </span>
      </span>
    ) : rowState === "importing" ? (
      <span className="flex shrink-0 items-center gap-1">
        <IconLoader2
          size={14}
          className="shrink-0 animate-spin text-brand"
          aria-hidden
        />
        <span className="whitespace-nowrap text-[12px] font-medium text-brand">
          {t("importer.redesign.row.importing")}
        </span>
      </span>
    ) : rowState === "imported" ? (
      <span
        className="flex shrink-0 items-center gap-1 rounded-full px-2 py-[2px]"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-status-success-text) 8%, var(--gn-paper-0))",
        }}
      >
        <IconCircleCheck
          size={12}
          className="shrink-0 text-status-success-text"
        />
        <span className="whitespace-nowrap text-[12px] font-medium text-status-success-text">
          {t("importer.redesign.row.importedMobile")}
        </span>
      </span>
    ) : rowState === "failed" ? (
      <span
        className="flex shrink-0 items-center gap-1 rounded-full px-2 py-[2px]"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-status-danger-text) 8%, var(--gn-paper-0))",
        }}
      >
        <IconAlertCircle
          size={12}
          className="shrink-0 text-status-danger-text"
        />
        <span className="whitespace-nowrap text-[12px] font-medium text-status-danger-text">
          {t("importer.redesign.row.failed")}
        </span>
      </span>
    ) : inLibrary ? (
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-panel-raised px-2 py-[2px]">
        <IconCircleCheck size={12} className="shrink-0 text-chalk" />
        <span className="whitespace-nowrap text-[12px] font-medium text-chalk">
          {t("importer.redesign.row.inLibraryMobile")}
        </span>
      </span>
    ) : null;

  const content = (
    <>
      <span className="flex size-[24px] shrink-0 items-center justify-center">
        {interactive ? (
          <span
            aria-hidden
            className={cn(
              "flex size-4 items-center justify-center rounded-[4px]",
              selected
                ? "bg-brand text-brand-filled-text"
                : "border border-solid border-line-strong bg-nav-canvas",
            )}
          >
            {selected ? <IconCheck size={12} stroke={2.5} /> : null}
          </span>
        ) : null}
      </span>

      <span
        className={cn(
          "flex h-[58px] w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-panel-raised",
          inLibrary && "opacity-[0.55]",
        )}
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={item.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <IconPhoto size={18} className="text-dimmed-1" aria-hidden />
        )}
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span
          className={cn(
            "truncate text-[15px] font-medium leading-[20px]",
            inLibrary ? "text-subtle" : "text-chalk",
          )}
        >
          {item.name}
        </span>
        {meta ? (
          <span className="truncate text-[12px] font-normal leading-[16px] text-dimmed-1">
            {meta}
          </span>
        ) : null}
      </span>

      {rightStatus}
    </>
  );

  const className = cn(
    "flex h-[70px] w-full items-center gap-3 rounded-[8px] p-[6px] text-left",
    active ? "bg-nav-accent-subtle" : "bg-transparent",
  );

  if (!interactive) {
    return (
      <div
        className={className}
        data-testid={`importer-row-${item.gameId}`}
        data-row-state={rowState}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={className}
      onClick={() => onToggle(item.gameId)}
      aria-pressed={selected}
      data-testid={`importer-row-${item.gameId}`}
      data-row-state={rowState}
    >
      {content}
    </button>
  );
}
