import {
  useEffect,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
} from "react";
import {
  Button,
  Checkbox,
  CloseButton,
  Loader,
  NumberInput,
  Progress,
  SegmentedControl,
  Switch,
  Textarea,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useI18nContext, useTranslation } from "@repo/locales";
import type {
  SteamImportItemDto,
  SteamImportPreviewResponseDto,
} from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import {
  IconBrandSteam,
  IconCheck,
  IconCloudUpload,
  IconDeviceGamepad2,
  IconFolder,
  IconPhoto,
} from "@tabler/icons-react";
import { getErrorMessage } from "#@/util/getErrorMessage";
import { Modal } from "#@/util";
import { formatViewerDate } from "../viewer/captureViewerUtils";
import { CaptureMomentChip } from "../primitives/CaptureMomentChip";
import {
  CapturePartialFailureCard,
  CaptureQuotaFullCard,
} from "../primitives/CaptureEdgeStates";
import {
  CAPTURE_ACCEPTED_FILE_ACCEPT,
  CAPTURE_DEFAULT_SPOILER_THRESHOLD_HOURS,
  CAPTURE_UPLOAD_CAPTION_MAX,
  isCaptureItemEditable,
  isCaptureItemSelectable,
  type CapturePublishOutcome,
  type CaptureUploadModalProps,
  type CaptureUploadModalVariant,
  type CaptureUploadSeed,
  type QueuedCaptureItem,
} from "./captureUploadTypes";
import {
  CAPTURE_MOMENTS,
  formatCaptureBytes,
  formatCapturePlaytimeHours,
  type CaptureMomentFilter,
  type CaptureMomentValue,
  type CaptureVisibilityValue,
} from "../util/captureConstants";
import { CaptureGamePickerPopover } from "./CaptureGamePickerPopover";
import { CaptureUploadRow } from "./CaptureUploadRow";
import { useCaptureUploadQueue } from "./useCaptureUploadQueue";
import { CaptureMobileUploadModal } from "./CaptureMobileUploadModal";

const MOBILE_VIEWPORT_QUERY = "(max-width: 48em)";

const VISIBILITY_OPTIONS: CaptureVisibilityValue[] = [
  "public",
  "followers",
  "private",
];

function getVisibilityLabelKey(visibility: CaptureVisibilityValue) {
  switch (visibility) {
    case "followers":
      return "captures.visibility.followers" as const;
    case "private":
      return "captures.visibility.private" as const;
    case "public":
    default:
      return "captures.visibility.public" as const;
  }
}

interface SteamPanelState {
  preview: SteamImportPreviewResponseDto | null;
  loading: boolean;
  error: string | null;
}

const STEAM_DOWNLOAD_CONCURRENCY = 4;

/**
 * Steam's CDN serves these JPEGs with `Access-Control-Allow-Origin: *`, so the
 * browser downloads them and the normal queue takes over from there.
 */
async function downloadSteamCaptures(items: SteamImportItemDto[]) {
  const downloaded: Array<{ item: SteamImportItemDto; file: File | null }> = [];

  for (
    let index = 0;
    index < items.length;
    index += STEAM_DOWNLOAD_CONCURRENCY
  ) {
    const chunk = items.slice(index, index + STEAM_DOWNLOAD_CONCURRENCY);
    const files = await Promise.all(
      chunk.map(async (item) => {
        try {
          const response = await fetch(item.imageUrl);

          if (!response.ok) return null;

          const blob = await response.blob();

          return new File([blob], item.filename, {
            type: blob.type || "image/jpeg",
          });
        } catch {
          return null;
        }
      }),
    );

    chunk.forEach((item, chunkIndex) =>
      downloaded.push({ item, file: files[chunkIndex] }),
    );
  }

  return downloaded;
}

/**
 * W4 upload surface. On mobile viewports (or `variant="mobile"`) the M3/M4
 * picker + publish sheet takes over; the desktop layout keeps the queue and
 * the batch details side by side.
 */
export function CaptureUploadModal({
  variant = "auto",
  ...props
}: CaptureUploadModalProps & { variant?: CaptureUploadModalVariant }) {
  const isMobileViewport = useMediaQuery(MOBILE_VIEWPORT_QUERY, false);
  const isMobile =
    variant === "mobile" || (variant === "auto" && isMobileViewport);

  if (isMobile) {
    return <CaptureMobileUploadModal {...props} />;
  }

  return <CaptureUploadDesktopModal {...props} />;
}

function CaptureUploadDesktopModal(props: CaptureUploadModalProps) {
  const { opened, onClose } = props;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      size={1040}
      radius={"lg"}
      classNames={{
        content:
          "bg-paper-1 border-line w-[min(1040px,95vw)] max-h-[min(92vh,900px)] overflow-hidden border",
        body: "p-0",
      }}
    >
      {opened && <CaptureUploadDesktopContent {...props} />}
    </Modal>
  );
}

function CaptureUploadDesktopContent({
  onClose,
  defaultPinToShowcase = false,
  defaultGame,
  onPublished,
  onNavigateManageCaptures,
  onNavigateSupporter,
}: CaptureUploadModalProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const queue = useCaptureUploadQueue({ defaultGame });
  const { addFiles } = queue;

  const [pinToShowcase, setPinToShowcase] = useState(defaultPinToShowcase);
  const [steamPanel, setSteamPanel] = useState<SteamPanelState>({
    preview: null,
    loading: false,
    error: null,
  });
  const [steamSelection, setSteamSelection] = useState<Set<string>>(new Set());
  const [isLoadingMoreSteam, setIsLoadingMoreSteam] = useState(false);
  const [isSteamImporting, setIsSteamImporting] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [activeLocalId, setActiveLocalId] = useState<string | null>(null);
  const dragDepthRef = useRef(0);

  const browseInputRef = useRef<HTMLInputElement>(null);
  const steamFolderInputRef = useRef<HTMLInputElement>(null);
  const consoleInputRef = useRef<HTMLInputElement>(null);

  // Folder pickers need `webkitdirectory`; React does not type the attribute.
  useEffect(() => {
    steamFolderInputRef.current?.setAttribute("webkitdirectory", "");
  }, []);

  // Ctrl+V anywhere in the app pastes clipboard images into the queue.
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []).filter(
        (file) => file.type.startsWith("image/"),
      );

      if (files.length === 0) return;

      event.preventDefault();
      addFiles(files, "upload");
    };

    window.addEventListener("paste", handlePaste);

    return () => window.removeEventListener("paste", handlePaste);
  }, [addFiles]);

  // The whole modal accepts drops, but a file dropped just outside it (on the
  // backdrop) would make the browser navigate to the image and lose the queue.
  // Swallow file drops for as long as the modal owns the interaction.
  useEffect(() => {
    const preventFileNavigation = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;

      event.preventDefault();
    };

    document.addEventListener("dragover", preventFileNavigation);
    document.addEventListener("drop", preventFileNavigation);

    return () => {
      document.removeEventListener("dragover", preventFileNavigation);
      document.removeEventListener("drop", preventFileNavigation);
    };
  }, []);

  const editableItems = queue.items.filter(isCaptureItemEditable);
  const activeItem =
    (activeLocalId != null
      ? editableItems.find((item) => item.localId === activeLocalId)
      : undefined) ??
    editableItems[0] ??
    null;
  const activeIndex = activeItem
    ? editableItems.findIndex((item) => item.localId === activeItem.localId) + 1
    : 0;
  const selectedEditableItems = queue.items.filter(
    (item) => item.selected && isCaptureItemEditable(item),
  );

  const activeGame =
    activeItem &&
    activeItem.gameId != null &&
    activeItem.gameName != null
      ? {
          id: activeItem.gameId,
          name: activeItem.gameName,
          coverUrl: activeItem.gameCoverUrl,
        }
      : null;

  const selectableItems = queue.items.filter(isCaptureItemSelectable);
  const allSelected =
    selectableItems.length > 0 &&
    selectableItems.every((item) => item.selected);

  const captionValue = activeItem?.caption ?? "";
  const spoilerHours =
    activeItem?.spoilerThresholdHours ?? CAPTURE_DEFAULT_SPOILER_THRESHOLD_HOURS;
  const isSpoiler = activeItem?.isSpoiler ?? false;
  const visibility: CaptureVisibilityValue =
    activeItem?.visibility ?? "public";
  const captionLabel = t("captures.upload.captionLabel", {
    index: activeIndex,
    total: editableItems.length,
    count: captionValue.length,
  });

  const usedBytes = queue.quota?.usedBytes ?? 0;
  const limitBytes = queue.quota?.limitBytes ?? 0;
  const totalCaptures = queue.quota?.totalCaptures ?? 0;
  const quotaPercent =
    limitBytes > 0
      ? Math.min(100, Math.max(0, Math.round((usedBytes / limitBytes) * 100)))
      : 0;

  const showQuotaCard = queue.isQuotaFull || queue.quotaBlocked;
  const hasPartialFailure = queue.failedItems.length > 0;
  const publishedTotal = queue.publishedTotal;
  // While uploads are still being sent (or paused by the backlog) the panel
  // must stay open; once the bytes are in, processing continues server-side
  // and the user can close it with "Done".
  const isSettling = queue.isPublishing || queue.isUploadingOrWaiting;
  const hasBackgroundWork =
    queue.processingCount > 0 ||
    queue.publishedItems.length > 0 ||
    queue.failedItems.length > 0 ||
    publishedTotal > 0;
  const showPublishButton =
    !showQuotaCard && !isSettling && queue.publishableItems.length > 0;
  const showDoneButton =
    !showQuotaCard &&
    !isSettling &&
    queue.publishableItems.length === 0 &&
    hasBackgroundWork;
  const isEmptyInitial = queue.items.length === 0 && publishedTotal === 0;
  const showSuccessPanel = queue.items.length === 0 && publishedTotal > 0;

  const pendingFooterCount = queue.items.filter(
    (item) => item.status !== "published" && item.status !== "processing",
  ).length;
  const showFooterPending =
    queue.items.length > 0 && pendingFooterCount > 0;
  const showFooterUpsell =
    queue.items.length > 0 && queue.quota != null && queue.quota.isSupporter === false;
  const footerSummaryPublished = Math.max(
    queue.publishedCount,
    publishedTotal,
  );

  // The whole modal is a drop target; the small dropzone tile is only a hint.
  // `dragenter`/`dragleave` fire once per descendant, so a depth counter keeps
  // the overlay stable while the pointer moves across the modal.
  const isFileDrag = (event: ReactDragEvent<HTMLDivElement>) =>
    event.dataTransfer.types.includes("Files");

  const handleFileDragEnter = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event)) return;

    event.preventDefault();

    // The quota card leaves no queue to drop into, so don't advertise a drop
    // that would be discarded.
    if (showQuotaCard) return;

    dragDepthRef.current += 1;
    setIsDraggingFiles(true);
  };

  const handleFileDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event)) return;

    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleFileDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event)) return;

    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);

    if (dragDepthRef.current === 0) setIsDraggingFiles(false);
  };

  const handleFileDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event)) return;

    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFiles(false);

    // A full quota replaces the queue with the quota card, so the files have
    // nowhere to go. Swallow the drop anyway so the browser does not navigate
    // to the dropped image.
    if (showQuotaCard) return;

    queue.addFiles(Array.from(event.dataTransfer.files), "upload");
  };

  // Items already in the queue are skipped so a second import can't duplicate.
  const queuedExternalIds = new Set(
    queue.items
      .map((item) => item.externalId)
      .filter((value): value is string => value != null),
  );
  const steamItems = steamPanel.preview?.items ?? [];
  const importableSteamItems = steamItems.filter(
    (item) =>
      !item.alreadyImported && !queuedExternalIds.has(item.publishedFileId),
  );
  const selectedSteamItems = importableSteamItems.filter((item) =>
    steamSelection.has(item.publishedFileId),
  );
  const allSteamSelected =
    importableSteamItems.length > 0 &&
    selectedSteamItems.length === importableSteamItems.length;

  const loadSteamPreview = async (page = 1) => {
    const isFirstPage = page <= 1;

    if (isFirstPage) {
      setSteamPanel({ preview: null, loading: true, error: null });
      setSteamSelection(new Set());
    } else {
      setIsLoadingMoreSteam(true);
    }

    try {
      const preview =
        await CapturesService.capturesControllerGetSteamImportPreviewV1(page);

      setSteamPanel((current) =>
        isFirstPage || current.preview == null
          ? { preview, loading: false, error: null }
          : {
              ...current,
              preview: {
                ...preview,
                items: [...current.preview.items, ...preview.items],
              },
              error: null,
            },
      );
    } catch (error) {
      const message = getErrorMessage(error) || t("common.error");

      setSteamPanel((current) =>
        isFirstPage
          ? { preview: null, loading: false, error: message }
          : { ...current, error: message },
      );
    } finally {
      setIsLoadingMoreSteam(false);
    }
  };

  const toggleSteamItem = (publishedFileId: string) => {
    setSteamSelection((current) => {
      const next = new Set(current);

      if (next.has(publishedFileId)) next.delete(publishedFileId);
      else next.add(publishedFileId);

      return next;
    });
  };

  const toggleSteamSelectAll = () => {
    setSteamSelection(
      allSteamSelected
        ? new Set()
        : new Set(importableSteamItems.map((item) => item.publishedFileId)),
    );
  };

  const handleSteamImport = async () => {
    if (selectedSteamItems.length === 0) return;

    setIsSteamImporting(true);

    try {
      const downloaded = await downloadSteamCaptures(selectedSteamItems);
      const files: File[] = [];
      const seeds: CaptureUploadSeed[] = [];

      downloaded.forEach(({ item, file }) => {
        if (!file) return;

        files.push(file);
        seeds.push({
          externalId: item.publishedFileId,
          capturedAt: item.capturedAt ?? null,
          caption: item.caption ?? "",
          isSpoiler: item.isSpoiler,
        });
      });

      if (files.length > 0) {
        queue.addFiles(files, "steam_public", seeds);
      }

      if (files.length < downloaded.length) {
        notifications.show({
          color: "red",
          message: t("captures.upload.steamDownloadFailed", {
            count: downloaded.length - files.length,
          }),
        });
      }

      // Nothing downloaded: keep the panel and the selection open for a retry.
      if (files.length === 0) return;

      // Collapse the panel: the imported screenshots are in the queue now.
      setSteamPanel({ preview: null, loading: false, error: null });
      setSteamSelection(new Set());
    } finally {
      setIsSteamImporting(false);
    }
  };

  const handleOutcome = (outcome: CapturePublishOutcome) => {
    if (outcome.published.length === 0) return;

    onPublished?.(outcome.published);
  };

  const handlePublish = async () => {
    const outcome = await queue.publishSelected(pinToShowcase);
    handleOutcome(outcome);
  };

  const handleRetryFailed = async () => {
    const outcome = await queue.retryFailed(pinToShowcase);
    handleOutcome(outcome);
  };

  const toggleActiveMoment = (moment: CaptureMomentFilter) => {
    if (!activeItem) return;

    const next = activeItem.moments.includes(moment as CaptureMomentValue)
      ? activeItem.moments.filter((entry) => entry !== moment)
      : [...activeItem.moments, moment as CaptureMomentValue];

    queue.updateItem(activeItem.localId, {
      moments: CAPTURE_MOMENTS.filter((entry) => next.includes(entry)),
    });
  };

  const handleCaptionChange = (value: string) => {
    if (!activeItem) return;

    queue.updateItem(activeItem.localId, {
      caption: value.slice(0, CAPTURE_UPLOAD_CAPTION_MAX),
    });
  };

  const handleSpoilerHoursChange = (value: number | string) => {
    if (!activeItem) return;

    const parsed = typeof value === "number" ? value : Number(value);

    if (!Number.isFinite(parsed)) return;

    queue.updateItem(activeItem.localId, {
      spoilerThresholdHours: Math.min(999, Math.max(1, parsed)),
    });
  };

  const handleApplyDetailsToSelected = () => {
    if (!activeItem) return;

    const patch: Partial<QueuedCaptureItem> = {
      moments: activeItem.moments,
      isSpoiler: activeItem.isSpoiler,
      spoilerThresholdHours: activeItem.spoilerThresholdHours,
      visibility: activeItem.visibility,
    };

    if (activeItem.gameId != null) {
      patch.gameId = activeItem.gameId;
      patch.gameName = activeItem.gameName;
      patch.gameCoverUrl = activeItem.gameCoverUrl;
    }

    queue.applyToSelected(patch);
  };

  const steamPreviewPanel =
    steamPanel.preview != null ||
    steamPanel.loading ||
    steamPanel.error != null ? (
      <div className={"border-line bg-paper-2 mt-3 rounded-md border p-3"}>
        <div className={"flex items-start justify-between gap-2"}>
          <p
            className={
              "text-foreground m-0 flex items-center gap-2 text-sm font-semibold"
            }
          >
            <IconBrandSteam
              size={16}
              className={"text-brand-4"}
              aria-hidden
            />
            {t("captures.upload.steamTitle")}
          </p>
          <CloseButton
            size={"sm"}
            aria-label={t("actions.close")}
            onClick={() =>
              setSteamPanel({
                preview: null,
                loading: false,
                error: null,
              })
            }
          />
        </div>

        {steamPanel.loading && (
          <div className={"mt-2 flex items-center gap-2"}>
            <Loader size={"xs"} />
            <span className={"text-muted text-xs"}>
              {t("common.loading")}
            </span>
          </div>
        )}

        {steamPanel.error != null && (
          <p className={"text-status-danger-text m-0 mt-1 text-xs"}>
            {steamPanel.error}
          </p>
        )}

        {steamPanel.preview != null && (
          <>
            <p className={"text-muted m-0 mt-1 text-xs"}>
              {steamPanel.preview.message ??
                t("captures.upload.steamHint")}
            </p>

            {steamItems.length > 0 && (
              <>
                <div
                  className={
                    "mt-2 flex flex-wrap items-center justify-between gap-2"
                  }
                >
                  <p className={"text-muted m-0 text-xs"}>
                    {t("captures.upload.steamSelected", {
                      count: selectedSteamItems.length,
                    })}
                  </p>
                  <Button
                    type={"button"}
                    variant={"subtle"}
                    size={"xs"}
                    onClick={toggleSteamSelectAll}
                    disabled={importableSteamItems.length === 0}
                  >
                    {t("captures.upload.selectAll")}
                  </Button>
                </div>

                <ul
                  className={
                    "m-0 mt-2 max-h-64 list-none space-y-1 overflow-y-auto p-0"
                  }
                >
                  {steamItems.map((item) => {
                    const alreadyQueued = queuedExternalIds.has(
                      item.publishedFileId,
                    );
                    const thumbnailUrl =
                      item.thumbnailUrl ?? item.gameCoverUrl;
                    const name = item.gameName ?? item.filename;
                    const hours = formatCapturePlaytimeHours(
                      item.playtimeMinutes,
                    );
                    const meta = [
                      formatViewerDate(item.capturedAt),
                      hours != null
                        ? t("captures.common.hoursPlayed", { hours })
                        : null,
                      alreadyQueued
                        ? t("captures.upload.steamInQueue")
                        : item.alreadyImported
                          ? t("captures.upload.steamAlreadyImported")
                          : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <li
                        key={item.publishedFileId}
                        className={
                          "bg-paper-3 flex items-center gap-2 rounded-sm px-2 py-1.5"
                        }
                      >
                        <Checkbox
                          size={"xs"}
                          checked={steamSelection.has(
                            item.publishedFileId,
                          )}
                          disabled={
                            alreadyQueued || item.alreadyImported
                          }
                          aria-label={t(
                            "captures.upload.steamSelectItem",
                            { name },
                          )}
                          onChange={() =>
                            toggleSteamItem(item.publishedFileId)
                          }
                        />
                        <span
                          className={
                            "bg-paper-4 grid h-10 w-16 shrink-0 place-items-center overflow-hidden rounded"
                          }
                        >
                          {thumbnailUrl ? (
                            <img
                              src={thumbnailUrl}
                              alt={""}
                              loading={"lazy"}
                              decoding={"async"}
                              className={"h-full w-full object-cover"}
                            />
                          ) : (
                            <IconPhoto
                              size={14}
                              className={"text-muted"}
                              aria-hidden
                            />
                          )}
                        </span>
                        <div className={"min-w-0 flex-1"}>
                          <p
                            className={
                              "text-foreground m-0 truncate text-xs font-semibold"
                            }
                          >
                            {name}
                          </p>
                          {meta.length > 0 && (
                            <p
                              className={
                                "text-muted m-0 truncate text-xs"
                              }
                            >
                              {meta}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {steamPanel.preview?.hasNextPage && (
                  <Button
                    type={"button"}
                    variant={"default"}
                    size={"xs"}
                    className={"mt-2"}
                    loading={isLoadingMoreSteam}
                    onClick={() =>
                      void loadSteamPreview(
                        (steamPanel.preview?.page ?? 1) + 1,
                      )
                    }
                  >
                    {t("captures.upload.steamLoadMore")}
                  </Button>
                )}
              </>
            )}

            <div className={"mt-2 flex flex-wrap items-center gap-2"}>
              {steamItems.length > 0 && (
                <Button
                  type={"button"}
                  color={"brand"}
                  size={"xs"}
                  loading={isSteamImporting}
                  disabled={selectedSteamItems.length === 0}
                  onClick={() => void handleSteamImport()}
                >
                  {t("captures.upload.steamAddToQueue", {
                    count: selectedSteamItems.length,
                  })}
                </Button>
              )}
              <Button
                type={"button"}
                variant={"default"}
                size={"xs"}
                leftSection={<IconFolder size={14} aria-hidden />}
                onClick={() => steamFolderInputRef.current?.click()}
              >
                {t("captures.upload.steamHint")}
              </Button>
            </div>
          </>
        )}
      </div>
    ) : null;

  return (
    <div
      className={
        "bg-paper-1 relative flex max-h-[min(92vh,900px)] flex-col overflow-hidden"
      }
      onDragEnter={handleFileDragEnter}
      onDragOver={handleFileDragOver}
      onDragLeave={handleFileDragLeave}
      onDrop={handleFileDrop}
    >
      <header
        className={
          "border-line flex items-start justify-between gap-4 border-b px-6 py-4"
        }
      >
        <div className={"min-w-0"}>
          <p className={"text-foreground m-0 text-lg font-semibold"}>
            {t("captures.upload.title")}
          </p>
          <p className={"text-muted m-0 mt-0.5 text-xs"}>
            {t("captures.upload.subtitle")}
          </p>
        </div>
        <CloseButton
          onClick={onClose}
          disabled={isSettling}
          aria-label={t("actions.close")}
          className={"text-muted hover:text-foreground"}
        />
      </header>

      <div
        className={
          "flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-4 lg:overflow-hidden"
        }
      >
        {showQuotaCard ? (
          <CaptureQuotaFullCard
            usedBytes={usedBytes}
            limitBytes={limitBytes}
            totalCaptures={totalCaptures}
            onManageCaptures={onNavigateManageCaptures ?? onClose}
            onExploreSupporter={onNavigateSupporter}
          />
        ) : (
          <div className={"flex min-h-0 flex-1 flex-col"}>
            {isEmptyInitial ? (
              <div className={"flex flex-col items-center py-8 text-center"}>
                <button
                  type={"button"}
                  onClick={() => browseInputRef.current?.click()}
                  className={
                    "border-line-strong bg-paper-2 hover:bg-paper-3 focus-visible:ring-focus flex flex-col items-center gap-2 rounded-md border-2 border-dashed px-8 py-10 text-center transition-colors focus-visible:outline-none focus-visible:ring-2"
                  }
                >
                  <IconCloudUpload
                    size={28}
                    className={"text-brand-4"}
                    aria-hidden
                  />
                  <span className={"text-foreground text-sm font-semibold"}>
                    {t("captures.upload.dropzoneTitle")}
                  </span>
                </button>
                <p className={"text-muted m-0 mt-2 text-xs"}>
                  {t("captures.upload.dropzoneHint")}
                </p>
                <div
                  className={
                    "mt-4 flex flex-wrap items-center justify-center gap-2"
                  }
                >
                  <Button
                    type={"button"}
                    variant={"default"}
                    size={"sm"}
                    leftSection={<IconBrandSteam size={16} aria-hidden />}
                    onClick={() => void loadSteamPreview()}
                  >
                    {t("captures.upload.steamTitle")}
                  </Button>
                  <Button
                    type={"button"}
                    variant={"default"}
                    size={"sm"}
                    leftSection={<IconDeviceGamepad2 size={16} aria-hidden />}
                    onClick={() => consoleInputRef.current?.click()}
                  >
                    {t("captures.upload.consoleTitle")}
                  </Button>
                </div>
              </div>
            ) : showSuccessPanel ? (
              <div
                className={
                  "flex flex-1 flex-col items-center justify-center py-10 text-center"
                }
              >
                <span
                  className={
                    "bg-status-success-text/15 text-status-success-text grid h-14 w-14 place-items-center rounded-full"
                  }
                >
                  <IconCheck size={28} aria-hidden />
                </span>
                <p
                  className={
                    "text-foreground m-0 mt-3 text-base font-semibold"
                  }
                >
                  {t("captures.upload.publishedSuccess", {
                    count: publishedTotal,
                  })}
                </p>
              </div>
            ) : (
              <>
                <div className={"flex flex-wrap items-center gap-2"}>
                  <Button
                    type={"button"}
                    variant={"default"}
                    size={"xs"}
                    leftSection={<IconCloudUpload size={14} aria-hidden />}
                    onClick={() => browseInputRef.current?.click()}
                  >
                    {t("captures.upload.addMore")}
                  </Button>
                  <Button
                    type={"button"}
                    variant={"default"}
                    size={"xs"}
                    leftSection={<IconBrandSteam size={14} aria-hidden />}
                    onClick={() => void loadSteamPreview()}
                  >
                    {t("captures.upload.steamTitle")}
                  </Button>
                  <Button
                    type={"button"}
                    variant={"default"}
                    size={"xs"}
                    leftSection={<IconDeviceGamepad2 size={14} aria-hidden />}
                    onClick={() => consoleInputRef.current?.click()}
                  >
                    {t("captures.upload.consoleTitle")}
                  </Button>
                </div>

                {steamPreviewPanel}

                {hasPartialFailure && (
                  <CapturePartialFailureCard
                    className={"mt-3"}
                    publishedFiles={queue.publishedItems.map((item) => ({
                      filename: item.file.name,
                    }))}
                    failedFiles={queue.failedItems.map((item) => ({
                      filename: item.file.name,
                      reason: item.errorMessage,
                    }))}
                    onRetryFailed={() => void handleRetryFailed()}
                    isRetrying={queue.isPublishing}
                  />
                )}

                <div
                  className={
                    "mt-3 flex min-h-0 flex-1 flex-col gap-4 lg:flex-row"
                  }
                >
                  <div className={"flex min-h-0 min-w-0 flex-1 flex-col"}>
                    <div
                      className={
                        "flex items-center justify-between gap-2"
                      }
                    >
                      <div className={"min-w-0"}>
                        <p
                          className={
                            "text-foreground m-0 text-sm font-semibold"
                          }
                        >
                          {t("captures.upload.queueTitle")}
                        </p>
                        <p className={"text-muted m-0 text-xs"}>
                          {t("captures.upload.queueSummary", {
                            total: queue.items.length,
                            ready: queue.publishableItems.length,
                          })}
                        </p>
                      </div>
                      <Button
                        type={"button"}
                        variant={"subtle"}
                        size={"xs"}
                        onClick={() => queue.selectAll(!allSelected)}
                      >
                        {t("captures.upload.selectAll")}
                      </Button>
                    </div>

                    <div
                      className={
                        "mt-2 flex max-h-[420px] min-h-0 flex-col gap-2 overflow-y-auto pr-1 lg:max-h-none lg:flex-1"
                      }
                    >
                      {queue.items.map((item) => (
                        <CaptureUploadRow
                          key={item.localId}
                          item={item}
                          active={activeItem?.localId === item.localId}
                          selected={item.selected}
                          quickSuggestions={queue.quickSuggestions}
                          onActivate={setActiveLocalId}
                          onToggleSelected={queue.toggleSelected}
                          onRemove={queue.removeItem}
                          onOptimize={(localId) =>
                            void queue.optimizeItem(localId)
                          }
                          onChooseGame={queue.assignGame}
                        />
                      ))}
                    </div>
                  </div>

                  <aside
                    className={
                      "border-line bg-paper-2 w-full shrink-0 rounded-md border p-3 lg:max-h-full lg:w-[340px] lg:overflow-y-auto"
                    }
                  >
                    <p
                      className={
                        "text-foreground m-0 text-sm font-semibold"
                      }
                    >
                      {t("captures.upload.photoDetailsTitle")}
                    </p>
                    <p className={"text-muted m-0 mt-0.5 text-xs"}>
                      {t("captures.upload.photoDetailsHint")}
                    </p>

                    {selectedEditableItems.length > 1 && (
                      <Button
                        type={"button"}
                        variant={"default"}
                        size={"xs"}
                        fullWidth
                        className={"mt-2"}
                        disabled={!activeItem}
                        onClick={handleApplyDetailsToSelected}
                      >
                        {t("captures.upload.applyToSelected", {
                          count: selectedEditableItems.length,
                        })}
                      </Button>
                    )}

                    <div className={"mt-2"}>
                      <p
                        className={
                          "text-muted m-0 mb-1 text-xs font-semibold uppercase tracking-wide"
                        }
                      >
                        {t("captures.upload.gameLabel")}
                      </p>
                      <CaptureGamePickerPopover
                        fullWidth
                        value={activeGame}
                        onSelect={(game) => {
                          if (activeItem) {
                            queue.assignGame(activeItem.localId, game);
                          }
                        }}
                        quickSuggestions={queue.quickSuggestions}
                        disabled={!activeItem}
                      />
                    </div>

                    <div className={"mt-2"}>
                      <p
                        className={
                          "text-muted m-0 mb-1 text-xs font-semibold uppercase tracking-wide"
                        }
                      >
                        {captionLabel}
                      </p>
                      <Textarea
                        value={captionValue}
                        onChange={(event) =>
                          handleCaptionChange(event.currentTarget.value)
                        }
                        maxLength={CAPTURE_UPLOAD_CAPTION_MAX}
                        autosize
                        minRows={2}
                        maxRows={4}
                        size={"xs"}
                        disabled={!activeItem}
                        placeholder={t(
                          "captures.upload.captionPlaceholder",
                        )}
                        aria-label={captionLabel}
                      />
                    </div>

                    <div className={"mt-2"}>
                      <p
                        className={
                          "text-muted m-0 mb-1 text-xs font-semibold uppercase tracking-wide"
                        }
                      >
                        {t("captures.visibility.label")}
                      </p>
                      <SegmentedControl
                        fullWidth
                        size={"xs"}
                        value={visibility}
                        disabled={!activeItem}
                        onChange={(value) => {
                          if (!activeItem) return;

                          queue.updateItem(activeItem.localId, {
                            visibility: value as CaptureVisibilityValue,
                          });
                        }}
                        data={VISIBILITY_OPTIONS.map((option) => ({
                          value: option,
                          label: t(getVisibilityLabelKey(option)),
                        }))}
                      />
                    </div>

                    <div
                      className={
                        "border-line bg-paper-3 mt-2 flex items-center justify-between gap-3 rounded-md border p-2"
                      }
                    >
                      <span className={"text-foreground text-sm"}>
                        {t("captures.upload.pinOnPublish")}
                      </span>
                      <Switch
                        checked={pinToShowcase}
                        aria-label={t("captures.upload.pinOnPublish")}
                        onChange={(event) =>
                          setPinToShowcase(event.currentTarget.checked)
                        }
                      />
                    </div>

                    <div className={"mt-2"}>
                      <p
                        className={
                          "text-muted m-0 mb-1 text-xs font-semibold uppercase tracking-wide"
                        }
                      >
                        {t("captures.viewer.momentsSection")}
                      </p>
                      <div className={"flex flex-wrap gap-1.5"}>
                        {CAPTURE_MOMENTS.map((moment) => (
                          <CaptureMomentChip
                            key={moment}
                            moment={moment}
                            size={"xs"}
                            active={(activeItem?.moments ?? []).includes(
                              moment,
                            )}
                            onClick={
                              activeItem ? toggleActiveMoment : undefined
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div
                      className={
                        "border-line bg-paper-3 mt-2 rounded-md border p-2"
                      }
                    >
                      <div
                        className={
                          "flex items-start justify-between gap-3"
                        }
                      >
                        <div className={"min-w-0"}>
                          <p
                            className={
                              "text-foreground m-0 text-sm font-semibold"
                            }
                          >
                            {t("captures.upload.containsSpoiler")}
                          </p>
                          <p
                            className={"text-muted m-0 mt-0.5 text-xs"}
                          >
                            {t("captures.upload.spoilerDescription", {
                              hours: spoilerHours,
                            })}
                          </p>
                        </div>
                        <Switch
                          checked={isSpoiler}
                          disabled={!activeItem}
                          aria-label={t(
                            "captures.upload.containsSpoiler",
                          )}
                          onChange={(event) => {
                            if (!activeItem) return;

                            queue.updateItem(activeItem.localId, {
                              isSpoiler: event.currentTarget.checked,
                            });
                          }}
                        />
                      </div>

                      <div
                        className={
                          "mt-2 flex flex-wrap items-end gap-2"
                        }
                      >
                        <NumberInput
                          className={"min-w-[140px] flex-1"}
                          size={"xs"}
                          label={t(
                            "captures.upload.spoilerThresholdHours",
                          )}
                          value={spoilerHours}
                          min={1}
                          max={999}
                          suffix={" h"}
                          disabled={!activeItem}
                          onChange={handleSpoilerHoursChange}
                        />
                      </div>
                    </div>
                  </aside>
                </div>
              </>
            )}

            {isEmptyInitial && steamPreviewPanel}
          </div>
        )}
      </div>

      <footer
        className={
          "border-line bg-paper-1 flex flex-wrap items-center justify-between gap-3 border-t px-6 py-3"
        }
      >
        <div className={"min-w-0 flex-1"}>
          {queue.quota != null && (
            <>
              <div
                className={
                  "text-muted flex items-center justify-between gap-2 text-xs"
                }
              >
                <span className={"min-w-0 truncate"}>
                  {t("captures.upload.quotaBar", {
                    used: formatCaptureBytes(usedBytes, language),
                    limit: formatCaptureBytes(limitBytes, language),
                  })}
                </span>
                <span className={"shrink-0 tabular-nums"}>{quotaPercent}%</span>
              </div>
              <Progress
                value={quotaPercent}
                color={"brand"}
                size={"xs"}
                radius={"xl"}
                className={"mt-1"}
                aria-label={t("captures.upload.quotaBar", {
                  used: formatCaptureBytes(usedBytes, language),
                  limit: formatCaptureBytes(limitBytes, language),
                })}
              />
            </>
          )}
          {(showFooterPending || showFooterUpsell) && (
            <div
              className={
                "text-muted mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs"
              }
            >
              {showFooterPending && (
                <span>
                  {t("captures.upload.quotaPending", {
                    count: pendingFooterCount,
                  })}
                </span>
              )}
              {showFooterPending && showFooterUpsell && (
                <span aria-hidden>·</span>
              )}
              {showFooterUpsell && (
                <span>{t("captures.upload.supporterUpsellShort")}</span>
              )}
            </div>
          )}

          <div
            role={"status"}
            aria-live={"polite"}
            aria-atomic={"true"}
            className={
              "text-muted mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs"
            }
          >
            {(queue.items.length > 0 || footerSummaryPublished > 0) && (
              <>
                {queue.uploadingCount > 0 && (
                  <span>
                    {t("captures.upload.summaryUploading", {
                      count: queue.uploadingCount,
                    })}
                  </span>
                )}
                {queue.waitingCount > 0 && (
                  <span className={"text-status-warning-text"}>
                    {t("captures.upload.summaryWaiting", {
                      count: queue.waitingCount,
                    })}
                  </span>
                )}
                {queue.processingCount > 0 && (
                  <span>
                    {t("captures.upload.summaryProcessing", {
                      count: queue.processingCount,
                    })}
                  </span>
                )}
                {queue.publishableItems.length > 0 && (
                  <span>
                    {t("captures.upload.summaryReady", {
                      count: queue.publishableItems.length,
                    })}
                  </span>
                )}
                {footerSummaryPublished > 0 && (
                  <span>
                    {t("captures.upload.summaryPublished", {
                      count: footerSummaryPublished,
                    })}
                  </span>
                )}
                {queue.failedItems.length > 0 && (
                  <span className={"text-status-danger-text"}>
                    {t("captures.upload.summaryFailed", {
                      count: queue.failedItems.length,
                    })}
                  </span>
                )}
              </>
            )}
          </div>

          {queue.waitingCount > 0 && queue.uploadingCount === 0 && (
            <p className={"text-muted m-0 mt-1 text-xs"}>
              {t("captures.upload.waitingHint")}
            </p>
          )}

          {!isSettling && queue.processingCount > 0 && (
            <p className={"text-muted m-0 mt-1 text-xs"}>
              {t("captures.upload.backgroundHint")}
            </p>
          )}
        </div>

        <div className={"flex items-center gap-2"}>
          <Button
            type={"button"}
            variant={"default"}
            onClick={onClose}
            disabled={isSettling}
          >
            {t("actions.cancel")}
          </Button>
          {showPublishButton && (
            <Button
              type={"button"}
              color={"brand"}
              onClick={() => void handlePublish()}
              disabled={queue.publishableItems.length === 0}
            >
              {t("captures.upload.publishReady", {
                count: queue.publishableItems.length,
              })}
            </Button>
          )}
          {!showQuotaCard && isSettling && (
            <Button
              type={"button"}
              color={"brand"}
              disabled
              leftSection={<Loader size={14} />}
            >
              {queue.waitingCount > 0 && queue.uploadingCount === 0
                ? t("captures.upload.statusWaiting")
                : t("captures.upload.footerPublishing")}
            </Button>
          )}
          {showDoneButton && (
            <Button type={"button"} color={"brand"} onClick={onClose}>
              {t("captures.upload.done")}
            </Button>
          )}
        </div>
      </footer>

      {isDraggingFiles && (
        <div
          aria-hidden
          className={
            "border-brand/60 bg-paper-1/90 text-foreground pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center backdrop-blur-sm"
          }
        >
          <IconCloudUpload size={32} className={"text-brand-4"} aria-hidden />
          <p className={"m-0 text-base font-semibold"}>
            {t("captures.upload.dropAnywhere")}
          </p>
          <p className={"text-muted m-0 text-xs"}>
            {t("captures.upload.dropzoneHint")}
          </p>
        </div>
      )}

      <input
        ref={browseInputRef}
        type={"file"}
        multiple
        accept={CAPTURE_ACCEPTED_FILE_ACCEPT}
        className={"hidden"}
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          queue.addFiles(Array.from(event.currentTarget.files ?? []), "upload");
          event.currentTarget.value = "";
        }}
      />
      <input
        ref={steamFolderInputRef}
        type={"file"}
        multiple
        accept={CAPTURE_ACCEPTED_FILE_ACCEPT}
        className={"hidden"}
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          queue.addFiles(
            Array.from(event.currentTarget.files ?? []),
            "steam_public",
          );
          event.currentTarget.value = "";
        }}
      />
      <input
        ref={consoleInputRef}
        type={"file"}
        multiple
        accept={CAPTURE_ACCEPTED_FILE_ACCEPT}
        className={"hidden"}
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          queue.addFiles(
            Array.from(event.currentTarget.files ?? []),
            "console",
          );
          event.currentTarget.value = "";
        }}
      />
    </div>
  );
}
