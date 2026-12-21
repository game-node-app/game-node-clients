import { useState } from "react";
import {
  IconBookmark,
  IconBookmarkFilled,
  IconCheck,
  IconEyeOff,
  IconHeart,
  IconMessageCircle,
  IconPhoto,
  IconPin,
  IconPinFilled,
} from "@tabler/icons-react";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { useI18nContext, useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import {
  formatCompactCount,
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "../util/captureConstants";

export interface CaptureTileProps {
  capture: CaptureResponseDto;
  /** CSS aspect ratio of the tile. Defaults to the 16:9 gallery frame. */
  aspectRatio?: number | string;
  /** Applies `capture.crop` (showcase grids); the viewer always shows the original. */
  applyCrop?: boolean;
  isOwner?: boolean;
  selected?: boolean;
  /** Controlled spoiler reveal. Omit to let the tile reveal itself on click. */
  revealed?: boolean;
  onReveal?: (capture: CaptureResponseDto) => void;
  onClick?: (capture: CaptureResponseDto) => void;
  onPinToggle?: (capture: CaptureResponseDto) => void;
  /**
   * Bookmark toggle in the top-right corner (saved grid). Never rendered
   * together with the pin button: owner tiles keep their pin action.
   */
  onSaveToggle?: (capture: CaptureResponseDto) => void;
  /**
   * Bottom gradient with game name, likes, comments (and the owner's saves
   * count). Defaults to true. Turn it off where the surrounding card already
   * shows that metadata, so the tile stays clean at every breakpoint.
   */
  showMeta?: boolean;
  /**
   * Keeps the metadata overlay hidden until hover (or keyboard focus) and never
   * pins it open on touch-sized screens. Showcase cells use it: without hover,
   * the overlay would cover a large part of the small photos on a phone.
   */
  metaOnHover?: boolean;
  loading?: "lazy" | "eager";
  className?: string;
}

/**
 * Profile gallery tile (Figma `03_components`, five states):
 * crisp image with crop, hover metadata + pin, visitor spoiler veil, owner
 * spoiler pill and multi-select selection. The image is always rendered at
 * full resolution; only the non-destructive crop style is applied.
 */
export function CaptureTile({
  capture,
  aspectRatio = "16 / 9",
  applyCrop = false,
  isOwner = false,
  selected = false,
  revealed,
  onReveal,
  onClick,
  onPinToggle,
  onSaveToggle,
  showMeta = true,
  metaOnHover = false,
  loading = "lazy",
  className,
}: CaptureTileProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const [revealedCaptureId, setRevealedCaptureId] = useState<string | null>(
    null,
  );

  const isRevealed = revealed ?? revealedCaptureId === capture.id;
  const spoilerHidden = capture.viewerShouldBlur && !isRevealed;
  const showOwnerSpoilerBadge =
    isOwner && capture.isSpoiler && !capture.viewerShouldBlur;

  const gameName = capture.game?.name ?? t("captures.common.unknownGame");
  const imageSource = getCaptureImageUrl(
    capture.imageUrl || capture.storageKey,
  );
  const altText = capture.caption ?? gameName;
  const cropStyle =
    applyCrop && capture.crop ? getCaptureCropStyle(capture.crop) : undefined;

  const handleReveal = () => {
    if (revealed === undefined) {
      setRevealedCaptureId(capture.id);
    }

    onReveal?.(capture);
  };

  return (
    <div
      data-selected={selected}
      className={cn(
        "group/tile bg-paper-3 border-line relative isolate overflow-hidden rounded-md border",
        selected && "ring-brand ring-offset-paper-0 ring-2 ring-offset-2",
        className,
      )}
      style={{ aspectRatio }}
    >
      {imageSource ? (
        <div
          className={cn(
            "absolute inset-0 transition-[filter,transform] duration-300",
            spoilerHidden
              ? "scale-110 blur-xl"
              : "group-hover/tile:scale-[1.02]",
          )}
        >
          <img
            src={imageSource}
            alt={altText}
            loading={loading}
            decoding={"async"}
            className={"pointer-events-none h-full w-full select-none object-cover"}
            style={cropStyle}
          />
        </div>
      ) : (
        <div
          className={
            "bg-paper-3 text-muted absolute inset-0 grid place-items-center"
          }
        >
          <IconPhoto size={28} stroke={1.5} aria-hidden />
        </div>
      )}

      {spoilerHidden ? (
        <button
          type={"button"}
          onClick={handleReveal}
          className={
            "bg-paper-2/85 text-foreground focus-visible:ring-focus absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 px-4 text-center backdrop-blur-md focus-visible:outline-none focus-visible:ring-2"
          }
        >
          <IconEyeOff size={22} className={"text-muted"} aria-hidden />
          <span
            className={
              "text-muted text-xs font-semibold uppercase tracking-wide"
            }
          >
            {t("captures.viewer.spoilerLabel")}
          </span>
          <span className={"text-sm font-semibold"}>{gameName}</span>
          <span className={"text-muted text-xs"}>
            {t("captures.viewer.spoilerClickReveal")}
          </span>
        </button>
      ) : (
        onClick && (
          <button
            type={"button"}
            onClick={() => onClick(capture)}
            aria-label={altText}
            className={
              "focus-visible:ring-focus absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2"
            }
          />
        )
      )}

      {showMeta && !spoilerHidden && (
        <div
          data-slot={"capture-tile-meta"}
          className={cn(
            "from-media-scrim/85 via-media-scrim/20 text-media pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t to-transparent px-3 pb-2.5 pt-8 transition-opacity",
            metaOnHover
              ? "opacity-0 sm:group-hover/tile:opacity-100 sm:group-focus-visible/tile:opacity-100"
              : "sm:opacity-0 sm:group-hover/tile:opacity-100 sm:group-focus-within/tile:opacity-100",
          )}
        >
          <p className={"text-media m-0 truncate text-sm font-semibold"}>
            {gameName}
          </p>
          <div
            className={"text-media-muted mt-1 flex items-center gap-3 text-xs"}
          >
            <span className={"inline-flex items-center gap-1"}>
              <IconHeart size={12} aria-hidden />
              {formatCompactCount(capture.likesCount, language)}
            </span>
            <span className={"inline-flex items-center gap-1"}>
              <IconMessageCircle size={12} aria-hidden />
              {formatCompactCount(capture.commentsCount, language)}
            </span>
            {isOwner && capture.savesCount != null && (
              <span className={"inline-flex items-center gap-1"}>
                <IconBookmark size={12} aria-hidden />
                {formatCompactCount(capture.savesCount, language)}
              </span>
            )}
          </div>
        </div>
      )}

      <div
        className={
          "pointer-events-none absolute left-2.5 top-2.5 z-30 flex flex-col items-start gap-2"
        }
      >
        {selected && (
          <span
            className={
              "bg-brand text-on-brand grid h-6 w-6 place-items-center rounded-full"
            }
          >
            <IconCheck size={14} stroke={3} aria-hidden />
          </span>
        )}
        {showOwnerSpoilerBadge && (
          <span
            className={
              "bg-media-scrim/80 text-media inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium backdrop-blur-sm"
            }
          >
            <IconEyeOff size={12} aria-hidden />
            {t("captures.viewer.ownerSpoilerPill")}
          </span>
        )}
      </div>

      {(isOwner || onPinToggle) && (
        <button
          type={"button"}
          aria-label={
            capture.isPinnedInShowcase
              ? t("captures.showcase.pinned")
              : t("captures.showcase.pin")
          }
          aria-pressed={capture.isPinnedInShowcase}
          onClick={(event) => {
            event.stopPropagation();
            onPinToggle?.(capture);
          }}
          className={
            "border-media/15 bg-media-scrim/70 text-media hover:bg-media-scrim/90 focus-visible:ring-focus absolute right-2.5 top-2.5 z-30 grid h-8 w-8 place-items-center rounded-full border backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2"
          }
        >
          {capture.isPinnedInShowcase ? (
            <IconPinFilled size={15} aria-hidden />
          ) : (
            <IconPin size={15} aria-hidden />
          )}
        </button>
      )}

      {onSaveToggle && !isOwner && !onPinToggle && (
        <button
          type={"button"}
          aria-label={
            capture.isSavedByViewer
              ? t("captures.saved.unsave")
              : t("captures.saved.save")
          }
          aria-pressed={capture.isSavedByViewer}
          onClick={(event) => {
            event.stopPropagation();
            onSaveToggle(capture);
          }}
          className={
            "border-media/15 bg-media-scrim/70 text-media hover:bg-media-scrim/90 focus-visible:ring-focus absolute right-2.5 top-2.5 z-30 grid h-8 w-8 place-items-center rounded-full border backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2"
          }
        >
          {capture.isSavedByViewer ? (
            <IconBookmarkFilled size={15} aria-hidden />
          ) : (
            <IconBookmark size={15} aria-hidden />
          )}
        </button>
      )}
    </div>
  );
}
