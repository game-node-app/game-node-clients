import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import type {
  CaptureGameSummaryDto,
  CaptureProcessingItemDto,
  CaptureProcessingStatusResponseDto,
  CaptureQuotaResponseDto,
  CaptureUploadAcceptedDto,
  DetectedCaptureFileDto,
} from "@repo/wrapper/server";
import { ApiError, CapturesService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getErrorMessage } from "#@/util/getErrorMessage";
import { optimizeCaptureFile } from "../util/captureClientOptimize";
import { stampCaptureSignature } from "../util/captureSignature";
import { authClient } from "#@/components/auth/authClient";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { getS3StoredUpload } from "#@/util/getServerStoredImages";
import type { CaptureEditParams } from "../util/captureEdit";
import {
  CAPTURE_MAX_FILE_SIZE_BYTES,
  type CaptureSourceValue,
} from "../util/captureConstants";
import { createCaptureContentInvalidationThrottle } from "../util/captureContentInvalidation";
import { trackAcceptedCaptureIds } from "../util/captureProcessingTracker";
import { useCaptureQuota } from "../hooks/useCaptureQuota";
import { useCaptureProcessingStatus } from "../hooks/useCaptureProcessingStatus";
import { capturesKeys } from "../hooks/captureQueryKeys";
import {
  getCaptureUploadErrorBody,
  isCaptureAlreadyImportedError,
  isCaptureDailyLimitError,
  isCaptureInvalidImageError,
  isCaptureProcessingBacklogError,
  isCaptureQuotaExceededError,
  useDetectCaptureContextMutation,
  useUploadCaptureMutation,
} from "../hooks/useCaptureMutations";
import {
  CAPTURE_UPLOAD_CONCURRENCY,
  createCapturePreviewUrl,
  createQueuedCaptureItem,
  isCaptureItemEditable,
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
  /**
   * Game assigned to every added file (game page upload). Detection still
   * contributes playtime/date/achievement, but the preset game wins.
   */
  defaultGame?: CaptureGameOption | null;
  /** Uploads for a post: private until the post is published. */
  forPost?: boolean;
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

type UploadAttemptResult = "accepted" | "failed" | "waiting" | "blocked";

interface UploadGate {
  paused: boolean;
  pauseUntil: number;
  waiters: Array<() => void>;
  timer: ReturnType<typeof setTimeout> | null;
}

function createUploadGate(): UploadGate {
  return { paused: false, pauseUntil: 0, waiters: [], timer: null };
}

/**
 * State machine of the capture upload queue shared by W4 (desktop modal) and
 * M3/M4 (mobile picker + publish sheet).
 *
 * - Adds files with object-URL previews (revoked on remove/reset/unmount).
 * - Detects Steam AppIDs, playtime and quick suggestions in one batch call.
 * - Optimizes oversized files client-side to WebP under the 25 MB limit.
 * - Uploads with a bounded pool (`CAPTURE_UPLOAD_CONCURRENCY` in flight) and
 *   pauses it when the server's processing backlog is full.
 * - Tracks the server-side processing of accepted captures and only then
 *   declares them published, batching the list invalidations.
 */
export function useCaptureUploadQueue(
  options: UseCaptureUploadQueueOptions = {},
) {
  const { t } = useTranslation();
  const userId = useUserId();
  const viewerProfile = useUserProfile(userId);
  const session = authClient.useSession();
  const signatureUsername =
    viewerProfile.data?.username || session.data?.user.name;
  const avatar = viewerProfile.data?.avatar;
  const signatureAvatarUrl = avatar
    ? getS3StoredUpload(`${avatar.filename}.${avatar.extension}`)
    : undefined;
  const queryClient = useQueryClient();
  const defaultGame = options.defaultGame ?? null;
  const forPost = options.forPost ?? false;
  const [items, setItems] = useState<QueuedCaptureItem[]>([]);
  const [quickSuggestions, setQuickSuggestions] = useState<
    CaptureGameSummaryDto[]
  >([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [quotaBlocked, setQuotaBlocked] = useState(false);
  const [publishedTotal, setPublishedTotal] = useState(0);
  const objectUrls = useRef<Set<string>>(new Set());
  const previewCleanupTokenRef = useRef<symbol | null>(null);
  const publishingRef = useRef(false);
  const itemsRef = useRef<QueuedCaptureItem[]>([]);
  const publishedIdsRef = useRef<Set<string>>(new Set());
  const publishedRemovalTimersRef = useRef<
    Map<string, ReturnType<typeof setTimeout>>
  >(new Map());
  const disposedRef = useRef(false);
  const gateRef = useRef<UploadGate>(createUploadGate());
  const invalidationThrottle = useMemo(
    () => createCaptureContentInvalidationThrottle(queryClient),
    [queryClient],
  );

  const quotaQuery = useCaptureQuota({ enabled: options.enabled ?? true });
  const detectMutation = useDetectCaptureContextMutation();
  const uploadMutation = useUploadCaptureMutation();
  const detectAsync = detectMutation.mutateAsync;
  const uploadAsync = uploadMutation.mutateAsync;

  const hasPendingProcessing = useMemo(
    () =>
      items.some(
        (item) => item.status === "processing" || item.status === "waiting",
      ),
    [items],
  );

  const processingQuery = useCaptureProcessingStatus({
    enabled: (options.enabled ?? true) && hasPendingProcessing,
    active: hasPendingProcessing,
  });

  /**
   * Items are the source of truth for the async loops and the poll effect, so
   * keep a ref that is updated right after every committed state change.
   */
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    let newlyPublished = 0;

    items.forEach((item) => {
      if (item.status !== "published") return;
      if (publishedIdsRef.current.has(item.localId)) return;

      publishedIdsRef.current.add(item.localId);
      newlyPublished += 1;
    });

    if (newlyPublished > 0) {
      // oxlint-disable-next-line react/set-state-in-effect -- count unique captures that reached "published" in this session
      setPublishedTotal((current) => current + newlyPublished);
    }
  }, [items]);

  useEffect(() => {
    disposedRef.current = false;
    const gate = gateRef.current;
    const publishedRemovalTimers = publishedRemovalTimersRef.current;

    return () => {
      disposedRef.current = true;
      invalidationThrottle.dispose();

      publishedRemovalTimers.forEach((timer) => clearTimeout(timer));
      publishedRemovalTimers.clear();

      if (gate.timer != null) {
        clearTimeout(gate.timer);
        gate.timer = null;
      }

      // Wake paused workers so they can observe the disposed flag and stop.
      gate.paused = false;
      const waiters = gate.waiters;
      gate.waiters = [];
      waiters.forEach((resolve) => resolve());
    };
  }, [invalidationThrottle]);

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

  useEffect(() => {
    previewCleanupTokenRef.current = null;

    return () => {
      const token = Symbol("capture-preview-cleanup");
      previewCleanupTokenRef.current = token;

      // StrictMode runs setup right after cleanup without a real unmount.
      // Defer revocation one microtask so a remount keeps live previews.
      queueMicrotask(() => {
        if (previewCleanupTokenRef.current !== token) return;
        previewCleanupTokenRef.current = null;
        revokeAllPreviewUrls();
      });
    };
  }, [revokeAllPreviewUrls]);

  useEffect(() => {
    const timers = publishedRemovalTimersRef.current;
    const publishedIds = new Set(
      items
        .filter((item) => item.status === "published")
        .map((item) => item.localId),
    );

    for (const [localId, timer] of timers) {
      if (!publishedIds.has(localId)) {
        clearTimeout(timer);
        timers.delete(localId);
      }
    }

    const hasBlockingWork = items.some(
      (item) =>
        item.status === "uploading" ||
        item.status === "waiting" ||
        item.status === "processing" ||
        item.status === "failed",
    );

    if (hasBlockingWork) {
      for (const [localId, timer] of timers) {
        clearTimeout(timer);
        timers.delete(localId);
      }
      return;
    }

    publishedIds.forEach((localId) => {
      if (timers.has(localId)) return;

      const timer = setTimeout(() => {
        timers.delete(localId);

        const target = itemsRef.current.find(
          (item) => item.localId === localId,
        );

        if (!target || target.status !== "published") return;

        revokePreviewUrl(target.previewUrl);
        updateItems((current) =>
          current.filter((item) => item.localId !== localId),
        );
      }, 1000);

      timers.set(localId, timer);
    });
  }, [items, revokePreviewUrl, updateItems]);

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
          // A preset game (game page upload) or a manually picked one wins
          // over detection; detection still contributes the other metadata.
          const gameId = item.gameId ?? detected?.gameId ?? null;
          const gameName = item.gameName ?? detected?.gameName ?? null;
          const hasGame =
            gameId != null && gameName != null && gameName.length > 0;
          const isTooLarge = isFileStillTooLarge(item.file);

          return {
            ...item,
            gameId,
            gameName,
            gameCoverUrl: item.gameCoverUrl ?? detected?.gameCoverUrl ?? null,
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
              status: isTooLarge
                ? "too_large"
                : item.gameId != null
                  ? "ready"
                  : "needs_game",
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
        const hasPresetGame = defaultGame != null;

        // Seeds arrive pre-detected (Steam public imports): keep everything
        // detection does not own. A preset game (game page upload) is applied
        // to every file but detection still refines the other metadata.
        return {
          ...item,
          gameId: hasPresetGame ? defaultGame.id : item.gameId,
          gameName: hasPresetGame ? defaultGame.name : item.gameName,
          gameCoverUrl: hasPresetGame
            ? (defaultGame.coverUrl ?? null)
            : item.gameCoverUrl,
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
    [defaultGame, detectFiles, trackPreviewUrl, updateItems],
  );

  const removeItem = useCallback(
    (localId: string) => {
      const target = items.find((item) => item.localId === localId);
      const timer = publishedRemovalTimersRef.current.get(localId);

      if (timer != null) {
        clearTimeout(timer);
        publishedRemovalTimersRef.current.delete(localId);
      }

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
          if (!item.selected || !isCaptureItemEditable(item)) return item;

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

  /**
   * Swaps the file for an edited export (or back to the original when the edit
   * is identity). The original is kept so the editor always restarts from it.
   */
  const applyEdit = useCallback(
    (
      localId: string,
      result: { file: File; params: CaptureEditParams; isIdentity: boolean },
    ) => {
      const item = itemsRef.current.find((entry) => entry.localId === localId);

      if (!item || !isCaptureItemEditable(item)) return;

      const original = item.originalFile ?? item.file;
      const nextFile = result.isIdentity ? original : result.file;
      const previewUrl = createCapturePreviewUrl(nextFile);
      trackPreviewUrl(previewUrl);
      revokePreviewUrl(item.previewUrl);

      const isTooLarge = isFileStillTooLarge(nextFile);

      updateItem(localId, {
        file: nextFile,
        originalFile: result.isIdentity ? null : original,
        edit: result.isIdentity ? null : result.params,
        previewUrl,
        status: isTooLarge
          ? "too_large"
          : item.status === "detecting"
            ? "detecting"
            : item.gameId != null
              ? "ready"
              : "needs_game",
        selected: !isTooLarge,
        progress: 0,
        uploadedBytes: 0,
        errorMessage: undefined,
      });
    },
    [revokePreviewUrl, trackPreviewUrl, updateItem],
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

  /**
   * Backlog gate: when the server answers `CAPTURE_PROCESSING_BACKLOG` every
   * worker stops starting uploads until the processing poll reports room again
   * or the server's `retryAfterSeconds` elapses, whichever comes first.
   */
  const releaseUploadGate = useCallback(() => {
    const gate = gateRef.current;

    if (gate.timer != null) {
      clearTimeout(gate.timer);
      gate.timer = null;
    }

    gate.paused = false;
    gate.pauseUntil = 0;

    const waiters = gate.waiters;
    gate.waiters = [];
    waiters.forEach((resolve) => resolve());
  }, []);

  const waitForUploadGate = useCallback(() => {
    const gate = gateRef.current;

    if (!gate.paused) return Promise.resolve();

    return new Promise<void>((resolve) => gate.waiters.push(resolve));
  }, []);

  const pauseUploadGate = useCallback(
    (retryAfterSeconds: number) => {
      const gate = gateRef.current;
      const until = Date.now() + Math.max(1, retryAfterSeconds) * 1000;

      gate.paused = true;
      gate.pauseUntil = Math.max(gate.pauseUntil, until);

      if (gate.timer != null) clearTimeout(gate.timer);

      gate.timer = setTimeout(
        () => {
          gateRef.current.timer = null;
          releaseUploadGate();
        },
        Math.max(0, gate.pauseUntil - Date.now()),
      );
    },
    [releaseUploadGate],
  );

  const resumeUploadGateWhenCaughtUp = useCallback(
    (status: CaptureProcessingStatusResponseDto) => {
      const gate = gateRef.current;

      if (!gate.paused) return;

      if (status.processingCount < status.maxProcessing) {
        releaseUploadGate();
      }
    },
    [releaseUploadGate],
  );

  const processingErrorLabel = useCallback(
    (entry: CaptureProcessingItemDto) =>
      entry.processingError === "invalid_image"
        ? t("captures.upload.processingErrorInvalidImage")
        : t("captures.upload.processingErrorFailed"),
    [t],
  );

  /**
   * A capture the poll does not list as processing or failed is ready. The
   * `acceptedAt`/request-start comparison guards against a response requested
   * before the upload was accepted (the id could still be missing).
   */
  useEffect(() => {
    const snapshot = processingQuery.snapshot;

    if (!snapshot) return;

    const { status, requestStartedAt } = snapshot;

    resumeUploadGateWhenCaughtUp(status);

    const processingIds = new Set(status.processing.map((entry) => entry.id));
    const failedById = new Map(status.failed.map((entry) => [entry.id, entry]));

    // oxlint-disable-next-line react/set-state-in-effect -- fold each poll snapshot into the queue state machine
    updateItems((current) => {
      let changed = false;

      const next = current.map((item) => {
        if (item.status !== "processing" || !item.captureId) return item;

        const failedEntry = failedById.get(item.captureId);

        if (failedEntry) {
          changed = true;
          return {
            ...item,
            status: "failed" as const,
            progress: 0,
            errorMessage: processingErrorLabel(failedEntry),
          };
        }

        if (processingIds.has(item.captureId)) return item;

        // A request that started before (or in the same millisecond as) the
        // accept may not list the capture yet; the next poll decides.
        if (item.acceptedAt != null && requestStartedAt <= item.acceptedAt) {
          return item;
        }

        changed = true;
        return {
          ...item,
          status: "published" as const,
          selected: false,
          progress: 100,
          uploadedBytes: item.file.size,
        };
      });

      return changed ? next : current;
    });
  }, [
    processingQuery.snapshot,
    processingErrorLabel,
    resumeUploadGateWhenCaughtUp,
    updateItems,
  ]);

  const publishedCount = useMemo(
    () => items.filter((item) => item.status === "published").length,
    [items],
  );
  const previousPublishedCountRef = useRef(0);

  // Each capture that becomes ready changes the gallery and the Journal, but
  // the requests are throttled: leading + trailing, once per 5 s.
  useEffect(() => {
    if (publishedCount > previousPublishedCountRef.current) {
      invalidationThrottle.request();
    }

    previousPublishedCountRef.current = publishedCount;
  }, [invalidationThrottle, publishedCount]);

  const pendingCount = useMemo(
    () =>
      items.filter(
        (item) =>
          item.status === "uploading" ||
          item.status === "waiting" ||
          item.status === "processing",
      ).length,
    [items],
  );
  const hadPendingWorkRef = useRef(false);

  // The end of a batch flushes the pending trailing invalidation once, so the
  // gallery and the quota card are correct even if the user stays in the modal.
  useEffect(() => {
    if (pendingCount > 0) {
      hadPendingWorkRef.current = true;
      return;
    }

    if (!hadPendingWorkRef.current) return;

    hadPendingWorkRef.current = false;
    invalidationThrottle.flushPending();
  }, [invalidationThrottle, pendingCount]);

  const publishItems = useCallback(
    async (
      targets: QueuedCaptureItem[],
      _allItems: QueuedCaptureItem[],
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

      const accepted: CaptureUploadAcceptedDto[] = [];
      const failed: QueuedCaptureItem[] = [];
      const acceptedIds = new Set<string>();
      const failedIds = new Set<string>();
      let blockedByQuota = false;
      // The rest of the queue would fail too; keep it for a later retry.
      let blockedByDailyLimit = false;
      // First accepted capture of this batch triggers an immediate poll, so
      // the queue does not wait for the cached status query to go stale.
      let requestedProcessingStatus = false;

      const isBlocked = () => blockedByQuota || blockedByDailyLimit;

      // A capture that failed during server processing must be removed before
      // it is uploaded again, otherwise the retry would create a duplicate.
      const dismissCaptureIds = new Map<string, string>();

      targets.forEach((item) => {
        // Editing a failed item moves it back to ready, so the status alone
        // does not tell whether a stale capture exists on the server.
        if (item.captureId) {
          dismissCaptureIds.set(item.localId, item.captureId);
        }
      });

      const uploadOne = async (
        item: QueuedCaptureItem,
      ): Promise<UploadAttemptResult> => {
        const dismissCaptureId = dismissCaptureIds.get(item.localId);

        dismissCaptureIds.delete(item.localId);

        if (dismissCaptureId) {
          try {
            await CapturesService.capturesControllerRemoveV1(dismissCaptureId);
          } catch (error) {
            // The failed capture may already be gone; that is fine. Anything
            // else blocks the retry so we don't duplicate it.
            if (!(error instanceof ApiError && error.status === 404)) {
              const message = getErrorMessage(error) || undefined;

              failed.push({ ...item, status: "failed", errorMessage: message });
              failedIds.add(item.localId);
              updateItem(item.localId, {
                status: "failed",
                progress: 0,
                errorMessage: message,
              });
              return "failed";
            }
          }
        }

        updateItem(item.localId, {
          status: "uploading",
          progress: 0,
          uploadedBytes: 0,
          errorMessage: undefined,
          captureId: null,
          acceptedAt: null,
        });

        try {
          // Stamped here, not on the queue item, so a retry never stamps twice.
          const file =
            item.signature && signatureUsername
              ? await stampCaptureSignature(
                  item.file,
                  {
                    username: signatureUsername,
                    avatarUrl: signatureAvatarUrl,
                  },
                  item.crop,
                )
              : item.file;
          const capture = await uploadAsync({
            file,
            gameId: item.gameId ?? undefined,
            platformLabel: item.platformLabel ?? undefined,
            caption: item.caption.trim() || undefined,
            moments: item.moments,
            isSpoiler: item.isSpoiler,
            spoilerThresholdMinutes: item.isSpoiler
              ? Math.round(item.spoilerThresholdHours * 60)
              : undefined,
            visibility: forPost ? "private" : item.visibility,
            forPost: forPost || undefined,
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

          const acceptedAt = Date.now();

          accepted.push(capture);
          acceptedIds.add(item.localId);
          trackAcceptedCaptureIds(userId, [capture.id], acceptedAt);
          updateItem(item.localId, {
            status: "processing",
            progress: 100,
            uploadedBytes: item.file.size,
            captureId: capture.id,
            acceptedAt,
            errorMessage: undefined,
          });

          if (!requestedProcessingStatus) {
            requestedProcessingStatus = true;
            void queryClient.invalidateQueries({
              queryKey: capturesKeys.processing(userId),
            });
          }

          return "accepted";
        } catch (error) {
          if (isCaptureProcessingBacklogError(error)) {
            const retryAfterSeconds =
              getCaptureUploadErrorBody(error)?.retryAfterSeconds ?? 5;

            updateItem(item.localId, {
              status: "waiting",
              progress: 0,
              uploadedBytes: 0,
              captureId: null,
              acceptedAt: null,
              errorMessage: undefined,
            });
            pauseUploadGate(retryAfterSeconds);

            return "waiting";
          }

          const quotaError = isCaptureQuotaExceededError(error);
          const dailyLimitError = isCaptureDailyLimitError(error);
          const message = quotaError
            ? undefined
            : dailyLimitError
              ? t("captures.upload.errorDailyLimit", {
                  count: getCaptureUploadErrorBody(error)?.dailyLimit ?? 300,
                })
              : isCaptureInvalidImageError(error)
                ? t("captures.upload.errorInvalidImage")
                : isCaptureAlreadyImportedError(error)
                  ? t("captures.upload.errorAlreadyImported")
                  : getErrorMessage(error) || undefined;

          if (quotaError) {
            blockedByQuota = true;
            releaseUploadGate();
          }
          if (dailyLimitError) {
            blockedByDailyLimit = true;
            releaseUploadGate();
          }

          failed.push({ ...item, status: "failed", errorMessage: message });
          failedIds.add(item.localId);
          updateItem(item.localId, {
            status: "failed",
            progress: 0,
            errorMessage: message,
          });

          return quotaError || dailyLimitError ? "blocked" : "failed";
        }
      };

      const pending: QueuedCaptureItem[] = [...targets];

      const runWorker = async () => {
        while (!disposedRef.current) {
          if (isBlocked()) return;

          await waitForUploadGate();

          if (disposedRef.current || isBlocked()) return;

          const item = pending.shift();

          if (!item) return;

          // Another worker may have hit the backlog while this one was
          // between iterations: put the item back and wait for the resume.
          if (gateRef.current.paused) {
            pending.unshift(item);
            await waitForUploadGate();
            continue;
          }

          const result = await uploadOne(item);

          if (result === "waiting") {
            pending.unshift(item);
          }
        }
      };

      const workerCount = Math.min(CAPTURE_UPLOAD_CONCURRENCY, targets.length);

      await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

      if (blockedByQuota) setQuotaBlocked(true);

      publishingRef.current = false;
      setIsPublishing(false);

      const remainingCount = itemsRef.current.filter(
        (item) =>
          item.selected &&
          !acceptedIds.has(item.localId) &&
          !failedIds.has(item.localId),
      ).length;

      return {
        published: accepted,
        failed,
        quotaBlocked: blockedByQuota,
        remainingCount,
      };
    },
    [
      forPost,
      pauseUploadGate,
      queryClient,
      releaseUploadGate,
      t,
      updateItem,
      uploadAsync,
      userId,
      waitForUploadGate,
      signatureUsername,
      signatureAvatarUrl,
    ],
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

  const reset = useCallback(() => {
    publishedRemovalTimersRef.current.forEach((timer) => clearTimeout(timer));
    publishedRemovalTimersRef.current.clear();
    publishedIdsRef.current.clear();
    setPublishedTotal(0);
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

  const uploadingItems = useMemo(
    () => items.filter((item) => item.status === "uploading"),
    [items],
  );

  const waitingItems = useMemo(
    () => items.filter((item) => item.status === "waiting"),
    [items],
  );

  const processingItems = useMemo(
    () => items.filter((item) => item.status === "processing"),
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
    uploadingItems,
    waitingItems,
    processingItems,
    uploadingCount: uploadingItems.length,
    waitingCount: waitingItems.length,
    processingCount: processingItems.length,
    publishedCount,
    publishedTotal,
    isUploadingOrWaiting: uploadingItems.length > 0 || waitingItems.length > 0,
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
    optimizeItem,
    applyEdit,
    publishSelected,
    retryFailed,
    reset,
  };
}

export type CaptureUploadQueue = ReturnType<typeof useCaptureUploadQueue>;
