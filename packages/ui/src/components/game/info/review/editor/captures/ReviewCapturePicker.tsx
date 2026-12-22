import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { MAX_REVIEW_CAPTURE_REFERENCES } from "./reviewEditorCaptureModel";
import {
  CapturePickerCore,
  type CapturePickerTexts,
} from "./CapturePickerCore";

export interface ReviewCapturePickerProps {
  layout: "web" | "mobile";
  gameId: number;
  gameName: string;
  /** `add` appends new blocks; `replace` replaces the current block. */
  mode?: "add" | "replace";
  /** Ids of the block being replaced, preselected when they still exist. */
  currentBlockIds?: string[];
  /** Capture ids already referenced elsewhere in the review (duplicates blocked). */
  existingCaptureIds?: string[];
  /** References in the review that stay after this picker's selection. */
  otherReferencesCount?: number;
  /** Captures already known by the editor (review payload + loaded details). */
  knownCaptures?: CaptureResponseDto[];
  /** Blocks new uploads (e.g. while the review publish is in flight). */
  uploadDisabled?: boolean;
  onCancel: () => void;
  onClose: () => void;
  onConfirm: (captureIds: string[], captures: CaptureResponseDto[]) => void;
  onUploadFiles: (files: File[]) => void;
}

export function ReviewCapturePicker({
  layout,
  gameId,
  gameName,
  mode = "add",
  currentBlockIds = [],
  existingCaptureIds = [],
  otherReferencesCount = 0,
  knownCaptures = [],
  uploadDisabled = false,
  onCancel,
  onClose,
  onConfirm,
  onUploadFiles,
}: ReviewCapturePickerProps) {
  const { t } = useTranslation();
  const maxSelectable = Math.max(
    0,
    MAX_REVIEW_CAPTURE_REFERENCES - otherReferencesCount,
  );

  const texts: CapturePickerTexts = {
    title: t("review.editor.picker.title"),
    subtitle: ({ remaining, limitReached, layout: pickerLayout }) =>
      limitReached
        ? t("review.editor.picker.limitTitle")
        : pickerLayout === "mobile"
          ? t("review.editor.picker.subtitleMobile")
          : t("review.editor.picker.subtitleDesktopRemaining", {
              count: remaining,
            }),
    gameFilter: ({ gameName: game, count }) =>
      t("review.editor.picker.filterCurrentGame", { game, count }),
    allGames: t("review.editor.picker.filterAllGames"),
    searchPlaceholder: t("review.editor.picker.searchPlaceholder"),
    searchLabel: t("review.editor.picker.searchLabel"),
    uploadTile: t("review.editor.picker.uploadTile"),
    uploadTileHintMobile: t("review.editor.picker.uploadTileHintMobile"),
    cancel: t("review.editor.picker.cancel"),
    addLabel: (count) =>
      count === 0
        ? t("review.editor.picker.addCountZero")
        : t("review.editor.picker.addCount", { count }),
    emptyTitle: ({ gameName: game }) =>
      t("review.editor.picker.emptyTitle", { game }),
    emptyBody: t("review.editor.picker.emptyBody"),
    emptyUpload: t("review.editor.picker.emptyUpload"),
    emptyAllGames: t("review.editor.picker.emptyAllGames"),
    visibilityPrivate: t("review.editor.picker.visibilityPrivate"),
    visibilityFollowers: t("review.editor.picker.visibilityFollowers"),
    visibilitySpoiler: t("review.editor.picker.visibilitySpoiler"),
    processing: t("review.editor.picker.processingTile"),
    loadMore: t("review.editor.picker.loadMore"),
    selectTileLabel: t("review.editor.picker.selectTileLabel"),
    selectionWarning: (privateCount) =>
      privateCount > 0
        ? t("review.editor.picker.selectionPrivateWarning", {
            count: privateCount,
          })
        : null,
  };

  return (
    <CapturePickerCore
      layout={layout}
      gameId={gameId}
      gameName={gameName}
      maxSelectable={maxSelectable}
      preselectIds={mode === "replace" ? currentBlockIds : []}
      existingCaptureIds={existingCaptureIds}
      knownCaptures={knownCaptures}
      uploadDisabled={uploadDisabled}
      texts={texts}
      dataSlotPrefix="review-capture-picker"
      variant="review"
      headerBack
      mobileSearchToggle
      onCancel={onCancel}
      onClose={onClose}
      onConfirm={onConfirm}
      onUploadFiles={onUploadFiles}
    />
  );
}
