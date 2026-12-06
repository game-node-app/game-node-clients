import {
  getCoverUrl,
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util";
import {
  formatImporterPlaytime,
  formatRelativeTime,
} from "#@/components/importer/util/importerFormat";
import type { ImporterItem } from "#@/components/importer/hooks/useImporterController";
import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconClock,
  IconDeviceGamepad2,
  IconLoader2,
} from "@tabler/icons-react";
import type { KeyboardEvent } from "react";
import { ImporterCheckbox } from "./ImporterCheckbox";

export type ImporterWebRowStatus =
  | "default"
  | "inLibrary"
  | "queued"
  | "importing"
  | "imported"
  | "failed";

export interface ImporterWebGameRowProps {
  item: ImporterItem;
  status: ImporterWebRowStatus;
  selected: boolean;
  showPlaytimeColumn: boolean;
  onToggle: (gameId: number) => void;
}

/**
 * One row of the Web importer queue (Figma `Importer Web / Game row`).
 * Rows that can be imported are clickable and expose a checkbox; rows that are
 * already in the library or are being imported keep the alignment slot but no
 * interaction.
 */
const ImporterWebGameRow = ({
  item,
  status,
  selected,
  showPlaytimeColumn,
  onToggle,
}: ImporterWebGameRowProps) => {
  const { t, i18n } = useTranslation();

  const canSelect = status === "default" || status === "failed";
  const isHighlighted = selected || status === "importing";

  const coverUrl =
    getSizedImageUrl(getCoverUrl(item.game), ImageSize.COVER_SMALL) ??
    getCoverUrl(item.game);

  const playtime = formatImporterPlaytime(item.playtimeMinutes, t);
  const relativeLastPlayed = formatRelativeTime(
    item.lastPlayedAt,
    i18n.language,
  );

  const titleTone =
    status === "default" && !selected
      ? "text-chalk"
      : status === "inLibrary" || status === "queued"
        ? "text-chalk"
        : "text-foreground";

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!canSelect || event.target !== event.currentTarget) return;
    if (event.key !== "Enter" && event.key !== " ") return;

    event.preventDefault();
    onToggle(item.gameId);
  }

  return (
    <div
      role={canSelect ? "button" : undefined}
      tabIndex={canSelect ? 0 : undefined}
      aria-pressed={canSelect ? selected : undefined}
      aria-label={canSelect ? item.name : undefined}
      onClick={canSelect ? () => onToggle(item.gameId) : undefined}
      onKeyDown={canSelect ? handleKeyDown : undefined}
      className={cn(
        "flex h-[52px] w-full items-center gap-3 rounded-[6px] px-3 transition-colors",
        isHighlighted && "bg-nav-accent-subtle",
        canSelect && "cursor-pointer",
        canSelect && !isHighlighted && "hover:bg-panel-raised/50",
      )}
      data-state={status}
    >
      {canSelect ? (
        <ImporterCheckbox
          state={selected ? "checked" : "unchecked"}
          aria-label={item.name}
          className={"shrink-0"}
          onClick={(event) => {
            event.stopPropagation();
            onToggle(item.gameId);
          }}
        />
      ) : (
        <div className={"size-4 shrink-0"} />
      )}

      <div
        className={cn(
          "h-[48px] w-[36px] shrink-0 overflow-hidden rounded-[3px] bg-paper-1",
          status === "inLibrary" && "opacity-[0.55]",
        )}
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={item.name}
            loading="lazy"
            decoding="async"
            className={"h-full w-full object-cover"}
          />
        ) : (
          <div
            className={
              "flex h-full w-full items-center justify-center bg-paper-1"
            }
          >
            <IconDeviceGamepad2 size={16} className={"text-dimmed-1"} />
          </div>
        )}
      </div>

      <div className={"flex min-w-0 flex-1 flex-col gap-[2px]"}>
        <span
          className={cn(
            "truncate text-[14px] font-medium leading-[16px]",
            titleTone,
          )}
        >
          {item.name}
        </span>
        {relativeLastPlayed != null && (
          <span
            className={
              "truncate text-[12px] font-normal leading-[14px] text-dimmed-1"
            }
          >
            {t("importer.redesign.row.playedAgo", { time: relativeLastPlayed })}
          </span>
        )}
      </div>

      {showPlaytimeColumn && (
        <div
          className={"flex w-[120px] shrink-0 items-center gap-[6px]"}
          data-slot="importer-web-playtime"
        >
          {item.playtimeMinutes != null && (
            <>
              <IconClock size={14} className={"shrink-0 text-dimmed-1"} />
              <span className={"whitespace-nowrap text-[13px] text-chalk"}>
                {playtime}
              </span>
            </>
          )}
        </div>
      )}

      <div className={"flex w-[148px] shrink-0 items-center"}>
        {status === "inLibrary" && (
          <span
            className={
              "flex items-center gap-1 rounded-full bg-panel-raised px-2 py-[2px]"
            }
          >
            <IconCircleCheck size={12} className={"shrink-0 text-chalk"} />
            <span
              className={
                "whitespace-nowrap text-[12px] font-medium text-chalk"
              }
            >
              {t("importer.redesign.row.inLibraryWeb")}
            </span>
          </span>
        )}

        {status === "queued" && (
          <span className={"flex items-center gap-[6px]"}>
            <IconClock size={14} className={"shrink-0 text-dimmed-1"} />
            <span className={"whitespace-nowrap text-[13px] text-dimmed-1"}>
              {t("importer.redesign.row.queued")}
            </span>
          </span>
        )}

        {status === "importing" && (
          <span className={"flex items-center gap-[6px]"}>
            <IconLoader2
              size={14}
              className={"shrink-0 animate-spin text-brand"}
            />
            <span
              className={"whitespace-nowrap text-[13px] font-medium text-brand"}
            >
              {t("importer.redesign.row.importing")}
            </span>
          </span>
        )}

        {status === "imported" && (
          <span
            className={"flex items-center gap-1 rounded-full px-2 py-[2px]"}
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--gn-status-success-text) 8%, var(--gn-paper-0))",
            }}
          >
            <IconCircleCheck
              size={12}
              className={"shrink-0 text-status-success-text"}
            />
            <span
              className={
                "whitespace-nowrap text-[12px] font-medium text-status-success-text"
              }
            >
              {t("importer.redesign.row.importedWeb")}
            </span>
          </span>
        )}

        {status === "failed" && (
          <span
            className={"flex items-center gap-1 rounded-full px-2 py-[2px]"}
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--gn-status-danger-text) 8%, var(--gn-paper-0))",
            }}
          >
            <IconAlertTriangle
              size={12}
              className={"shrink-0 text-status-danger-text"}
            />
            <span
              className={
                "whitespace-nowrap text-[12px] font-medium text-status-danger-text"
              }
            >
              {t("importer.redesign.row.failed")}
            </span>
          </span>
        )}
      </div>
    </div>
  );
};

export { ImporterWebGameRow };
