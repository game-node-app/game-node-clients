import type { MouseEvent, ReactNode } from "react";
import {
  ActionIcon,
  Button,
  Checkbox,
  Loader,
  Progress,
} from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import type { CaptureGameSummaryDto } from "@repo/wrapper/server";
import {
  IconAlertTriangle,
  IconCheck,
  IconCloudUpload,
  IconHelpCircle,
  IconMessage,
  IconPhoto,
  IconWand,
  IconX,
} from "@tabler/icons-react";
import { cn } from "#@/util";
import {
  formatCaptureBytes,
  formatCapturePlaytimeHours,
  getCaptureCropStyle,
} from "../util/captureConstants";
import { CaptureGamePickerPopover } from "./CaptureGamePickerPopover";
import {
  isCaptureItemEditable,
  isCaptureItemSelectable,
  type CaptureGameOption,
  type QueuedCaptureItem,
} from "./captureUploadTypes";

export interface CaptureUploadRowProps {
  item: QueuedCaptureItem;
  active: boolean;
  selected: boolean;
  quickSuggestions?: readonly CaptureGameSummaryDto[];
  onActivate: (localId: string) => void;
  onToggleSelected: (localId: string) => void;
  onRemove: (localId: string) => void;
  onOptimize: (localId: string) => void;
  onChooseGame: (localId: string, game: CaptureGameOption) => void;
  className?: string;
}

interface StatusPill {
  label: string;
  className: string;
  icon: ReactNode;
}

const stopPropagation = (event: MouseEvent) => event.stopPropagation();

/**
 * One row of the W4 upload queue (`Capturas/Linha de envio`): ready, needs
 * game, uploading, oversized and the published/failed aftermath of a batch.
 * The preview button makes it the active photo; the checkbox toggles
 * selection.
 */
export function CaptureUploadRow({
  item,
  active,
  selected,
  quickSuggestions = [],
  onActivate,
  onToggleSelected,
  onRemove,
  onOptimize,
  onChooseGame,
  className,
}: CaptureUploadRowProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();

  const hours = formatCapturePlaytimeHours(item.playtimeMinutes);
  const sizeLabel = formatCaptureBytes(item.file.size, language);
  const loadedLabel = formatCaptureBytes(item.uploadedBytes, language);

  const detectionLabel =
    item.detectionMethod === "steam_filename"
      ? hours != null
        ? t("captures.upload.detectedSteam", { hours })
        : t("captures.upload.detectedSteamNoHours")
      : item.detectionMethod === "title_match"
        ? hours != null
          ? `${t("captures.upload.detectedAuto")} · ${t(
              "captures.common.hoursPlayed",
              { hours },
            )}`
          : t("captures.upload.detectedAuto")
        : null;

  const pill: StatusPill = (() => {
    switch (item.status) {
      case "ready":
        return {
          label: t("captures.upload.statusReady"),
          className: "border-line bg-paper-2 text-status-success-text",
          icon: <IconCheck size={12} aria-hidden />,
        };
      case "uploading":
        return {
          label: `${item.progress}%`,
          className: "border-brand/30 bg-brand/10 text-brand-4",
          icon: <IconCloudUpload size={12} aria-hidden />,
        };
      case "processing":
        return {
          label: t("captures.upload.statusProcessing"),
          className: "border-brand/30 bg-brand/10 text-brand-4",
          icon: <Loader size={10} aria-hidden />,
        };
      case "waiting":
        return {
          label: t("captures.upload.statusWaitingShort"),
          className:
            "border-status-warning-text/40 bg-status-warning-text/10 text-status-warning-text",
          icon: <Loader size={10} aria-hidden />,
        };
      case "published":
        return {
          label: t("captures.edge.itemPublished"),
          className: "border-line bg-paper-2 text-status-success-text",
          icon: <IconCheck size={12} aria-hidden />,
        };
      case "failed":
        return {
          label: t("captures.upload.statusFailed"),
          className:
            "border-status-danger-strong/40 bg-status-danger-strong/10 text-status-danger-text",
          icon: <IconAlertTriangle size={12} aria-hidden />,
        };
      case "too_large":
        return {
          label: sizeLabel,
          className:
            "border-status-danger-strong/40 bg-status-danger-strong/10 text-status-danger-text",
          icon: <IconAlertTriangle size={12} aria-hidden />,
        };
      case "needs_game":
        return {
          label: "?",
          className:
            "border-status-warning-text/40 bg-status-warning-text/10 text-status-warning-text",
          icon: <IconHelpCircle size={12} aria-hidden />,
        };
      case "optimizing":
        return {
          label: t("captures.upload.optimize"),
          className: "border-brand/30 bg-brand/10 text-brand-4",
          icon: <Loader size={10} aria-hidden />,
        };
      case "detecting":
      default:
        return {
          label: t("common.loading"),
          className: "border-line bg-paper-2 text-muted",
          icon: <Loader size={10} aria-hidden />,
        };
    }
  })();

  const toneClassName =
    item.status === "needs_game" || item.status === "waiting"
      ? "border-status-warning-text/45 bg-status-warning-text/5"
      : item.status === "too_large" || item.status === "failed"
        ? "border-status-danger-strong/45 bg-status-danger-strong/5"
        : "border-line bg-paper-2";

  const gameTitle =
    item.gameName ??
    (item.status === "needs_game"
      ? t("captures.upload.whichGame")
      : t("captures.common.unknownGame"));

  const showRemove =
    item.status !== "uploading" &&
    item.status !== "waiting" &&
    item.status !== "processing" &&
    item.status !== "optimizing";

  const isEditable = isCaptureItemEditable(item);

  return (
    <div
      data-status={item.status}
      data-selected={selected}
      data-active={active}
      className={cn(
        "group/row relative flex w-full gap-3 rounded-md border p-2.5 text-left transition-colors",
        toneClassName,
        active && "ring-brand ring-1",
        className,
      )}
    >
      {selected && (
        <span
          aria-hidden
          className={
            "bg-brand/50 absolute inset-y-1.5 left-0 w-0.5 rounded-full"
          }
        />
      )}

      <span
        onClick={stopPropagation}
        onKeyDown={(event) => event.stopPropagation()}
        className={"flex shrink-0 items-center"}
      >
        <Checkbox
          size={"xs"}
          checked={selected}
          disabled={!isCaptureItemSelectable(item)}
          aria-label={t("captures.upload.selectCapture", {
            name: item.file.name,
          })}
          onChange={() => onToggleSelected(item.localId)}
        />
      </span>

      <button
        type={"button"}
        aria-pressed={active}
        aria-label={t("captures.upload.editPhoto", { name: item.file.name })}
        disabled={!isEditable}
        onClick={(event) => {
          event.stopPropagation();
          if (isEditable) onActivate(item.localId);
        }}
        className={cn(
          "bg-paper-3 focus-visible:ring-focus relative h-14 w-20 shrink-0 overflow-hidden rounded-sm focus-visible:outline-none focus-visible:ring-2",
          !isEditable && "cursor-default",
        )}
      >
        {item.previewUrl ? (
          <img
            src={item.previewUrl}
            alt={""}
            loading={"lazy"}
            decoding={"async"}
            className={
              item.status === "uploading"
                ? "h-full w-full object-cover opacity-60"
                : "h-full w-full object-cover"
            }
            style={getCaptureCropStyle(item.crop)}
          />
        ) : (
          <span className={"text-muted grid h-full w-full place-items-center"}>
            <IconPhoto size={18} aria-hidden />
          </span>
        )}
      </button>

      <div className={"min-w-0 flex-1"}>
        <div className={"flex min-w-0 items-center gap-2"}>
          <span
            className={"text-muted min-w-0 truncate font-mono text-xs"}
            title={item.file.name}
          >
            {item.file.name}
          </span>
        </div>

        <p
          className={cn(
            "m-0 mt-0.5 truncate text-sm font-semibold",
            item.status === "needs_game"
              ? "text-status-warning-text"
              : "text-foreground",
          )}
        >
          {gameTitle}
        </p>

        {item.caption.trim().length > 0 && (
          <p
            className={
              "text-muted m-0 mt-0.5 flex min-w-0 items-center gap-1 text-xs"
            }
          >
            <IconMessage size={12} aria-hidden className={"shrink-0"} />
            <span className={"truncate"}>{item.caption.trim()}</span>
          </p>
        )}

        {item.status === "ready" && detectionLabel != null && (
          <p className={"text-muted m-0 mt-0.5 truncate text-xs"}>
            {detectionLabel}
          </p>
        )}

        {item.status === "needs_game" && (
          <>
            <p className={"text-muted m-0 mt-0.5 truncate text-xs"}>
              {t("captures.upload.unrecognizedHint")}
            </p>

            <div
              onClick={stopPropagation}
              onKeyDown={(event) => event.stopPropagation()}
              className={"mt-2 flex flex-wrap items-center gap-1.5"}
            >
              <CaptureGamePickerPopover
                value={
                  item.gameId != null && item.gameName != null
                    ? {
                        id: item.gameId,
                        name: item.gameName,
                        coverUrl: item.gameCoverUrl,
                      }
                    : null
                }
                onSelect={(game) => onChooseGame(item.localId, game)}
                quickSuggestions={quickSuggestions}
                label={t("captures.upload.chooseGame")}
                size={"xs"}
              />
            </div>

            {quickSuggestions.length > 0 && (
              <div
                onClick={stopPropagation}
                onKeyDown={(event) => event.stopPropagation()}
                className={"mt-2 flex flex-wrap items-center gap-1.5"}
              >
                <span className={"text-muted text-xs"}>
                  {t("captures.upload.quickSuggestions")}
                </span>
                {quickSuggestions.slice(0, 4).map((game) => (
                  <button
                    key={game.id}
                    type={"button"}
                    onClick={() =>
                      onChooseGame(item.localId, {
                        id: game.id,
                        name: game.name,
                        coverUrl: game.coverUrl ?? null,
                      })
                    }
                    className={
                      "border-line bg-paper-3 text-muted hover:border-brand/50 hover:text-foreground focus-visible:ring-focus cursor-pointer rounded-full border px-2 py-0.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2"
                    }
                  >
                    {game.name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {item.status === "too_large" && (
          <div
            onClick={stopPropagation}
            onKeyDown={(event) => event.stopPropagation()}
            className={"mt-1"}
          >
            <p className={"text-status-danger-text m-0 text-xs"}>
              {t("captures.upload.statusTooLarge", { size: sizeLabel })}
            </p>
            <div className={"mt-1.5 flex items-center gap-2"}>
              <Button
                type={"button"}
                variant={"default"}
                size={"xs"}
                leftSection={<IconWand size={14} aria-hidden />}
                onClick={() => onOptimize(item.localId)}
              >
                {t("captures.upload.optimize")}
              </Button>
            </div>
          </div>
        )}

        {item.status === "optimizing" && (
          <p className={"text-muted m-0 mt-0.5 truncate text-xs"}>
            {t("common.loading")}
          </p>
        )}

        {item.status === "uploading" && (
          <div className={"mt-1.5"}>
            <p className={"text-muted m-0 text-xs"}>
              {t("captures.upload.statusUploading", {
                loaded: loadedLabel,
                total: sizeLabel,
              })}
            </p>
            <Progress
              value={item.progress}
              size={"xs"}
              radius={"xl"}
              color={"brand"}
              className={"mt-1"}
              aria-label={t("captures.upload.statusUploading", {
                loaded: loadedLabel,
                total: sizeLabel,
              })}
            />
          </div>
        )}

        {item.status === "processing" && (
          <div className={"mt-1.5"}>
            <p className={"text-muted m-0 text-xs"}>
              {t("captures.upload.statusProcessing")}
            </p>
            <Progress
              value={100}
              animated
              striped
              size={"xs"}
              radius={"xl"}
              color={"brand"}
              className={"mt-1"}
              aria-label={t("captures.upload.statusProcessing")}
            />
          </div>
        )}

        {item.status === "waiting" && (
          <p className={"text-muted m-0 mt-0.5 truncate text-xs"}>
            {t("captures.upload.waitingHint")}
          </p>
        )}

        {item.status === "published" && (
          <p className={"text-muted m-0 mt-0.5 truncate text-xs"}>
            {t("captures.edge.itemAvailableGallery")}
          </p>
        )}

        {item.status === "failed" && (
          <p className={"text-status-danger-text m-0 mt-0.5 truncate text-xs"}>
            {item.errorMessage ?? t("captures.edge.failedDescription")}
          </p>
        )}
      </div>

      <div className={"flex shrink-0 flex-col items-end justify-between gap-2"}>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium leading-none",
            pill.className,
          )}
        >
          {pill.icon}
          <span className={"truncate"}>{pill.label}</span>
        </span>

        {showRemove && (
          <ActionIcon
            variant={"subtle"}
            size={"sm"}
            aria-label={t("actions.remove")}
            onClick={(event) => {
              event.stopPropagation();
              onRemove(item.localId);
            }}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <IconX size={14} aria-hidden />
          </ActionIcon>
        )}
      </div>
    </div>
  );
}
