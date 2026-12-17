import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  CapturesService,
  type CaptureResponseDto,
  type ReviewCaptureStatusDto,
} from "@repo/wrapper/server";
import {
  useCaptureProcessingStatus,
  type CaptureProcessingStatusSnapshot,
} from "#@/components/captures/hooks/useCaptureProcessingStatus";
import { capturesKeys } from "#@/components/captures/hooks/captureQueryKeys";
import type { EditorCaptureState } from "./ReviewEditorCapturesContext";
import type { LocalCaptureUpload } from "./ReviewEditorCapturesContext";

export interface UseEditorCaptureStatesOptions {
  userId: string | undefined;
  reviewCaptures: CaptureResponseDto[] | undefined;
  reviewCaptureStatuses?: ReviewCaptureStatusDto[] | undefined;
  localUploads: Record<string, LocalCaptureUpload>;
}

export interface UseEditorCaptureStatesResult {
  captureCache: Record<string, CaptureResponseDto>;
  addKnownCaptures: (captures: readonly CaptureResponseDto[]) => void;
  getCaptureState: (captureId: string) => EditorCaptureState;
  processingFailedIds: Set<string>;
}

/**
 * Resolves capture metadata for every id referenced by the editor:
 * - ready captures come from the review payload, picker selections or detail reads
 * - processing ids are detected through the review payload, the owner status
 *   endpoint and locally accepted uploads
 * - ids that leave processing are re-fetched once; failures become failed and
 *   missing ids become deleted
 */
export function useEditorCaptureStates({
  userId,
  reviewCaptures,
  reviewCaptureStatuses,
  localUploads,
}: UseEditorCaptureStatesOptions): UseEditorCaptureStatesResult {
  const queryClient = useQueryClient();
  const [captureCache, setCaptureCache] = useState<
    Record<string, CaptureResponseDto>
  >({});
  const captureCacheRef = useRef(captureCache);

  useEffect(() => {
    captureCacheRef.current = captureCache;
  }, [captureCache]);

  const addKnownCaptures = useCallback(
    (captures: readonly CaptureResponseDto[]) => {
      if (captures.length === 0) return;
      setCaptureCache((previous) => {
        let changed = false;
        const next = { ...previous };
        for (const capture of captures) {
          if (!capture?.id) continue;
          const existing = next[capture.id];
          if (!existing || existing !== capture) {
            next[capture.id] = capture;
            changed = true;
          }
        }
        if (!changed) return previous;
        captureCacheRef.current = next;
        return next;
      });
    },
    [],
  );

  useEffect(() => {
    if (reviewCaptures && reviewCaptures.length > 0) {
      addKnownCaptures(reviewCaptures);
    }
  }, [reviewCaptures, addKnownCaptures]);

  const reviewProcessingIds = useMemo(
    () =>
      new Set(
        (reviewCaptureStatuses ?? [])
          .filter((status) => status.processingStatus === "processing")
          .map((status) => status.id),
      ),
    [reviewCaptureStatuses],
  );
  const reviewFailedIds = useMemo(
    () =>
      new Set(
        (reviewCaptureStatuses ?? [])
          .filter((status) => status.processingStatus === "failed")
          .map((status) => status.id),
      ),
    [reviewCaptureStatuses],
  );

  const acceptedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const upload of Object.values(localUploads)) {
      if (upload.status === "accepted" && upload.captureId) {
        ids.add(upload.captureId);
      }
    }
    return ids;
  }, [localUploads]);

  const previewByCaptureId = useMemo(() => {
    const map = new Map<string, string>();
    for (const upload of Object.values(localUploads)) {
      if (upload.captureId && upload.previewUrl) {
        map.set(upload.captureId, upload.previewUrl);
      }
    }
    return map;
  }, [localUploads]);

  const [watchIds, setWatchIds] = useState<Set<string>>(() => new Set());
  const [missingIds, setMissingIds] = useState<Set<string>>(() => new Set());
  const previousProcessingRef = useRef<Set<string>>(new Set());

  // Read the last processing response from the cache before the status query
  // decides whether to keep polling: an accepted upload that the server failed
  // must stop both the detail poll and the status poll.
  const cachedProcessing =
    queryClient.getQueryData<CaptureProcessingStatusSnapshot>(
      capturesKeys.processing(userId),
    );
  const cachedFailedIds = useMemo(
    () =>
      new Set((cachedProcessing?.status.failed ?? []).map((item) => item.id)),
    [cachedProcessing],
  );
  const pendingAcceptedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const id of acceptedIds) {
      if (!cachedFailedIds.has(id)) ids.add(id);
    }
    return ids;
  }, [acceptedIds, cachedFailedIds]);
  const hasPendingAccepted = Array.from(pendingAcceptedIds).some(
    (id) => !captureCache[id],
  );
  const hasPendingWatch = Array.from(watchIds).some(
    (id) => !captureCache[id] && !cachedFailedIds.has(id),
  );

  const processingStatus = useCaptureProcessingStatus({
    enabled: !!userId,
    active: hasPendingWatch || hasPendingAccepted,
  });
  const processingData = processingStatus.data;
  const processingIds = useMemo(
    () => new Set((processingData?.processing ?? []).map((item) => item.id)),
    [processingData],
  );
  const processingFailedIds = useMemo(() => {
    const ids = new Set(reviewFailedIds);
    for (const item of processingData?.failed ?? []) {
      ids.add(item.id);
    }
    return ids;
  }, [processingData, reviewFailedIds]);

  const pendingIds = useMemo(() => {
    const ids = new Set<string>();
    for (const id of acceptedIds) {
      if (!processingFailedIds.has(id)) ids.add(id);
    }
    for (const id of processingIds) {
      if (!processingFailedIds.has(id)) ids.add(id);
    }
    for (const id of reviewProcessingIds) {
      if (!processingFailedIds.has(id)) ids.add(id);
    }
    return ids;
  }, [acceptedIds, processingIds, reviewProcessingIds, processingFailedIds]);

  // Detect processing ids leaving the processing list and watch their detail.
  useEffect(() => {
    if (!processingData) return;
    const currentProcessing = new Set(
      processingData.processing.map((item) => item.id),
    );
    const failedIds = new Set(processingData.failed.map((item) => item.id));
    const previous = previousProcessingRef.current;
    const additions: string[] = [];
    for (const id of previous) {
      if (
        !currentProcessing.has(id) &&
        !failedIds.has(id) &&
        !captureCacheRef.current[id]
      ) {
        additions.push(id);
      }
    }
    previousProcessingRef.current = currentProcessing;
    if (additions.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- start watching captures that left processing
      setWatchIds((current) => {
        let changed = false;
        const next = new Set(current);
        for (const id of additions) {
          if (!next.has(id)) {
            next.add(id);
            changed = true;
          }
        }
        return changed ? next : current;
      });
    }
  }, [processingData]);

  // Locally accepted uploads are watched until the detail endpoint has them.
  useEffect(() => {
    if (acceptedIds.size === 0) return;
    setWatchIds((current) => {
      let changed = false;
      const next = new Set(current);
      for (const id of acceptedIds) {
        if (!captureCacheRef.current[id] && !next.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      return changed ? next : current;
    });
    setMissingIds((current) => {
      let changed = false;
      const next = new Set(current);
      for (const id of acceptedIds) {
        if (next.delete(id)) changed = true;
      }
      return changed ? next : current;
    });
  }, [acceptedIds]);

  // Failed captures never resolve through the detail endpoint.
  useEffect(() => {
    if (processingFailedIds.size === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- stop watching captures whose processing failed
    setWatchIds((current) => {
      let changed = false;
      const next = new Set(current);
      for (const id of processingFailedIds) {
        if (next.delete(id)) changed = true;
      }
      return changed ? next : current;
    });
  }, [processingFailedIds]);

  const watchList = useMemo(
    () =>
      Array.from(watchIds).filter(
        (id) => !captureCache[id] && !processingFailedIds.has(id),
      ),
    [watchIds, captureCache, processingFailedIds],
  );

  const detailQueries = useQueries({
    queries: watchList.map((captureId) => ({
      queryKey: capturesKeys.detail(captureId, userId),
      queryFn: () => CapturesService.capturesControllerFindOneByIdV1(captureId),
      enabled: !!userId && !!captureId,
      retry: false,
      refetchInterval: pendingIds.has(captureId) ? 2000 : false,
    })),
  });

  useEffect(() => {
    if (watchList.length === 0) return;
    const resolved: CaptureResponseDto[] = [];
    const nextWatch = new Set(watchIds);
    const nextMissing = new Set(missingIds);
    let watchChanged = false;
    let missingChanged = false;

    detailQueries.forEach((result, index) => {
      const captureId = watchList[index];
      if (!captureId) return;
      if (result.data) {
        resolved.push(result.data);
        if (nextWatch.delete(captureId)) watchChanged = true;
      } else if (result.isError && !pendingIds.has(captureId)) {
        if (nextWatch.delete(captureId)) watchChanged = true;
        if (!nextMissing.has(captureId)) {
          nextMissing.add(captureId);
          missingChanged = true;
        }
      }
    });

    if (resolved.length > 0) addKnownCaptures(resolved);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prune resolved detail query ids
    if (watchChanged) setWatchIds(nextWatch);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- record captures whose detail read failed
    if (missingChanged) setMissingIds(nextMissing);
  }, [
    detailQueries,
    watchList,
    watchIds,
    missingIds,
    pendingIds,
    addKnownCaptures,
  ]);

  const getCaptureState = useCallback(
    (captureId: string): EditorCaptureState => {
      const capture = captureCache[captureId];
      const previewUrl = previewByCaptureId.get(captureId);
      if (capture) {
        return { status: "ready", capture, previewUrl };
      }
      if (processingFailedIds.has(captureId)) {
        return { status: "failed", previewUrl };
      }
      if (
        acceptedIds.has(captureId) ||
        processingIds.has(captureId) ||
        reviewProcessingIds.has(captureId) ||
        watchIds.has(captureId)
      ) {
        return { status: "processing", previewUrl };
      }
      if (missingIds.has(captureId)) {
        return { status: "deleted" };
      }
      if (!processingData) {
        if (processingStatus.isError) return { status: "deleted" };
        return { status: "processing", previewUrl };
      }
      return { status: "deleted" };
    },
    [
      captureCache,
      previewByCaptureId,
      processingFailedIds,
      acceptedIds,
      processingIds,
      reviewProcessingIds,
      watchIds,
      missingIds,
      processingData,
      processingStatus.isError,
    ],
  );

  return {
    captureCache,
    addKnownCaptures,
    getCaptureState,
    processingFailedIds,
  };
}
