import { Loader } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { IconAlertCircle } from "@tabler/icons-react";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { cn } from "#@/util";
import styles from "./ReviewCaptureContent.module.css";

export type ReviewCaptureReaderEntry =
  | { kind: "capture"; capture: CaptureResponseDto }
  | {
      kind: "status";
      captureId: string;
      status: "processing" | "failed";
    };

export interface ReviewCaptureBlockProps {
  entries: ReviewCaptureReaderEntry[];
  layout: "web" | "mobile";
  revealedIds: ReadonlySet<string>;
  onReveal: (captureId: string) => void;
  onOpen: (captureId: string) => void;
}

interface CaptureTileProps {
  capture: CaptureResponseDto;
  layout: "web" | "mobile";
  revealed: boolean;
  onReveal: (captureId: string) => void;
  onOpen: (captureId: string) => void;
  className?: string;
  remainingCount?: number;
}

function CaptureTile({
  capture,
  layout,
  revealed,
  onReveal,
  onOpen,
  className,
  remainingCount,
}: CaptureTileProps) {
  const { t } = useTranslation();
  const spoilerHidden = capture.viewerShouldBlur && !revealed;
  const imageSource = getCaptureImageUrl(
    capture.imageUrl || capture.storageKey,
  );
  const altText =
    capture.caption ?? capture.game?.name ?? t("captures.common.unknownGame");
  const cropStyle = getCaptureCropStyle(capture.crop);

  return (
    <div
      className={cn(styles.tile, className)}
      data-slot={"review-capture-tile"}
      data-capture-id={capture.id}
      data-layout={layout}
      data-spoiler-hidden={spoilerHidden ? "true" : "false"}
    >
      {imageSource ? (
        <div className={styles.tileMedia} data-hidden={spoilerHidden}>
          <img
            src={imageSource}
            alt={altText}
            loading={"lazy"}
            decoding={"async"}
            className={styles.tileImage}
            style={cropStyle}
          />
        </div>
      ) : (
        <div className={styles.tileFallback} aria-hidden />
      )}

      {spoilerHidden ? (
        <button
          type={"button"}
          className={styles.spoilerVeil}
          data-slot={"review-capture-spoiler"}
          onClick={() => onReveal(capture.id)}
        >
          <span className={styles.spoilerTitle}>
            {t("reviews.captures.spoiler")}
          </span>
          <span className={styles.spoilerHint}>
            {layout === "mobile"
              ? t("reviews.captures.revealMobile")
              : t("reviews.captures.revealWeb")}
          </span>
        </button>
      ) : (
        <button
          type={"button"}
          className={styles.tileButton}
          data-slot={"review-capture-open"}
          aria-label={altText}
          onClick={() => onOpen(capture.id)}
        />
      )}

      {remainingCount != null && remainingCount > 0 && (
        <span className={styles.moreOverlay} data-slot={"review-capture-more"}>
          {t("reviews.captures.collapseMore", { count: remainingCount })}
        </span>
      )}
    </div>
  );
}

function CaptureStatusTile({
  captureId,
  status,
  layout,
  className,
  remainingCount,
}: {
  captureId: string;
  status: "processing" | "failed";
  layout: "web" | "mobile";
  className?: string;
  remainingCount?: number;
}) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(styles.tile, styles.statusTile, className)}
      data-slot="review-capture-status"
      data-capture-id={captureId}
      data-status={status}
      data-layout={layout}
      role={status === "processing" ? "status" : undefined}
    >
      <span className={styles.statusContent}>
        {status === "processing" ? (
          <Loader size="sm" color="brand" aria-hidden />
        ) : (
          <IconAlertCircle size={22} aria-hidden />
        )}
        <span className={styles.statusTitle}>
          {t(
            status === "processing"
              ? "reviews.captures.processing"
              : "reviews.captures.processingFailed",
          )}
        </span>
      </span>

      {remainingCount != null && remainingCount > 0 && (
        <span className={styles.moreOverlay} data-slot={"review-capture-more"}>
          {t("reviews.captures.collapseMore", { count: remainingCount })}
        </span>
      )}
    </div>
  );
}

export function ReviewCapturePreview({
  entry,
  layout,
  remainingCount,
  revealed,
  onReveal,
  onOpen,
}: {
  entry: ReviewCaptureReaderEntry;
  layout: "web" | "mobile";
  remainingCount: number;
  revealed: boolean;
  onReveal: (captureId: string) => void;
  onOpen: (captureId: string) => void;
}) {
  if (entry.kind === "status") {
    return (
      <CaptureStatusTile
        captureId={entry.captureId}
        status={entry.status}
        layout={layout}
        className={styles.previewTile}
        remainingCount={remainingCount}
      />
    );
  }

  return (
    <CaptureTile
      capture={entry.capture}
      layout={layout}
      revealed={revealed}
      onReveal={onReveal}
      onOpen={onOpen}
      className={styles.previewTile}
      remainingCount={remainingCount}
    />
  );
}

export function ReviewCaptureBlock({
  entries,
  layout,
  revealedIds,
  onReveal,
  onOpen,
}: ReviewCaptureBlockProps) {
  const visibleEntries = entries.slice(0, 3);
  if (visibleEntries.length === 0) return null;

  const renderEntry = (entry: ReviewCaptureReaderEntry) =>
    entry.kind === "capture" ? (
      <CaptureTile
        key={`capture-${entry.capture.id}`}
        capture={entry.capture}
        layout={layout}
        revealed={revealedIds.has(entry.capture.id)}
        onReveal={onReveal}
        onOpen={onOpen}
      />
    ) : (
      <CaptureStatusTile
        key={`status-${entry.captureId}`}
        captureId={entry.captureId}
        status={entry.status}
        layout={layout}
      />
    );

  return (
    <div
      className={styles.block}
      data-slot={"review-capture-block"}
      data-count={visibleEntries.length}
      data-layout={layout}
    >
      {visibleEntries.length === 3 ? (
        <>
          {renderEntry(visibleEntries[0])}
          <div className={styles.tileStack}>
            {visibleEntries.slice(1).map(renderEntry)}
          </div>
        </>
      ) : (
        visibleEntries.map(renderEntry)
      )}
    </div>
  );
}
