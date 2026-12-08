import { useMemo, useRef, useState } from "react";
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
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconPhoto,
  IconPlus,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { cn } from "#@/util";
import { Modal } from "#@/util";
import { CaptureMomentChip } from "../primitives/CaptureMomentChip";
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
  type CapturePublishOutcome,
  type CaptureUploadModalProps,
  type QueuedCaptureItem,
} from "./captureUploadTypes";
import { CaptureGamePickerPopover } from "./CaptureGamePickerPopover";
import { useCaptureUploadQueue } from "./useCaptureUploadQueue";

type MobileStep = "picker" | "publish";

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

        {item.status !== "too_large" && item.gameName != null && (
          <span
            className={
              "bg-media-scrim/70 text-media absolute bottom-1 left-1 max-w-[calc(100%-16px)] truncate rounded px-1 py-0.5 text-[10px] font-medium"
            }
          >
            {item.gameName}
          </span>
        )}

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
}: CaptureUploadModalProps) {
  const { t } = useTranslation();
  const queue = useCaptureUploadQueue({ defaultGame });

  const [step, setStep] = useState<MobileStep>("picker");
  const [activeLocalId, setActiveLocalId] = useState<string | null>(null);
  const [spoilerExpanded, setSpoilerExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedItems = queue.selectedItems;
  const isPublishStep = step === "publish" && selectedItems.length > 0;

  const activeItem =
    selectedItems.find((item) => item.localId === activeLocalId) ??
    selectedItems[0];
  const activeIndex = activeItem
    ? selectedItems.findIndex((item) => item.localId === activeItem.localId)
    : -1;

  const batchGame = useMemo(() => {
    const withGame = selectedItems.filter(
      (item) => item.gameId != null && item.gameName != null,
    );

    if (withGame.length === 0) return null;

    const first = withGame[0];
    const sameGame = selectedItems.every(
      (item) => item.gameId === first.gameId,
    );

    return sameGame
      ? {
          id: first.gameId as number,
          name: first.gameName as string,
          coverUrl: first.gameCoverUrl,
        }
      : null;
  }, [selectedItems]);

  const isSpoiler = activeItem?.isSpoiler ?? false;
  const spoilerHours =
    activeItem?.spoilerThresholdHours ??
    CAPTURE_DEFAULT_SPOILER_THRESHOLD_HOURS;
  const visibility: CaptureVisibilityValue = activeItem?.visibility ?? "public";
  const activeCaption = activeItem?.caption ?? "";

  const selectedCount = selectedItems.length;
  const readyCount = queue.publishableItems.length;
  const gameHours = activeItem
    ? formatCapturePlaytimeHours(activeItem.playtimeMinutes)
    : null;

  const showQuotaCard = queue.isQuotaFull || queue.quotaBlocked;
  const hasPartialFailure = queue.failedItems.length > 0;
  const isSettling = queue.isPublishing || queue.isUploadingOrWaiting;
  const hasBackgroundWork =
    queue.processingCount > 0 ||
    queue.publishedItems.length > 0 ||
    queue.failedItems.length > 0;
  const canPublish =
    !isSettling &&
    !showQuotaCard &&
    readyCount > 0 &&
    readyCount === selectedCount;
  const showDoneButton = !isSettling && !canPublish && hasBackgroundWork;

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

    notifications.show({
      color: "brand",
      message: t("captures.upload.acceptedSuccess", {
        count: outcome.published.length,
      }),
    });
    onPublished?.(outcome.published);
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
    if (!activeItem) return;

    const next = activeItem.moments.includes(moment as CaptureMomentValue)
      ? activeItem.moments.filter((entry) => entry !== moment)
      : [...activeItem.moments, moment as CaptureMomentValue];

    queue.applyToSelected({
      moments: CAPTURE_MOMENTS.filter((entry) => next.includes(entry)),
    });
  };

  const cycleVisibility = () => {
    const index = VISIBILITIES.indexOf(visibility);
    const next = VISIBILITIES[(index + 1) % VISIBILITIES.length];
    queue.applyToSelected({ visibility: next });
  };

  const openPublishStep = () => {
    setActiveLocalId(selectedItems[0]?.localId ?? null);
    setStep("publish");
  };

  const selectionNumber = (item: QueuedCaptureItem) => {
    const index = selectedItems.findIndex(
      (entry) => entry.localId === item.localId,
    );

    return index === -1 ? 0 : index + 1;
  };

  return (
    <div className={"bg-paper-0 text-foreground flex min-h-[100dvh] flex-col"}>
      <header
        className={
          "border-line bg-paper-1/95 sticky top-0 z-30 flex items-center gap-2 border-b px-4 py-3 backdrop-blur"
        }
      >
        {isPublishStep && (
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
        )}

        <h2
          className={
            "text-foreground m-0 min-w-0 flex-1 truncate text-sm font-semibold"
          }
        >
          {!isPublishStep
            ? t("captures.upload.mobilePickerTitle")
            : t("captures.upload.mobilePublishTitle", {
                count: selectedCount,
              })}
        </h2>

        <CloseButton
          aria-label={t("actions.close")}
          onClick={onClose}
          disabled={isSettling}
          className={"text-muted hover:text-foreground"}
        />
      </header>

      {!isPublishStep ? (
        <div className={"flex flex-1 flex-col px-4 pb-4 pt-3"}>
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
              <Button
                type={"button"}
                color={"brand"}
                radius={"xl"}
                size={"md"}
                className={"mt-5"}
                onClick={() => fileInputRef.current?.click()}
              >
                {t("captures.upload.mobileSelectPhotos")}
              </Button>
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
                    {t("captures.upload.mobileAddMore")}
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
                "border-line bg-paper-1/95 sticky bottom-0 z-20 mt-4 -mx-4 border-t px-4 py-3 backdrop-blur"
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
      ) : (
        <div
          className={
            "relative flex min-h-[calc(100dvh-57px)] flex-col justify-end"
          }
        >
          <div
            aria-hidden
            className={
              "pointer-events-none absolute inset-0 overflow-hidden px-4 pt-3 opacity-40 blur-[2px]"
            }
          >
            <div className={"grid grid-cols-3 gap-1.5"}>
              {queue.items.map((item) => (
                <span
                  key={item.localId}
                  className={
                    "bg-paper-3 block aspect-square overflow-hidden rounded-md"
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
            </div>
          </div>
          <div
            aria-hidden
            className={"bg-paper-0/70 pointer-events-none absolute inset-0"}
          />

          <div
            className={
              "border-line bg-paper-1 relative max-h-[82dvh] w-full overflow-y-auto rounded-t-2xl border-t p-4"
            }
          >
            <span
              aria-hidden
              className={
                "bg-line-strong mx-auto mb-3 block h-1 w-10 rounded-full"
              }
            />

            <div className={"flex gap-2 overflow-x-auto pb-1"}>
              {selectedItems.map((item, index) => (
                <button
                  key={item.localId}
                  type={"button"}
                  onClick={() => setActiveLocalId(item.localId)}
                  aria-pressed={activeItem?.localId === item.localId}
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
                  <span
                    className={
                      "bg-brand text-on-brand absolute bottom-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-0.5 text-[9px] font-bold leading-none"
                    }
                  >
                    {index + 1}
                  </span>
                </button>
              ))}
            </div>

            {activeItem && (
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
                    {(activeItem.gameCoverUrl ?? batchGame?.coverUrl) ? (
                      <img
                        src={
                          activeItem.gameCoverUrl ?? batchGame?.coverUrl ?? ""
                        }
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
                      {batchGame?.name ??
                        activeItem.gameName ??
                        t("captures.upload.whichGame")}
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
                    value={batchGame}
                    onSelect={queue.assignGameToSelected}
                    quickSuggestions={queue.quickSuggestions}
                    label={t("captures.upload.mobileChange")}
                    size={"xs"}
                  />
                </div>

                <div className={"mt-4"}>
                  <div className={"flex items-start justify-between gap-2"}>
                    <p className={"text-muted m-0 text-xs font-semibold"}>
                      {t("captures.upload.mobileCaptionLabel", {
                        index: activeIndex + 1,
                        total: selectedCount,
                        count: activeCaption.length,
                      })}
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
                        className={
                          "text-brand-4 focus-visible:ring-focus shrink-0 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2"
                        }
                      >
                        {t("captures.crop.cropButton")}
                      </button>
                    )}
                  </div>
                  <Textarea
                    className={"mt-1.5"}
                    value={activeCaption}
                    onChange={(event) =>
                      queue.updateItem(activeItem.localId, {
                        caption: event.currentTarget.value.slice(
                          0,
                          CAPTURE_UPLOAD_CAPTION_MAX,
                        ),
                      })
                    }
                    maxLength={CAPTURE_UPLOAD_CAPTION_MAX}
                    autosize
                    minRows={2}
                    maxRows={4}
                    placeholder={t("captures.upload.captionPlaceholder")}
                    aria-label={t("captures.upload.captionSingleLabel")}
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
                        onClick={toggleMoment}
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
                        className={"text-foreground m-0 text-sm font-semibold"}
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
                      aria-label={t("captures.upload.containsSpoiler")}
                      onChange={(event) =>
                        queue.applyToSelected({
                          isSpoiler: event.currentTarget.checked,
                        })
                      }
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
                        onChange={(value) => {
                          const parsed =
                            typeof value === "number" ? value : Number(value);

                          if (!Number.isFinite(parsed)) return;

                          queue.applyToSelected({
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
                    className={
                      "text-foreground focus-visible:ring-focus inline-flex items-center gap-1 rounded text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
                    }
                  >
                    {t(getVisibilityLabelKey(visibility))}
                    <IconChevronRight size={14} aria-hidden />
                  </button>
                </div>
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
                onSaveDraft={queue.saveDraft}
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
                  aria-label={t("captures.upload.publishReady", {
                    count: readyCount,
                  })}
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
              {queue.publishedCount > 0 && (
                <span>
                  {t("captures.upload.summaryPublished", {
                    count: queue.publishedCount,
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
            </div>

            {!isSettling && queue.processingCount > 0 && (
              <p className={"text-muted m-0 mt-1 text-center text-xs"}>
                {t("captures.upload.backgroundHint")}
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
                loading
                disabled
              >
                {queue.waitingCount > 0 && queue.uploadingCount === 0
                  ? t("captures.upload.statusWaiting")
                  : t("captures.upload.footerPublishing")}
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
                onClick={() => void handlePublish()}
                disabled={!canPublish}
              >
                {t("captures.upload.mobilePublishTitle", {
                  count: selectedCount,
                })}
              </Button>
            )}
          </div>
        </div>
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
    </div>
  );
}
