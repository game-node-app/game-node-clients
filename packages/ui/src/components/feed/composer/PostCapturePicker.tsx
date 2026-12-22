import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { Modal } from "#@/util";
import {
  CapturePickerCore,
  type CapturePickerTexts,
} from "#@/components/game/info/review/editor/captures/CapturePickerCore";

export const POST_CAPTURE_PICKER_MAX = 10;

export interface PostCapturePickerProps {
  opened: boolean;
  layout: "web" | "mobile";
  gameId?: number | null;
  gameName?: string;
  max?: number;
  initialCaptureIds?: string[];
  knownCaptures?: CaptureResponseDto[];
  uploadedCaptureIds?: string[];
  uploadDisabled?: boolean;
  suspended?: boolean;
  onCancel: () => void;
  onClose: () => void;
  onConfirm: (captureIds: string[], captures: CaptureResponseDto[]) => void;
  onUploadFiles: (files: File[]) => void;
}

export function PostCapturePicker({
  opened,
  layout,
  gameId = null,
  gameName = "",
  max = POST_CAPTURE_PICKER_MAX,
  initialCaptureIds = [],
  knownCaptures = [],
  uploadedCaptureIds = [],
  uploadDisabled = false,
  suspended = false,
  onCancel,
  onClose,
  onConfirm,
  onUploadFiles,
}: PostCapturePickerProps) {
  const { t } = useTranslation();

  const texts: CapturePickerTexts = {
    title: t("feed.picker.title"),
    gameFilter: ({ gameName: game, count }) =>
      t("feed.picker.gameFilter", { game, count }),
    allGames: t("feed.picker.allGames"),
    searchPlaceholder: t("feed.picker.search"),
    searchLabel: t("feed.picker.search"),
    uploadTile: t("feed.picker.uploadTitle"),
    uploadTileHintWeb: t("feed.picker.uploadHint"),
    uploadTileHintMobile: "",
    cancel: t("feed.picker.cancel"),
    addLabel: () => t("feed.picker.add"),
    emptyTitle: ({ gameName: game, filter }) =>
      filter === "all" || !gameId
        ? t("feed.picker.emptyAnyTitle")
        : t("feed.picker.emptyTitle", { game }),
    emptyUpload: t("feed.picker.upload"),
    emptyAllGames: t("feed.picker.seeAll"),
    visibilityPrivate: t("review.editor.picker.visibilityPrivate"),
    visibilityFollowers: t("review.editor.picker.visibilityFollowers"),
    visibilitySpoiler: t("review.editor.picker.visibilitySpoiler"),
    processing: t("feed.picker.processing"),
    loadMore: t("review.editor.picker.loadMore"),
    selectTileLabel: t("review.editor.picker.selectTileLabel"),
    footerSummary: (selectedCount, maxCount) =>
      t("feed.picker.selected", { count: selectedCount, max: maxCount }),
  };

  const content = (
    <CapturePickerCore
      layout={layout}
      gameId={gameId}
      gameName={gameName}
      maxSelectable={max}
      preselectIds={initialCaptureIds}
      knownCaptures={knownCaptures}
      uploadedCaptureIds={uploadedCaptureIds}
      uploadDisabled={uploadDisabled}
      suspended={suspended}
      texts={texts}
      dataSlotPrefix="post-capture-picker"
      variant="post"
      mobileSearchToggle={false}
      embedded={layout === "web"}
      onCancel={onCancel}
      onClose={onClose}
      onConfirm={onConfirm}
      onUploadFiles={onUploadFiles}
    />
  );

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      // Mantine closes every open modal on Escape, so this one steps aside
      // while the upload modal is above it.
      closeOnEscape={!suspended}
      withCloseButton={false}
      padding={0}
      fullScreen={layout === "mobile"}
      centered={layout === "web"}
      size={layout === "web" ? 807 : undefined}
      radius={layout === "web" ? "lg" : undefined}
      dialogLabel={t("feed.picker.title")}
      classNames={{
        content:
          layout === "web"
            ? "border-line bg-paper-1 flex flex-col overflow-hidden border"
            : "bg-paper-0 flex flex-col",
        // Fits short lists and caps tall ones, keeping the footer visible while
        // the capture grid scrolls inside it.
        body: "flex flex-auto min-h-0 flex-col p-0",
      }}
    >
      {content}
    </Modal>
  );
}
