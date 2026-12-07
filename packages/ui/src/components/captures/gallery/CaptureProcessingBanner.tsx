import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Collapse,
  Group,
  Loader,
  Paper,
  Progress,
  Stack,
  Text,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import { ApiError, CapturesService } from "@repo/wrapper/server";
import { IconAlertTriangle } from "@tabler/icons-react";
import { cn, createErrorNotification } from "#@/util";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useCaptureProcessingStatus } from "../hooks/useCaptureProcessingStatus";
import { createCaptureContentInvalidationThrottle } from "../util/captureContentInvalidation";
import {
  getTrackedCaptureIdsSeenBy,
  settleTrackedCaptureIds,
} from "../util/captureProcessingTracker";

export interface CaptureProcessingBannerProps {
  className?: string;
}

/**
 * Owner-only notice on the captures gallery: the server processes uploads in a
 * background queue, so new captures are missing from the lists for a moment.
 * The banner tracks that queue, refreshes the gallery as captures finish and
 * let the owner dismiss the ones that could not be processed.
 *
 * Rendered only for the profile owner (see `ProfileCapturesGalleryView`).
 */
export function CaptureProcessingBanner({
  className,
}: CaptureProcessingBannerProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const processingQuery = useCaptureProcessingStatus();
  const [showFailedFiles, setShowFailedFiles] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const processingCount = processingQuery.data?.processingCount ?? 0;
  const failedCount = processingQuery.data?.failedCount ?? 0;
  const failedItems = useMemo(
    () => processingQuery.data?.failed ?? [],
    [processingQuery.data?.failed],
  );

  const invalidationThrottle = useMemo(
    () => createCaptureContentInvalidationThrottle(queryClient),
    [queryClient],
  );

  useEffect(() => () => invalidationThrottle.dispose(), [invalidationThrottle]);

  // Highest processing count seen while mounted: the bar fills as the server
  // drains the queue, even when the user opens the page mid-processing.
  const peakCountRef = useRef(0);
  const [peakCount, setPeakCount] = useState(0);

  // Failures when the current batch started, by identity, plus every failure
  // observed while it drains. Counting them (instead of differencing counts)
  // means dismissing an old failure cannot offset a new one, and a failure the
  // owner dismisses mid-batch still keeps its capture out of the ready notice.
  const failedBaselineIdsRef = useRef<Set<string> | null>(null);
  const failedIdsSeenRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (processingCount <= peakCountRef.current) return;

    if (peakCountRef.current === 0) {
      failedBaselineIdsRef.current = new Set(failedItems.map(({ id }) => id));
      failedIdsSeenRef.current = new Set();
    }
    peakCountRef.current = processingCount;
    setPeakCount(processingCount);
  }, [failedItems, processingCount]);

  useEffect(() => {
    if (peakCountRef.current === 0) return;

    for (const item of failedItems) failedIdsSeenRef.current.add(item.id);
  }, [failedItems]);

  const previousProcessingCountRef = useRef<number | null>(null);

  // Every finished capture changes the gallery; throttle those refreshes and
  // notify once the whole queue observed since mount has drained.
  useEffect(() => {
    const snapshot = processingQuery.snapshot;

    if (!snapshot) return;

    const previous = previousProcessingCountRef.current;
    previousProcessingCountRef.current = processingCount;

    // Captures the upload queue accepted, including the ones the server
    // finished before this banner mounted. Without them the notice would only
    // count the remainder (for example "13 uploaded", then "8 ready").
    const trackedIds = getTrackedCaptureIdsSeenBy(
      userId,
      snapshot.requestStartedAt,
    );

    if (previous == null) {
      // Mounted after the batch was already handled elsewhere: drop it
      // silently instead of announcing it on a later drain.
      if (processingCount === 0 && trackedIds.length > 0) {
        settleTrackedCaptureIds(userId, trackedIds);
      }

      return;
    }

    if (previous > processingCount) {
      invalidationThrottle.request();
    }

    if (previous > 0 && processingCount === 0) {
      const baselineIds = failedBaselineIdsRef.current ?? new Set<string>();
      const failedIds = new Set([
        ...baselineIds,
        ...failedIdsSeenRef.current,
        ...snapshot.status.failed.map((entry) => entry.id),
      ]);
      const trackedReadyCount = trackedIds.filter(
        (captureId) => !failedIds.has(captureId),
      ).length;
      const newlyFailed = [...failedIds].filter(
        (captureId) => !baselineIds.has(captureId),
      ).length;
      const readyCount =
        trackedIds.length > 0
          ? trackedReadyCount
          : Math.max(0, peakCountRef.current - newlyFailed);

      if (trackedIds.length > 0) {
        settleTrackedCaptureIds(userId, trackedIds);
      }

      if (readyCount > 0) {
        notifications.show({
          color: "brand",
          message: t("captures.processing.readyNotification", {
            count: readyCount,
          }),
        });
      }

      peakCountRef.current = 0;
      failedBaselineIdsRef.current = null;
      failedIdsSeenRef.current = new Set();
      setPeakCount(0);
      invalidationThrottle.flush();
    }
  }, [
    invalidationThrottle,
    processingQuery.snapshot,
    processingCount,
    t,
    userId,
  ]);

  const dismissFailed = async () => {
    if (failedItems.length === 0 || isDismissing) return;

    setIsDismissing(true);

    try {
      await Promise.all(
        failedItems.map(async (item) => {
          try {
            await CapturesService.capturesControllerRemoveV1(item.id);
          } catch (error) {
            // Already dismissed/deleted in another tab: nothing left to do.
            if (!(error instanceof ApiError && error.status === 404)) {
              throw error;
            }
          }
        }),
      );

      // The captures prefix also refreshes the processing status and the quota.
      invalidationThrottle.flush();
    } catch (error) {
      createErrorNotification(
        error instanceof Error ? error : new Error(String(error)),
      );
    } finally {
      setIsDismissing(false);
    }
  };

  if (processingCount === 0 && failedCount === 0) return null;

  const progress =
    peakCount > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(((peakCount - processingCount) / peakCount) * 100),
          ),
        )
      : 0;

  return (
    <Paper
      className={cn(
        "border-brand/30 bg-paper-2 rounded-md border p-3",
        className,
      )}
    >
      <Stack gap={"sm"}>
        {processingCount > 0 && (
          <div>
            <Group justify={"space-between"} gap={"xs"} wrap={"nowrap"}>
              <Group gap={"xs"} wrap={"nowrap"} className={"min-w-0"}>
                <Loader size={"xs"} color={"brand"} aria-hidden />
                <Text size={"sm"} className={"min-w-0 text-foreground"}>
                  {t("captures.processing.title", { count: processingCount })}
                </Text>
              </Group>
              {peakCount > 1 && (
                <Text
                  size={"xs"}
                  className={"text-muted shrink-0 tabular-nums"}
                >
                  {`${Math.max(0, peakCount - processingCount)}/${peakCount}`}
                </Text>
              )}
            </Group>
            <Progress
              value={progress}
              color={"brand"}
              size={"xs"}
              radius={"xl"}
              className={"mt-2"}
              aria-label={t("captures.processing.title", {
                count: processingCount,
              })}
            />
          </div>
        )}

        {failedCount > 0 && (
          <div>
            <Group justify={"space-between"} gap={"xs"} wrap={"wrap"}>
              <Group gap={"xs"} wrap={"nowrap"} className={"min-w-0"}>
                <IconAlertTriangle
                  size={16}
                  className={"text-status-danger-text shrink-0"}
                  aria-hidden
                />
                <Text size={"sm"} className={"min-w-0 text-foreground"}>
                  {t("captures.processing.failedTitle", { count: failedCount })}
                </Text>
              </Group>

              <Group gap={4} wrap={"nowrap"}>
                <Button
                  variant={"subtle"}
                  size={"compact-xs"}
                  onClick={() => setShowFailedFiles((current) => !current)}
                >
                  {showFailedFiles
                    ? t("captures.processing.hideFiles")
                    : t("captures.processing.showFiles")}
                </Button>
                <Button
                  variant={"default"}
                  size={"compact-xs"}
                  loading={isDismissing}
                  onClick={() => void dismissFailed()}
                >
                  {t("captures.processing.dismiss")}
                </Button>
              </Group>
            </Group>

            <Collapse expanded={showFailedFiles}>
              <ul
                className={
                  "bg-paper-3 m-0 mt-2 max-h-40 list-none space-y-1 overflow-y-auto rounded-sm p-2"
                }
              >
                {failedItems.map((item) => (
                  <li
                    key={item.id}
                    className={"text-muted truncate font-mono text-xs"}
                    title={item.originalFilename ?? undefined}
                  >
                    {item.originalFilename ?? t("captures.processing.untitled")}
                  </li>
                ))}
              </ul>
            </Collapse>
          </div>
        )}
      </Stack>
    </Paper>
  );
}
