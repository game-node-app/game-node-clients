import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import type {
  CaptureGameSummaryDto,
  CaptureQuotaResponseDto,
  CaptureResponseDto,
  DetectedCaptureFileDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getErrorMessage } from "#@/util/getErrorMessage";
import { optimizeCaptureFile } from "../util/captureClientOptimize";
import {
  CAPTURE_MAX_FILE_SIZE_BYTES,
  type CaptureSourceValue,
} from "../util/captureConstants";
import { saveCaptureUploadDraft } from "../util/captureDraftStorage";
import { useCaptureQuota } from "../hooks/useCaptureQuota";
import {
  getCaptureUploadErrorBody,
  isCaptureAlreadyImportedError,
  isCaptureDailyLimitError,
  isCaptureQuotaExceededError,
  useDetectCaptureContextMutation,
  useUploadCaptureMutation,
} from "../hooks/useCaptureMutations";
import {
  createCapturePreviewUrl,
  createQueuedCaptureItem,
  isCaptureItemPublishable,
  isCaptureItemSelectable,
  type CaptureDetectionMethod,
  type CaptureGameOption,
  type CapturePublishOutcome,
  type CaptureUploadSeed,
  type QueuedCaptureItem,
} from "./captureUploadTypes";

export interface UseCaptureUploadQueueOptions {
  /** Keeps the quota query idle while the upload surface is closed. */
  enabled?: boolean;
}

function normalizeDetectionMethod(value: unknown): CaptureDetectionMethod {
  return value === "steam_filename" ||
    value === "title_match" ||
    value === "unrecognized"
    ? value
    : "unrecognized";
}

function isFileStillTooLarge(file: File): boolean {
  return file.size > CAPTURE_MAX_FILE_SIZE_BYTES;
}

/**
 * State machine of the capture upload queue shared by W4 (desktop modal) and
 * M3/M4 (mobile picker + publish sheet).
 *
 * - Adds files with object-URL previews (revoked on remove/reset/unmount).
 * - Detects Steam AppIDs, playtime and quick suggestions in one batch call.
 * - Optimizes oversized files client-side to WebP under the 25 MB limit.
 * - Publishes sequentially with live progress, keeping every metadata field
 *   for retries after a partial failure or a full quota.
 */
export function useCaptureUploadQueue(
  options: UseCaptureUploadQueueOptions = {},
) {
  const { t } = useTranslation();
  const userId = useUserId();
  const [items, setItems] = useState<QueuedCaptureItem[]>([]);
  const [quickSuggestions, setQuickSuggestions] = useState<
    CaptureGameSummaryDto[]
  >([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [quotaBlocked, setQuotaBlocked] = useState(false);
  const objectUrls = useRef<Set<string>>(new Set());
  const publishingRef = useRef(false);

  const quotaQuery = useCaptureQuota({ enabled: options.enabled ?? true });
  const detectMutation = useDetectCaptureContextMutation();
  const uploadMutation = useUploadCaptureMutation();
  const detectAsync = detectMutation.mutateAsync;
  const uploadAsync = uploadMutation.mutateAsync;

  const updateItems = useCallback(
    (updater: (current: QueuedCaptureItem[]) => QueuedCaptureItem[]) => {
      setItems(updater);
    },
    [],
  );

  const updateItem = useCallback(
    (localId: string, patch: Partial<QueuedCaptureItem>) => {
      updateItems((current) =>
        current.map((item) =>
          item.localId === localId ? { ...item, ...patch } : item,
        ),
      );
    },
    [updateItems],
  );

  const trackPreviewUrl = useCallback((url: string) => {
    if (!url) return;
    objectUrls.current.add(url);
  }, []);

  const revokePreviewUrl = useCallback((url: string | null | undefined) => {
    if (!url) return;
    objectUrls.current.delete(url);

    if (
      typeof URL !== "undefined" &&
      typeof URL.revokeObjectURL === "function"
    ) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const revokeAllPreviewUrls = useCallback(() => {
    objectUrls.current.forEach((url) => {
      if (
        typeof URL !== "undefined" &&
        typeof URL.revokeObjectURL === "function"
      ) {
        URL.revokeObjectURL(url);
      }
    });
    objectUrls.current.clear();
  }, []);

  useEffect(() => revokeAllPreviewUrls, [revokeAllPreviewUrls]);

  const applyDetection = useCallback(
    (
      targets: { localId: string; filename: string }[],
      responseFiles: DetectedCaptureFileDto[],
      suggestions: CaptureGameSummaryDto[],
    ) => {
      const byFilename = new Map<string, DetectedCaptureFileDto>();

      responseFiles.forEach((file) => {
        if (file?.filename) byFilename.set(file.filename, file);
      });

      updateItems((current) =>
        current.map((item) => {
          const index = targets.findIndex(
            (target) => target.localId === item.localId,
          );

          if (index === -1) return item;

          const detected =
            byFilename.get(item.file.name) ?? responseFiles[index];
          const detectionMethod = normalizeDetectionMethod(
            detected?.detectionMethod,
          );
          const hasGame =
            detected?.gameId != null &&
            detected?.gameName != null &&
            detected?.gameName.length > 0;
          const isTooLarge = isFileStillTooLarge(item.file);

          return {
            ...item,
            gameId: detected?.gameId ?? null,
            gameName: detected?.gameName ?? null,
            gameCoverUrl: detected?.gameCoverUrl ?? null,
            platformLabel: detected?.platformLabel ?? null,
            // A pre-filled date (Steam import) wins over the detected one.
            capturedAt: item.capturedAt ?? detected?.capturedAt ?? null,
            playtimeMinutes: detected?.playtimeMinutes ?? null,
            achievementName: detected?.achievementName ?? null,
            detectionMethod: hasGame ? detectionMethod : "unrecognized",
            status: isTooLarge ? "too_large" : hasGame ? "ready" : "needs_game",
            selected: !isTooLarge,
          };
        }),
      );

      if (suggestions.length > 0) {
        setQuickSuggestions(suggestions);
      }
    },
    [updateItems],
  );

  const detectFiles = useCallback(
    async (targets: { localId: string; filename: string }[]) => {
      if (targets.length === 0) return;

      try {
        const response = await detectAsync({
          filenames: targets.map((target) => target.filename),
        });

        applyDetection(
          targets,
          response.files ?? [],
          response.quickSuggestions ?? [],
        );
      } catch {
        // A failed detection only means "we don't know the game yet"; the row
        // falls back to the inline picker instead of blocking the upload.
        updateItems((current) =>
          current.map((item) => {
            if (!targets.some((target) => target.localId === item.localId)) {
              return item;
            }

            const isTooLarge = isFileStillTooLarge(item.file);

            return {
              ...item,
              detectionMethod: "unrecognized",
              status: isTooLarge ? "too_large" : "needs_game",
              selected: !isTooLarge,
            };
          }),
        );
      }
    },
    [applyDetection, detectAsync, updateItems],
  );

  const addFiles = useCallback(
    (
      files: File[],
      source: CaptureSourceValue = "upload",
      seeds?: CaptureUploadSeed[],
    ) => {
      const imageFiles = files
        .map((file, index) => ({ file, seed: seeds?.[index] }))
        .filter((entry) => entry.file.type.startsWith("image/"));

      if (imageFiles.length === 0) return;

      const newItems = imageFiles.map(({ file, seed }) => {
        const item = createQueuedCaptureItem(file, source);

        // Seeds arrive pre-detected (Steam public imports): keep everything
        // detection does not own.
        return {
          ...item,
          externalId: seed?.externalId ?? item.externalId,
          capturedAt: seed?.capturedAt ?? item.capturedAt,
          caption: seed?.caption ?? item.caption,
          isSpoiler: seed?.isSpoiler ?? item.isSpoiler,
        };
      });

      newItems.forEach((item) => trackPreviewUrl(item.previewUrl));

      updateItems((current) => [...current, ...newItems]);

      void detectFiles(
        newItems.map((item) => ({
          localId: item.localId,
          filename: item.file.name,
        })),
      );
    },
    [detectFiles, trackPreviewUrl, updateItems],
  );

  const removeItem = useCallback(
    (localId: string) => {
      const target = items.find((item) => item.localId === localId);

      if (target) revokePreviewUrl(target.previewUrl);

      updateItems((current) =>
        current.filter((item) => item.localId !== localId),
      );
    },
    [items, revokePreviewUrl, updateItems],
  );

  const toggleSelected = useCallback(
    (localId: string) => {
      updateItems((current) =>
        current.map((item) => {
          if (item.localId !== localId) return item;
          if (!isCaptureItemSelectable(item)) return item;

          return { ...item, selected: !item.selected };
        }),
      );
    },
    [updateItems],
  );

  const selectAll = useCallback(
    (selected: boolean) => {
      updateItems((current) =>
        current.map((item) =>
          isCaptureItemSelectable(item) ? { ...item, selected } : item,
        ),
      );
    },
    [updateItems],
  );

  const applyToSelected = useCallback(
    (patch: Partial<QueuedCaptureItem>) => {
      updateItems((current) =>
        current.map((item) => {
          if (!item.selected) return item;

          const next: QueuedCaptureItem = { ...item, ...patch };

          // Choosing a game resolves the "Which game is this?" row.
          if (
            patch.gameId !== undefined &&
            patch.gameId !== null &&
            item.status === "needs_game"
          ) {
            next.status = "ready";
          }

          return next;
        }),
      );
    },
    [updateItems],
  );

  const assignGame = useCallback(
    (localId: string, game: CaptureGameOption) => {
      updateItems((current) =>
        current.map((item) => {
          if (item.localId !== localId) return item;

          const canPromote =
            item.status === "needs_game" || item.status === "ready";

          return {
            ...item,
            gameId: game.id,
            gameName: game.name,
            gameCoverUrl: game.coverUrl ?? null,
            detectionMethod: item.detectionMethod,
            status: canPromote ? "ready" : item.status,
            selected: canPromote ? true : item.selected,
          };
        }),
      );
    },
    [updateItems],
  );

  const assignGameToSelected = useCallback(
    (game: CaptureGameOption) => {
      applyToSelected({
        gameId: game.id,
        gameName: game.name,
        gameCoverUrl: game.coverUrl ?? null,
      });
    },
    [applyToSelected],
  );

  const optimizeItem = useCallback(
    async (localId: string) => {
      const item = items.find((entry) => entry.localId === localId);

      if (!item || item.status !== "too_large") return;

      updateItem(localId, { status: "optimizing", errorMessage: undefined });

      try {
        const optimizedFile = await optimizeCaptureFile(
          item.file,
          CAPTURE_MAX_FILE_SIZE_BYTES,
        );
        const previewUrl = createCapturePreviewUrl(optimizedFile);
        trackPreviewUrl(previewUrl);
        revokePreviewUrl(item.previewUrl);

        if (isFileStillTooLarge(optimizedFile)) {
          updateItem(localId, {
            file: optimizedFile,
            previewUrl,
            status: "too_large",
          });
          return;
        }

        updateItem(localId, {
          file: optimizedFile,
          previewUrl,
          status: item.gameId != null ? "ready" : "needs_game",
          selected: true,
          progress: 0,
          uploadedBytes: 0,
          errorMessage: undefined,
        });
      } catch (error) {
        updateItem(localId, {
          status: "too_large",
          errorMessage: getErrorMessage(error) || undefined,
        });
      }
    },
    [items, revokePreviewUrl, trackPreviewUrl, updateItem],
  );

  const publishItems = useCallback(
    async (
      targets: QueuedCaptureItem[],
      allItems: QueuedCaptureItem[],
      pinToShowcase = false,
    ): Promise<CapturePublishOutcome> => {
      if (targets.length === 0 || publishingRef.current) {
        return {
          published: [],
          failed: [],
          quotaBlocked: false,
          remainingCount: 0,
        };
      }

      publishingRef.current = true;
      setIsPublishing(true);
      setQuotaBlocked(false);

      const published: CaptureResponseDto[] = [];
      const failed: QueuedCaptureItem[] = [];
      const publishedIds = new Set<string>();
      let blockedByQuota = false;
      // The rest of the queue would fail too; keep it for a later retry.
      let blockedByDailyLimit = false;

      for (const item of targets) {
        if (blockedByQuota || blockedByDailyLimit) break;

        updateItem(item.localId, {
          status: "uploading",
          progress: 0,
          uploadedBytes: 0,
          errorMessage: undefined,
        });

        try {
          const capture = await uploadAsync({
            file: item.file,
            gameId: item.gameId ?? undefined,
            platformLabel: item.platformLabel ?? undefined,
            caption: item.caption.trim() || undefined,
            moments: item.moments,
            isSpoiler: item.isSpoiler,
            spoilerThresholdMinutes: item.isSpoiler
              ? Math.round(item.spoilerThresholdHours * 60)
              : undefined,
            visibility: item.visibility,
            source: item.source,
            pinToShowcase,
            crop: item.crop,
            capturedAt: item.capturedAt ?? undefined,
            externalId: item.externalId ?? undefined,
            onProgress: ({ loaded, progress }) => {
              updateItem(item.localId, {
                uploadedBytes: loaded,
                progress: Math.max(1, Math.round(progress * 100)),
              });
            },
          });

          published.push(capture);
          publishedIds.add(item.localId);
          updateItem(item.localId, {
            status: "published",
            progress: 100,
            uploadedBytes: item.file.size,
            errorMessage: undefined,
          });
        } catch (error) {
          const quotaError = isCaptureQuotaExceededError(error);
          const dailyLimitError = isCaptureDailyLimitError(error);
          const message = quotaError
            ? undefined
            : dailyLimitError
              ? t("captures.upload.errorDailyLimit", {
                  count: getCaptureUploadErrorBody(error)?.dailyLimit ?? 300,
                })
              : isCaptureAlreadyImportedError(error)
                ? t("captures.upload.errorAlreadyImported")
                : getErrorMessage(error) || undefined;

          if (quotaError) blockedByQuota = true;
          if (dailyLimitError) blockedByDailyLimit = true;

          failed.push({ ...item, status: "failed", errorMessage: message });
          updateItem(item.localId, {
            status: "failed",
            progress: 0,
            errorMessage: message,
          });
        }
      }

      if (blockedByQuota) setQuotaBlocked(true);

      publishingRef.current = false;
      setIsPublishing(false);

      const remainingCount = allItems.filter(
        (item) =>
          item.selected &&
          item.status !== "published" &&
          !publishedIds.has(item.localId),
      ).length;

      return {
        published,
        failed,
        quotaBlocked: blockedByQuota,
        remainingCount,
      };
    },
    [t, updateItem, uploadAsync],
  );

  const publishSelected = useCallback(
    (pinToShowcase = false) =>
      publishItems(
        items.filter((item) => isCaptureItemPublishable(item)),
        items,
        pinToShowcase,
      ),
    [items, publishItems],
  );

  const retryFailed = useCallback(
    (pinToShowcase = false) =>
      publishItems(
        items.filter((item) => item.status === "failed"),
        items,
        pinToShowcase,
      ),
    [items, publishItems],
  );

  const saveDraft = useCallback(() => {
    const draft = saveCaptureUploadDraft({
      userId: userId ?? null,
      files: items
        .filter((item) => item.status !== "published")
        .map((item) => ({
          filename: item.file.name,
          sizeBytes: item.file.size,
          caption: item.caption.trim() || null,
          moments: item.moments,
          gameId: item.gameId,
          isSpoiler: item.isSpoiler,
          spoilerThresholdMinutes: Math.round(item.spoilerThresholdHours * 60),
          visibility: item.visibility,
        })),
    });

    if (draft != null) {
      notifications.show({
        color: "brand",
        message: t("captures.edge.draftSavedToast"),
      });
    }

    return draft != null;
  }, [items, t, userId]);

  const reset = useCallback(() => {
    updateItems(() => []);
    setQuickSuggestions([]);
    setQuotaBlocked(false);
    revokeAllPreviewUrls();
  }, [revokeAllPreviewUrls, updateItems]);

  const selectedItems = useMemo(
    () => items.filter((item) => item.selected),
    [items],
  );

  const publishableItems = useMemo(
    () => selectedItems.filter((item) => isCaptureItemPublishable(item)),
    [selectedItems],
  );

  const failedItems = useMemo(
    () => items.filter((item) => item.status === "failed"),
    [items],
  );

  const publishedItems = useMemo(
    () => items.filter((item) => item.status === "published"),
    [items],
  );

  const quota: CaptureQuotaResponseDto | undefined = quotaQuery.data;
  const isQuotaFull =
    quota != null &&
    quota.limitBytes > 0 &&
    quota.usedBytes >= quota.limitBytes;

  return {
    items,
    selectedItems,
    publishableItems,
    failedItems,
    publishedItems,
    quickSuggestions,
    quota,
    isQuotaFull,
    quotaBlocked,
    isPublishing,
    addFiles,
    removeItem,
    toggleSelected,
    selectAll,
    updateItem,
    applyToSelected,
    assignGame,
    assignGameToSelected,
    optimizeItem,
    publishSelected,
    retryFailed,
    saveDraft,
    reset,
  };
}

export type CaptureUploadQueue = ReturnType<typeof useCaptureUploadQueue>;
