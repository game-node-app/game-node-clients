import { useState } from "react";
import { IconEyeOff, IconPhoto } from "@tabler/icons-react";
import type {
  CaptureResponseDto,
  JournalPlaylogEntryDto,
} from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { CaptureViewerModal } from "#@/components/captures/viewer/CaptureViewerModal";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";

const MAX_VISIBLE_THUMBNAILS = 4;

export interface JournalPlaylogCapturesProps {
  captures: CaptureResponseDto[];
  /** e.g. `Journal de Ana` — shown by the viewer after the position counter. */
  contextTitle?: string;
  className?: string;
}

/** Captures carried by a `capture` playlog group, in the group's order. */
export function getJournalGroupCaptures(
  entries: JournalPlaylogEntryDto[],
): CaptureResponseDto[] {
  return entries.flatMap((entry) => (entry.capture ? [entry.capture] : []));
}

/**
 * Capture thumbnails of a journal day: a row of four 16:9 tiles, the last one
 * carrying a `+N` overlay when there are more, all opening the shared viewer
 * over the same list. Spoiler captures keep the
 * blurred veil of the gallery tile; the viewer owns the reveal flow.
 */
export function JournalPlaylogCaptures({
  captures,
  contextTitle,
  className,
}: JournalPlaylogCapturesProps) {
  const { t } = useTranslation();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  if (captures.length === 0) {
    return null;
  }

  const visibleCaptures = captures.slice(0, MAX_VISIBLE_THUMBNAILS);
  // The last tile carries the `+N` overlay, so it counts as hidden too.
  const overflowCount =
    captures.length > MAX_VISIBLE_THUMBNAILS
      ? captures.length - MAX_VISIBLE_THUMBNAILS + 1
      : 0;

  return (
    <>
      <ul
        className={cn(
          "m-0 grid w-full max-w-[26rem] list-none grid-cols-4 gap-1.5 p-0",
          className,
        )}
      >
        {visibleCaptures.map((capture, index) => {
          const imageSource = getCaptureImageUrl(
            capture.imageUrl || capture.storageKey,
          );
          const gameName =
            capture.game?.name ?? t("captures.common.unknownGame");
          const altText =
            capture.caption ??
            t("library.entryPage.journal.captureSubtitle", { game: gameName });
          const spoilerHidden = capture.viewerShouldBlur;
          const isOverflowTile =
            overflowCount > 0 && index === visibleCaptures.length - 1;
          const label = isOverflowTile
            ? t("library.entryPage.journal.captureMore", {
                count: overflowCount,
              })
            : `${altText} · ${t("captures.viewer.position", {
                current: index + 1,
                total: captures.length,
              })}`;

          return (
            <li key={capture.id} className={"min-w-0"}>
              <button
                type={"button"}
                data-spoiler-hidden={spoilerHidden || undefined}
                aria-label={label}
                onClick={() => setViewerIndex(index)}
                className={cn(
                  "bg-paper-3 border-line focus-visible:ring-focus group/thumbnail relative isolate block aspect-video w-full overflow-hidden rounded-md border",
                  "focus-visible:outline-none focus-visible:ring-2",
                )}
              >
                {imageSource ? (
                  <span
                    className={cn(
                      "absolute inset-0 block transition-[filter,transform] duration-300",
                      spoilerHidden
                        ? "scale-110 blur-xl"
                        : "group-hover/thumbnail:scale-[1.04]",
                    )}
                  >
                    <img
                      src={imageSource}
                      alt={isOverflowTile ? "" : altText}
                      loading={"lazy"}
                      decoding={"async"}
                      className={"h-full w-full object-cover"}
                      style={getCaptureCropStyle(capture.crop)}
                    />
                  </span>
                ) : (
                  <span
                    className={
                      "text-muted absolute inset-0 grid place-items-center"
                    }
                  >
                    <IconPhoto size={18} stroke={1.5} aria-hidden />
                  </span>
                )}

                {spoilerHidden && !isOverflowTile ? (
                  <span
                    className={
                      "bg-paper-2/85 text-foreground absolute inset-0 z-10 grid place-items-center backdrop-blur-md"
                    }
                  >
                    <IconEyeOff size={16} aria-hidden />
                  </span>
                ) : null}

                {isOverflowTile ? (
                  <span
                    aria-hidden
                    className={
                      "bg-media-scrim/70 text-media group-hover/thumbnail:bg-media-scrim absolute inset-0 z-10 grid place-items-center text-[13px] font-semibold tabular-nums transition-colors"
                    }
                  >
                    +{overflowCount}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      <CaptureViewerModal
        opened={viewerIndex != null}
        onClose={() => setViewerIndex(null)}
        captures={captures}
        initialIndex={viewerIndex ?? 0}
        contextTitle={contextTitle}
      />
    </>
  );
}
