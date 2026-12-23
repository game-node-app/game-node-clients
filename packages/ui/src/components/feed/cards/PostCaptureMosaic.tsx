import { useState, type MouseEvent } from "react";
import { IconEyeOff, IconPhoto } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { cn } from "#@/util";
import {
  formatCapturePlaytimeHours,
  getCaptureImageUrl,
} from "../../captures/util/captureConstants";
import { useDoubleTapLike } from "../hooks/useDoubleTapLike";
import { DoubleTapHeart } from "./DoubleTapHeart";
import { getCaptureMediaRatio } from "./mediaRatio";

export interface PostCaptureMosaicProps {
  captures: CaptureResponseDto[];
  layout: "web" | "mobile";
  /** Fallback game name for the spoiler veil. */
  gameName?: string | null;
  /** Opens the viewer at the clicked capture index. */
  onOpen: (index: number) => void;
  /** Double tap on a photo (mobile only); must never remove a like. */
  onDoubleTapLike?: () => void;
}

/**
 * Capture grid of a post card: 1 image at its ratio, 2 side by side, 3 with a
 * tall first tile and 4 as a 2x2 grid. More than 4 collapses the fourth tile
 * behind a "+N" scrim. Spoiler tiles reveal on the first tap and open on the
 * second. The single image keeps its own ratio inside the maximum height
 * (never cropped); the small tiles use a compact veil scale that still fits
 * without clipping.
 */
export function PostCaptureMosaic({
  captures,
  layout,
  gameName,
  onOpen,
  onDoubleTapLike,
}: PostCaptureMosaicProps) {
  const { t } = useTranslation();
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const { handleTap, heartKey } = useDoubleTapLike(
    layout === "mobile" && !!onDoubleTapLike,
  );

  if (captures.length === 0) return null;

  const total = captures.length;
  const hiddenCount = Math.max(0, total - 3);
  const single = total === 1;
  const tiles = single ? captures : captures.slice(0, Math.min(total, 4));
  const coveredIndex = total > 4 ? 3 : -1;

  const handleTileClick = (
    event: MouseEvent,
    capture: CaptureResponseDto,
    index: number,
  ) => {
    if (capture.viewerShouldBlur && !revealedIds.has(capture.id)) {
      setRevealedIds((previous) => {
        const next = new Set(previous);
        next.add(capture.id);
        return next;
      });
      return;
    }
    handleTap(
      event,
      capture.id,
      () => onOpen(index),
      () => onDoubleTapLike?.(),
    );
  };

  // Full width: images taller than 4:5 are cropped here and whole in the viewer.
  const singleRatio = single ? getCaptureMediaRatio(captures[0]) : undefined;
  const veilContainerClass = single
    ? "gap-1 p-2"
    : "gap-0.5 p-1";
  const veilIconSize = single ? 20 : 16;
  const veilTitleClass = cn(
    "text-foreground line-clamp-2 font-semibold leading-tight",
    single ? "text-base" : "text-[13px]",
  );
  const veilHoursClass = cn(
    "text-muted line-clamp-2 leading-tight",
    single ? "text-[13px]" : "text-xs",
  );
  const veilRevealClass = cn(
    "text-muted font-medium leading-tight",
    single ? "text-[13px]" : "text-xs",
  );

  return (
    <div
      data-slot="post-capture-mosaic"
      data-count={total}
      className={cn(
        "relative w-full overflow-hidden",
        single
          ? cn(
              "bg-paper-3 border-line border",
              layout === "web" ? "rounded-lg" : "rounded-none border-x-0",
            )
          : cn(
              "grid gap-1",
              layout === "web"
                ? "rounded-lg border border-line"
                : "rounded-none border-y border-line",
              total === 2 ? "grid-cols-2" : "grid-cols-2 grid-rows-2",
            ),
      )}
      style={
        single
          ? { aspectRatio: singleRatio }
          : { aspectRatio: layout === "web" ? "630 / 332" : "390 / 222" }
      }
    >
      {tiles.map((capture, index) => {
        const veiled =
          capture.viewerShouldBlur && !revealedIds.has(capture.id);
        const isCovered = index === coveredIndex;
        const source = getCaptureImageUrl(
          capture.imageUrl || capture.storageKey,
        );
        const tileGameName =
          capture.game?.name ?? gameName ?? t("captures.common.unknownGame");
        const label = isCovered
          ? t("feed.card.openMore", { count: hiddenCount })
          : t("feed.card.openCapture", { current: index + 1, total });
        const thresholdHours = formatCapturePlaytimeHours(
          capture.spoilerThresholdMinutes,
        );
        const viewerHours = formatCapturePlaytimeHours(
          capture.viewerPlaytimeMinutes,
        );
        const spoilerHoursLine =
          thresholdHours != null && viewerHours != null
            ? t("feed.card.spoilerHours", {
                threshold: thresholdHours,
                viewerHours,
              })
            : null;

        return (
          <button
            key={capture.id}
            type={"button"}
            onClick={(event) => handleTileClick(event, capture, index)}
            // Under the veil the visible text names the button: it reveals, not opens.
            aria-label={veiled ? undefined : label}
            className={cn(
              "group focus-visible:ring-focus bg-paper-3 relative touch-manipulation min-h-0 min-w-0 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset",
              total === 3 && index === 0 && "row-span-2",
            )}
          >
            {veiled ? (
              <span className={"bg-paper-2 absolute inset-0 grid place-items-center text-center"}>
                <span
                  className={cn(
                    "flex flex-col items-center",
                    veilContainerClass,
                  )}
                >
                  <IconEyeOff
                    size={veilIconSize}
                    className={"text-muted"}
                    aria-hidden
                  />
                  <span className={veilTitleClass}>
                    {t("captures.feed.spoilerTitle", { game: tileGameName })}
                  </span>
                  {spoilerHoursLine ? (
                    <span className={veilHoursClass}>{spoilerHoursLine}</span>
                  ) : null}
                  <span className={veilRevealClass}>
                    {t("feed.card.spoilerReveal")}
                  </span>
                </span>
              </span>
            ) : source ? (
              <img
                src={source}
                alt={capture.caption ?? tileGameName}
                width={capture.width > 0 ? capture.width : undefined}
                height={capture.height > 0 ? capture.height : undefined}
                loading={"lazy"}
                decoding={"async"}
                draggable={false}
                className={cn(
                  "pointer-events-none h-full w-full select-none transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none",
                  "object-cover",
                )}
              />
            ) : (
              <span className={"text-muted absolute inset-0 grid place-items-center"}>
                <IconPhoto size={24} stroke={1.5} aria-hidden />
              </span>
            )}
            {isCovered && !veiled && (
              <span
                aria-hidden
                className={
                  "bg-media-scrim/60 text-media media-ink absolute inset-0 grid place-items-center text-2xl font-semibold"
                }
              >
                +{hiddenCount}
              </span>
            )}
          </button>
        );
      })}
      <DoubleTapHeart playKey={heartKey} />
    </div>
  );
}
