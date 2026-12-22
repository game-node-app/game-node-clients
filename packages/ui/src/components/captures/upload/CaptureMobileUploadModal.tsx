import { CaptureSignatureSwitch } from "./CaptureSignatureSwitch";
import { useEffect, useRef, useState } from "react";
import {
  Button,
  CloseButton,
  Loader,
  NumberInput,
  Progress,
  Switch,
  Textarea,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconAlertTriangle,
  IconCamera,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconAdjustmentsHorizontal,
  IconChevronRight,
  IconPhoto,
  IconPlus,
} from "@tabler/icons-react";
import { cn } from "#@/util";
import { Modal } from "#@/util";
import { CapturePhotoEditorModal } from "../edit/CapturePhotoEditorModal";
import { CaptureMomentChip } from "../primitives/CaptureMomentChip";
import { isCaptureEditSupported } from "../util/captureEditRenderer";
import {
  CapturePartialFailureCard,
  CaptureQuotaFullCard,
} from "../primitives/CaptureEdgeStates";
import {
  CAPTURE_MOMENTS,
  formatCapturePlaytimeHours,
  type CaptureMomentFilter,
  type CaptureMomentValue,
  type CaptureVisibilityValue,
} from "../util/captureConstants";
import {
  CAPTURE_ACCEPTED_FILE_ACCEPT,
  CAPTURE_DEFAULT_SPOILER_THRESHOLD_HOURS,
  CAPTURE_UPLOAD_CAPTION_MAX,
  isCaptureItemEditable,
  type CapturePublishOutcome,
  type CaptureUploadModalProps,
  type QueuedCaptureItem,
} from "./captureUploadTypes";
import { CaptureGamePickerPopover } from "./CaptureGamePickerPopover";
import { useCaptureUploadQueue } from "./useCaptureUploadQueue";

type MobileStep = "picker" | "publish";

const MOBILE_PUBLISH_SHEET_BREAKPOINTS = [0, 0.75, 1];
const MOBILE_PUBLISH_SHEET_INITIAL_BREAKPOINT = 0.75;

const VISIBILITIES: CaptureVisibilityValue[] = [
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

interface MobileCaptureTileProps {
  item: QueuedCaptureItem;
  /** 1-based position in the selection tray; 0 when deselected. */
  selectionNumber: number;
  onToggle: (localId: string) => void;
  onOptimize: (localId: string) => void;
}

function MobileCaptureTile({
  item,
  selectionNumber,
  onToggle,
  onOptimize,
}: MobileCaptureTileProps) {
  const { t } = useTranslation();
  const isSelected = selectionNumber > 0;
  const isBusy = item.status === "detecting" || item.status === "optimizing";

  return (
    <div
      data-status={item.status}
      className={cn(
        "bg-paper-3 relative aspect-square overflow-hidden rounded-md",
        isSelected ? "ring-brand ring-2" : "border-line border",
        item.status === "too_large" && "ring-2 ring-status-danger-strong",
      )}
    >
      <button
        type={"button"}
        onClick={() => onToggle(item.localId)}
        aria-pressed={isSelected}
        aria-label={item.file.name}
        className={
          "focus-visible:ring-focus absolute inset-0 h-full w-full focus-visible:outline-none focus-visible:ring-2"
        }
      >
        {item.previewUrl ? (
          <img
            src={item.previewUrl}
            alt={item.caption || item.file.name}
            loading={"lazy"}
            decoding={"async"}
            className={"h-full w-full object-cover"}
          />
        ) : (
          <span className={"text-muted grid h-full w-full place-items-center"}>
            <IconPhoto size={18} aria-hidden />
          </span>
        )}

        {isBusy && (
          <span
            className={
              "bg-media-scrim/50 absolute inset-0 grid place-items-center"
            }
          >
            <Loader size={"sm"} color={"brand"} />
          </span>
        )}

        {item.status === "needs_game" ? (
          <span
            className={
              "bg-paper-1/90 text-status-warning-text absolute bottom-1 left-1 inline-flex max-w-[calc(100%-16px)] items-center gap-0.5 truncate rounded px-1 py-0.5 text-[10px] font-semibold"
            }
          >
            <IconAlertTriangle size={10} aria-hidden className={"shrink-0"} />
            <span className={"truncate"}>
              {t("captures.upload.needsGameBadge")}
            </span>
          </span>
        ) : item.status !== "too_large" && item.gameName != null ? (
          <span
            className={
              "bg-media-scrim/70 text-media absolute bottom-1 left-1 max-w-[calc(100%-16px)] truncate rounded px-1 py-0.5 text-[10px] font-medium"
            }
          >
            {item.gameName}
          </span>
        ) : null}

        {isSelected ? (
          <span
            className={
              "bg-brand text-on-brand absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold leading-none"
            }
          >
            {selectionNumber}
          </span>
        ) : (
          <span
            aria-hidden
            className={
              "border-media/80 absolute right-1 top-1 h-4 w-4 rounded-full border-2"
            }
          />
        )}
      </button>

      {item.status === "too_large" && (
        <button
          type={"button"}
          onClick={() => onOptimize(item.localId)}
          className={
            "bg-paper-1 text-status-danger-text focus-visible:ring-focus absolute inset-x-1 bottom-1 z-10 cursor-pointer rounded px-1 py-0.5 text-[10px] font-semibold focus-visible:outline-none focus-visible:ring-2"
          }
        >
          {t("captures.upload.optimize")}
        </button>
      )}
    </div>
  );
}

/**
 * M3 / M4 mobile flow: a fullscreen, system-photo-picker-first upload with a
 * bottom publish sheet. The picker keeps the selected order visible, and the
 * sheet applies game, caption, moments and spoiler rules to the selection.
 */
export function CaptureMobileUploadModal(props: CaptureUploadModalProps) {
  const { opened, onClose } = props;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      fullScreen
      padding={0}
      classNames={{
        content: "bg-paper-0",
        body: "p-0",
      }}
    >
      {opened && <CaptureMobileUploadContent {...props} />}
    </Modal>
  );
}

function CaptureMobileUploadContent({
  onClose,
  defaultGame,
  onPublished,
  onRequestCrop,
  onNavigateManageCaptures,
  onNavigateSupporter,
  initialFiles,
  forPost = false,
  onDraftContentChange,
  onDraftCountChange,
}: CaptureUploadModalProps) {
  const { t } = useTranslation();
  const queue = useCaptureUploadQueue({ defaultGame, forPost });
  const sendLabel = (count: number) =>
    forPost
      ? t("captures.upload.send", { count })
      : queue.publishableItems.length === queue.items.length
        ? t("feed.composer.publish")
        : t("captures.upload.publishReady", { count });
  const initialFilesAppliedRef = useRef(false);

  useEffect(() => {
    if (initialFilesAppliedRef.current) return;
    initialFilesAppliedRef.current = true;
    if (initialFiles && initialFiles.length > 0) {
      queue.addFiles([...initialFiles], "mobile");
    }
    // oxlint-disable-next-line react/exhaustive-deps -- seed only once per mounted upload surface
  }, [initialFiles]);

  useEffect(() => {
    onDraftContentChange?.(queue.items.length > 0);
    onDraftCountChange?.(queue.items.length);
  }, [onDraftContentChange, onDraftCountChange, queue.items.length]);

  const [step, setStep] = useState<MobileStep>("picker");
  const [activeLocalId, setActiveLocalId] = useState<string | null>(null);
  const [editingLocalId, setEditingLocalId] = useState<string | null>(null);
  const [spoilerExpanded, setSpoilerExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const selectedItems = queue.selectedItems;
  const editableSelectedItems = selectedItems.filter(isCaptureItemEditable);
  const isPublishStep =
    step === "publish" &&
    (selectedItems.length > 0 || queue.publishedTotal > 0);

  const explicitActiveItem =
    activeLocalId != null
      ? selectedItems.find((item) => item.localId === activeLocalId)
      : undefined;
  const activeItem =
    explicitActiveItem ?? editableSelectedItems[0] ?? selectedItems[0] ?? null;
  const activeIndex = activeItem
    ? selectedItems.findIndex((item) => item.localId === activeItem.localId)
    : -1;

  const activeGame =
    activeItem && activeItem.gameId != null && activeItem.gameName != null
      ? {
          id: activeItem.gameId,
          name: activeItem.gameName,
          coverUrl: activeItem.gameCoverUrl,
        }
      : null;

  const isSpoiler = activeItem?.isSpoiler ?? false;
  const spoilerHours =
    activeItem?.spoilerThresholdHours ??
    CAPTURE_DEFAULT_SPOILER_THRESHOLD_HOURS;
  const visibility: CaptureVisibilityValue = activeItem?.visibility ?? "public";
  const activeCaption = activeItem?.caption ?? "";
  const captionLabel = t("captures.upload.captionLabel", {
    index: activeIndex + 1,
    total: selectedItems.length,
    count: activeCaption.length,
  });

  const selectedCount = selectedItems.length;
  const selectedNeedsGameCount = selectedItems.filter(
    (item) => item.status === "needs_game",
  ).length;
  const readyCount = queue.publishableItems.length;
  const publishedTotal = queue.publishedTotal;
  const gameHours = activeItem
    ? formatCapturePlaytimeHours(activeItem.playtimeMinutes)
    : null;

  const showQuotaCard = queue.isQuotaFull || queue.quotaBlocked;
  const hasPartialFailure = queue.failedItems.length > 0;
  const isSettling = queue.isPublishing || queue.isUploadingOrWaiting;
  const controlsDisabled =
    !activeItem || !isCaptureItemEditable(activeItem) || isSettling;
  const canPublish = !isSettling && !showQuotaCard && readyCount > 0;
  const hasBackgroundWork =
    queue.processingCount > 0 ||
    queue.publishedCount > 0 ||
    publishedTotal > 0 ||
    queue.failedItems.length > 0;
  const showDoneButton = !isSettling && readyCount === 0 && hasBackgroundWork;
  const showSuccessPanel = selectedCount === 0 && publishedTotal > 0;
  const footerSummaryPublished = Math.max(queue.publishedCount, publishedTotal);
  const showUnreadyHint = selectedCount > 0 && readyCount < selectedCount;
  const unreadyHint =
    selectedNeedsGameCount > 0
      ? t("captures.upload.mobileUnreadyHint", {
          count: selectedNeedsGameCount,
        })
      : t("captures.upload.mobileReadySummary", {
          ready: readyCount,
          total: selectedCount,
        });

  const totalBytes = selectedItems.reduce(
    (total, item) => total + item.file.size,
    0,
  );
  const loadedBytes = selectedItems.reduce(
    (total, item) => total + item.uploadedBytes,
    0,
  );
  const overallProgress =
    totalBytes > 0
      ? Math.min(100, Math.round((loadedBytes / totalBytes) * 100))
      : 0;

  const handleOutcome = (outcome: CapturePublishOutcome) => {
    if (outcome.published.length === 0) return;

    onPublished?.(outcome.published);
    // The next step is in the picker below, so nothing is left to do here.
    if (
      forPost &&
      outcome.failed.length === 0 &&
      !outcome.quotaBlocked &&
      outcome.remainingCount === 0
    ) {
      onClose();
    }
  };

  const handlePublish = async () => {
    const outcome = await queue.publishSelected(false);
    handleOutcome(outcome);
  };

  const handleRetryFailed = async () => {
    const outcome = await queue.retryFailed(false);
    handleOutcome(outcome);
  };

  const handleFilesPicked = (files: File[]) => {
    queue.addFiles(files, "mobile");
  };

  const handleToggle = (localId: string) => {
    queue.toggleSelected(localId);
  };

  const toggleMoment = (moment: CaptureMomentFilter) => {
    if (!activeItem || controlsDisabled) return;

    const next = activeItem.moments.includes(moment as CaptureMomentValue)
      ? activeItem.moments.filter((entry) => entry !== moment)
      : [...activeItem.moments, moment as CaptureMomentValue];

    queue.updateItem(activeItem.localId, {
      moments: CAPTURE_MOMENTS.filter((entry) => next.includes(entry)),
    });
  };

  const cycleVisibility = () => {
    if (!activeItem || controlsDisabled) return;

    const index = VISIBILITIES.indexOf(visibility);
    const next = VISIBILITIES[(index + 1) % VISIBILITIES.length];
    queue.updateItem(activeItem.localId, { visibility: next });
  };

  const openPublishStep = () => {
    setActiveLocalId(selectedItems[0]?.localId ?? null);
    setStep("publish");
  };

  const publishSheetTitle = showSuccessPanel
    ? forPost
      ? t("captures.upload.sent", { count: publishedTotal })
      : t("captures.upload.mobilePublishedTitle")
    : forPost
      ? sendLabel(selectedCount)
      : t("captures.upload.mobilePublishTitle", { count: selectedCount });

  const selectionNumber = (item: QueuedCaptureItem) => {
    const index = selectedItems.findIndex(
      (entry) => entry.localId === item.localId,
    );

    return index === -1 ? 0 : index + 1;
  };

  return (
    <div className={"bg-paper-0 text-foreground flex min-h-[100dvh] flex-col"}>
      <div
        aria-hidden={isPublishStep || undefined}
        className={"flex min-h-0 flex-1 flex-col"}
      >
        <header
          className={
            "border-line bg-paper-1/95 sticky top-0 z-30 flex items-center gap-2 border-b px-4 pb-3 pt-[calc(12px+env(safe-area-inset-top,0px))] backdrop-blur"
          }
        >
          <h2
            className={
              "text-foreground m-0 min-w-0 flex-1 truncate text-sm font-semibold"
            }
          >
            {t("captures.upload.mobilePickerTitle")}
          </h2>

          <CloseButton
            aria-label={t("actions.close")}
            onClick={onClose}
            disabled={isSettling}
            className={"text-muted hover:text-foreground"}
          />
        </header>

        <div className={"flex min-h-0 flex-1 flex-col"}>
          <div
            className={
              "flex flex-1 flex-col px-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))] pt-3"
            }
          >
            {queue.items.length === 0 ? (
              <div
                className={
                  "flex flex-1 flex-col items-center justify-center px-6 py-12 text-center"
                }
              >
                <span
                  aria-hidden
                  className={
                    "bg-paper-2 text-muted grid h-16 w-16 place-items-center rounded-full"
                  }
                >
                  <IconPhoto size={24} />
                </span>
                <div className={"mt-5 flex w-full max-w-xs flex-col gap-2"}>
                  <Button
                    type={"button"}
                    color={"brand"}
                    radius={"xl"}
                    size={"md"}
                    fullWidth
                    classNames={{ label: "whitespace-normal leading-tight" }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {t("captures.upload.mobileSelectPhotos")}
                  </Button>
                  <Button
                    type={"button"}
                    variant={"default"}
                    radius={"xl"}
                    size={"md"}
                    fullWidth
                    leftSection={<IconCamera size={18} aria-hidden />}
                    onClick={() => cameraInputRef.current?.click()}
                  >
                    {t("captures.upload.mobileTakePhoto")}
                  </Button>
                </div>
                <p className={"text-muted m-0 mt-3 text-xs"}>
                  {t("captures.upload.dropzoneHint")}
                </p>
                <p className={"text-muted m-0 mt-1 text-xs"}>
                  {t("captures.upload.mobilePrivacyNote")}
                </p>
              </div>
            ) : (
              <div className={"mt-1 flex-1"}>
                <div className={"grid grid-cols-3 gap-1.5"}>
                  <button
                    type={"button"}
                    onClick={() => fileInputRef.current?.click()}
                    className={
                      "border-line text-muted hover:text-foreground focus-visible:ring-focus grid aspect-square place-items-center rounded-md border border-dashed text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2"
                    }
                  >
                    <span className={"flex flex-col items-center gap-1"}>
                      <IconPlus size={18} aria-hidden />
                      {t("captures.upload.addMore")}
                    </span>
                  </button>
                  <button
                    type={"button"}
                    onClick={() => cameraInputRef.current?.click()}
                    className={
                      "border-line text-muted hover:text-foreground focus-visible:ring-focus grid aspect-square place-items-center rounded-md border border-dashed text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2"
                    }
                  >
                    <span className={"flex flex-col items-center gap-1"}>
                      <IconCamera size={18} aria-hidden />
                      {t("captures.upload.mobileTakePhoto")}
                    </span>
                  </button>

                  {queue.items.map((item) => (
                    <MobileCaptureTile
                      key={item.localId}
                      item={item}
                      selectionNumber={selectionNumber(item)}
                      onToggle={handleToggle}
                      onOptimize={(localId) => void queue.optimizeItem(localId)}
                    />
                  ))}
                </div>
              </div>
            )}

            {selectedCount > 0 && (
              <div
                className={
                  "border-line bg-paper-1/95 sticky bottom-0 z-20 mt-4 -mx-4 border-t px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] backdrop-blur"
                }
              >
                {readyCount < selectedCount && (
                  <p className={"text-muted m-0 mb-2 text-xs"}>
                    {t("captures.upload.mobileReadySummary", {
                      ready: readyCount,
                      total: selectedCount,
                    })}
                  </p>
                )}

                <div className={"flex items-center gap-3"}>
                  <div className={"flex shrink-0 -space-x-2"}>
                    {selectedItems.slice(0, 3).map((item) => (
                      <span
                        key={item.localId}
                        className={
                          "border-paper-1 bg-paper-3 h-9 w-9 overflow-hidden rounded-sm border-2"
                        }
                      >
                        {item.previewUrl ? (
                          <img
                            src={item.previewUrl}
                            alt={""}
                            className={"h-full w-full object-cover"}
                          />
                        ) : null}
                      </span>
                    ))}
                    {selectedCount > 3 && (
                      <span
                        className={
                          "border-paper-1 bg-paper-3 text-muted grid h-9 w-9 place-items-center rounded-sm border-2 text-xs font-semibold"
                        }
                      >
                        {`+${selectedCount - 3}`}
                      </span>
                    )}
                  </div>

                  <Button
                    type={"button"}
                    color={"brand"}
                    radius={"xl"}
                    size={"sm"}
                    className={"ml-auto"}
                    onClick={openPublishStep}
                  >
                    {t("captures.upload.mobileNext", {
                      count: selectedCount,
                    })}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {isPublishStep && (
        <Modal
          opened
          onClose={() => setStep("picker")}
          withCloseButton={false}
          dialogLabel={publishSheetTitle}
          padding={0}
          breakpoints={MOBILE_PUBLISH_SHEET_BREAKPOINTS}
          initialBreakpoint={MOBILE_PUBLISH_SHEET_INITIAL_BREAKPOINT}
          expandToScroll={false}
          classNames={{
            content: "bg-paper-1",
            body: "p-0",
          }}
          styles={{
            inner: { padding: 0, alignItems: "flex-end" },
            content: {
              height: "75dvh",
              maxHeight: "75dvh",
              borderRadius: "20px 20px 0 0",
              background: "var(--gn-paper-1)",
            },
            body: { height: "100%", padding: 0, overflowY: "auto" },
          }}
        >
          <div
            data-slot={"capture-publish-sheet"}
            className={"bg-paper-1 text-foreground flex w-full flex-col"}
            style={{ minHeight: "100%" }}
          >
            <header
              className={
                "border-line bg-paper-1/95 sticky top-0 z-30 flex flex-col gap-2 border-b px-4 pb-3 pt-2 backdrop-blur"
              }
            >
              <span
                aria-hidden
                className={"bg-line-strong mx-auto block h-1 w-10 rounded-full"}
              />
              <div className={"flex items-center gap-2"}>
                <button
                  type={"button"}
                  onClick={() => setStep("picker")}
                  aria-label={t("actions.goBack")}
                  className={
                    "text-muted hover:text-foreground focus-visible:ring-focus -ml-1 rounded p-1 focus-visible:outline-none focus-visible:ring-2"
                  }
                >
                  <IconChevronLeft size={18} aria-hidden />
                </button>
                <h2
                  className={
                    "text-foreground m-0 min-w-0 flex-1 truncate text-sm font-semibold"
                  }
                >
                  {publishSheetTitle}
                </h2>
                <CloseButton
                  aria-label={t("actions.close")}
                  onClick={onClose}
                  disabled={isSettling}
                  className={"text-muted hover:text-foreground"}
                />
              </div>
            </header>

            <div className={"flex flex-1 flex-col px-4 pb-4 pt-3"}>
              <div className={"flex gap-2 overflow-x-auto pb-1"}>
                {selectedItems.map((item, index) => {
                  const needsGame = item.status === "needs_game";

                  return (
                    <button
                      key={item.localId}
                      type={"button"}
                      onClick={() => setActiveLocalId(item.localId)}
                      aria-pressed={activeItem?.localId === item.localId}
                      aria-label={
                        needsGame
                          ? `${item.file.name} · ${t(
                              "captures.upload.needsGameBadge",
                            )}`
                          : item.file.name
                      }
                      data-status={item.status}
                      data-needs-game={needsGame || undefined}
                      className={cn(
                        "bg-paper-3 focus-visible:ring-focus relative h-14 w-14 shrink-0 overflow-hidden rounded-sm focus-visible:outline-none focus-visible:ring-2",
                        activeItem?.localId === item.localId
                          ? "ring-brand ring-2"
                          : "border-line border",
                      )}
                    >
                      {item.previewUrl ? (
                        <img
                          src={item.previewUrl}
                          alt={""}
                          className={"h-full w-full object-cover"}
                        />
                      ) : null}
                      {needsGame && (
                        <span
                          aria-hidden
                          className={
                            "bg-paper-1/90 text-status-warning-text absolute bottom-1 left-1 grid h-4 w-4 place-items-center rounded-full"
                          }
                        >
                          <IconAlertTriangle size={10} />
                        </span>
                      )}
                      <span
                        className={
                          "bg-brand text-on-brand absolute bottom-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-0.5 text-[9px] font-bold leading-none"
                        }
                      >
                        {index + 1}
                      </span>
                    </button>
                  );
                })}
              </div>

              {showSuccessPanel && (
                <div className={"flex flex-col items-center py-8 text-center"}>
                  <span
                    className={
                      "bg-status-success-text/15 text-status-success-text grid h-12 w-12 place-items-center rounded-full"
                    }
                  >
                    <IconCheck size={24} aria-hidden />
                  </span>
                  <p
                    className={
                      "text-foreground m-0 mt-3 text-base font-semibold"
                    }
                  >
                    {t(
                      forPost
                        ? "captures.upload.sent"
                        : "captures.upload.publishedSuccess",
                      { count: publishedTotal },
                    )}
                  </p>
                </div>
              )}

              {activeItem && !showSuccessPanel && (
                <>
                  <div
                    className={
                      "border-line bg-paper-2 mt-3 flex items-center gap-3 rounded-md border p-3"
                    }
                  >
                    <span
                      className={
                        "bg-paper-3 grid h-14 w-10 shrink-0 place-items-center overflow-hidden rounded-md"
                      }
                    >
                      {activeItem.gameCoverUrl ? (
                        <img
                          src={activeItem.gameCoverUrl}
                          alt={""}
                          loading={"lazy"}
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
                          "text-foreground m-0 truncate text-sm font-semibold"
                        }
                      >
                        {activeItem.gameName ?? t("captures.upload.whichGame")}
                      </p>
                      {gameHours != null && (
                        <p className={"text-muted m-0 text-xs"}>
                          {t("captures.upload.mobileSuggestedLibrary", {
                            hours: gameHours,
                          })}
                        </p>
                      )}
                    </div>

                    <CaptureGamePickerPopover
                      value={activeGame}
                      onSelect={(game) => {
                        if (!activeItem || controlsDisabled) return;

                        queue.assignGame(activeItem.localId, game);
                      }}
                      quickSuggestions={queue.quickSuggestions}
                      label={
                        activeGame
                          ? t("captures.upload.mobileChange")
                          : undefined
                      }
                      hideValue
                      size={"xs"}
                      disabled={controlsDisabled}
                    />
                  </div>

                  <div className={"mt-4"}>
                    {isCaptureEditSupported() && (
                      <Button
                        type={"button"}
                        variant={"default"}
                        size={"xs"}
                        fullWidth
                        className={"mb-3"}
                        leftSection={
                          <IconAdjustmentsHorizontal size={14} aria-hidden />
                        }
                        disabled={controlsDisabled}
                        onClick={() => setEditingLocalId(activeItem.localId)}
                      >
                        {t("captures.edit.editButton")}
                      </Button>
                    )}
                    <div className={"flex items-start justify-between gap-2"}>
                      <p className={"text-muted m-0 text-xs font-semibold"}>
                        {captionLabel}
                      </p>
                      {onRequestCrop && (
                        <button
                          type={"button"}
                          onClick={() =>
                            onRequestCrop(
                              activeItem.previewUrl,
                              activeItem.crop,
                              (crop) =>
                                queue.updateItem(activeItem.localId, {
                                  crop,
                                }),
                            )
                          }
                          disabled={controlsDisabled}
                          className={
                            "text-brand-4 focus-visible:ring-focus shrink-0 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
                          }
                        >
                          {t("captures.crop.cropButton")}
                        </button>
                      )}
                    </div>
                    <Textarea
                      className={"mt-1.5"}
                      value={activeCaption}
                      disabled={controlsDisabled}
                      onChange={(event) => {
                        if (controlsDisabled) return;

                        queue.updateItem(activeItem.localId, {
                          caption: event.currentTarget.value.slice(
                            0,
                            CAPTURE_UPLOAD_CAPTION_MAX,
                          ),
                        });
                      }}
                      maxLength={CAPTURE_UPLOAD_CAPTION_MAX}
                      autosize
                      minRows={2}
                      maxRows={4}
                      placeholder={t("captures.upload.captionPlaceholder")}
                      aria-label={captionLabel}
                    />
                  </div>

                  <div className={"mt-4"}>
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
                          active={activeItem.moments.includes(moment)}
                          onClick={controlsDisabled ? undefined : toggleMoment}
                        />
                      ))}
                    </div>
                  </div>

                  <div
                    className={
                      "border-line bg-paper-2 mt-4 rounded-md border p-3"
                    }
                  >
                    <div className={"flex items-center justify-between gap-3"}>
                      <div className={"min-w-0"}>
                        <p
                          className={
                            "text-foreground m-0 text-sm font-semibold"
                          }
                        >
                          {t("captures.upload.containsSpoiler")}
                        </p>
                        <button
                          type={"button"}
                          onClick={() =>
                            setSpoilerExpanded((current) => !current)
                          }
                          className={
                            "text-muted hover:text-foreground focus-visible:ring-focus m-0 mt-0.5 inline-flex items-center gap-1 rounded text-left text-xs focus-visible:outline-none focus-visible:ring-2"
                          }
                        >
                          {t("captures.upload.mobileSpoilerHint", {
                            hours: spoilerHours,
                          })}
                          <IconChevronDown
                            size={12}
                            aria-hidden
                            className={cn(
                              "transition-transform",
                              spoilerExpanded && "rotate-180",
                            )}
                          />
                        </button>
                      </div>
                      <Switch
                        checked={isSpoiler}
                        disabled={controlsDisabled}
                        aria-label={t("captures.upload.containsSpoiler")}
                        onChange={(event) => {
                          if (controlsDisabled) return;

                          queue.updateItem(activeItem.localId, {
                            isSpoiler: event.currentTarget.checked,
                          });
                        }}
                      />
                    </div>

                    {spoilerExpanded && (
                      <div className={"mt-3 space-y-2"}>
                        <NumberInput
                          size={"xs"}
                          label={t("captures.upload.spoilerThresholdHours")}
                          value={spoilerHours}
                          min={1}
                          max={999}
                          suffix={" h"}
                          disabled={controlsDisabled}
                          onChange={(value) => {
                            if (controlsDisabled) return;

                            const parsed =
                              typeof value === "number" ? value : Number(value);

                            if (!Number.isFinite(parsed)) return;

                            queue.updateItem(activeItem.localId, {
                              spoilerThresholdHours: Math.min(
                                999,
                                Math.max(1, parsed),
                              ),
                            });
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <CaptureSignatureSwitch
                    checked={activeItem.signature}
                    disabled={controlsDisabled}
                    onChange={(signature) =>
                      queue.updateItem(activeItem.localId, { signature })
                    }
                  />

                  {forPost ? (
                    <p className={"text-muted m-0 mt-3 text-sm"}>
                      {t("captures.upload.forPostPrivacy")}
                    </p>
                  ) : (
                    <div
                      className={
                        "border-line bg-paper-2 mt-3 flex items-center justify-between gap-3 rounded-md border p-3"
                      }
                    >
                      <span className={"text-muted text-sm"}>
                        {t("captures.visibility.label")}
                      </span>
                      <button
                        type={"button"}
                        onClick={cycleVisibility}
                        disabled={controlsDisabled}
                        className={
                          "text-foreground focus-visible:ring-focus inline-flex items-center gap-1 rounded text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
                        }
                      >
                        {t(getVisibilityLabelKey(visibility))}
                        <IconChevronRight size={14} aria-hidden />
                      </button>
                    </div>
                  )}
                </>
              )}

              {showQuotaCard && (
                <CaptureQuotaFullCard
                  className={"mt-3"}
                  usedBytes={queue.quota?.usedBytes ?? 0}
                  limitBytes={queue.quota?.limitBytes ?? 0}
                  totalCaptures={queue.quota?.totalCaptures ?? 0}
                  onManageCaptures={onNavigateManageCaptures ?? onClose}
                  onExploreSupporter={onNavigateSupporter}
                />
              )}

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

              {queue.isPublishing && (
                <div className={"mt-3"}>
                  <Progress
                    value={overallProgress}
                    color={"brand"}
                    size={"sm"}
                    radius={"xl"}
                    aria-label={sendLabel(readyCount)}
                  />
                  <p
                    className={
                      "text-muted m-0 mt-1 text-center text-xs tabular-nums"
                    }
                  >
                    {`${overallProgress}%`}
                  </p>
                </div>
              )}

              <div
                role={"status"}
                aria-live={"polite"}
                aria-atomic={"true"}
                className={
                  "text-muted mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs"
                }
              >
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
                {readyCount > 0 && (
                  <span>
                    {t("captures.upload.summaryReady", { count: readyCount })}
                  </span>
                )}
                {footerSummaryPublished > 0 && !showSuccessPanel && (
                  <span>
                    {t(
                      forPost
                        ? "captures.upload.sent"
                        : "captures.upload.summaryPublished",
                      { count: footerSummaryPublished },
                    )}
                  </span>
                )}
                {queue.failedItems.length > 0 && (
                  <span className={"text-status-danger-text"}>
                    {t("captures.upload.summaryFailed", {
                      count: queue.failedItems.length,
                    })}
                  </span>
                )}
              </div>

              {!isSettling && queue.processingCount > 0 && (
                <p className={"text-muted m-0 mt-1 text-center text-xs"}>
                  {t("captures.upload.backgroundHint")}
                </p>
              )}
            </div>

            <div
              className={
                "border-line bg-paper-1/95 sticky bottom-0 z-20 border-t px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] backdrop-blur"
              }
            >
              {showUnreadyHint && (
                <p
                  className={cn(
                    "m-0 text-center text-xs",
                    selectedNeedsGameCount > 0
                      ? "text-status-warning-text"
                      : "text-muted",
                  )}
                >
                  {unreadyHint}
                </p>
              )}
              {isSettling ? (
                <Button
                  type={"button"}
                  color={"brand"}
                  radius={"xl"}
                  fullWidth
                  size={"md"}
                  className={"mt-3"}
                  disabled
                  leftSection={<Loader size={16} />}
                >
                  {queue.waitingCount > 0 && queue.uploadingCount === 0
                    ? t("captures.upload.statusWaiting")
                    : t("captures.upload.footerPublishing")}
                </Button>
              ) : canPublish ? (
                <Button
                  type={"button"}
                  color={"brand"}
                  radius={"xl"}
                  fullWidth
                  size={"md"}
                  className={"mt-3"}
                  onClick={() => void handlePublish()}
                >
                  {sendLabel(readyCount)}
                </Button>
              ) : showDoneButton ? (
                <Button
                  type={"button"}
                  color={"brand"}
                  radius={"xl"}
                  fullWidth
                  size={"md"}
                  className={"mt-3"}
                  onClick={onClose}
                >
                  {t("captures.upload.done")}
                </Button>
              ) : (
                <Button
                  type={"button"}
                  color={"brand"}
                  radius={"xl"}
                  fullWidth
                  size={"md"}
                  className={"mt-3"}
                  disabled
                >
                  {forPost
                    ? sendLabel(selectedCount)
                    : t("feed.composer.publish")}
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}

      <input
        ref={fileInputRef}
        type={"file"}
        multiple
        accept={CAPTURE_ACCEPTED_FILE_ACCEPT}
        className={"hidden"}
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          handleFilesPicked(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = "";
        }}
      />
      {/*
        Dedicated camera input: Capacitor Android only opens the native camera
        when `capture` is enabled and `accept` contains "image/*".
       */}
      <input
        ref={cameraInputRef}
        type={"file"}
        accept={"image/*"}
        capture={"environment"}
        className={"hidden"}
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          handleFilesPicked(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = "";
        }}
      />
      {activeItem && (
        <CapturePhotoEditorModal
          opened={editingLocalId === activeItem.localId}
          onClose={() => setEditingLocalId(null)}
          file={activeItem.originalFile ?? activeItem.file}
          initialParams={activeItem.edit}
          onApply={(result) => {
            queue.applyEdit(activeItem.localId, result);
            setEditingLocalId(null);
          }}
        />
      )}
    </div>
  );
}
