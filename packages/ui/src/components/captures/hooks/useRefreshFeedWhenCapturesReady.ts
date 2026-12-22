import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { CaptureUploadAcceptedDto } from "@repo/wrapper/server";
import { useCaptureProcessingStatus } from "./useCaptureProcessingStatus";

interface PendingCaptures {
  ids: string[];
  acceptedAt: number;
}

const NO_PENDING: PendingCaptures = { ids: [], acceptedAt: 0 };

/**
 * The feed only lists captures that finished processing, and the upload modal
 * (which follows the processing) closes before that. Call the returned
 * function with the accepted captures: the feed is refetched as they finish.
 */
export function useRefreshFeedWhenCapturesReady() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(NO_PENDING);
  const isPending = pending.ids.length > 0;
  const { snapshot } = useCaptureProcessingStatus({
    enabled: isPending,
    active: isPending,
  });

  useEffect(() => {
    // An older response may not list the captures accepted after it started.
    if (!isPending || !snapshot) return;
    if (snapshot.requestStartedAt < pending.acceptedAt) return;

    const processingIds = new Set(
      snapshot.status.processing.map((item) => item.id),
    );
    const remaining = pending.ids.filter((id) => processingIds.has(id));
    if (remaining.length === pending.ids.length) return;

    setPending((current) => ({
      ...current,
      ids: current.ids.filter(
        (id) => processingIds.has(id) || !pending.ids.includes(id),
      ),
    }));
    void queryClient.invalidateQueries({ queryKey: ["feed"] });
  }, [isPending, pending, queryClient, snapshot]);

  return (captures: CaptureUploadAcceptedDto[]) => {
    if (captures.length === 0) return;
    setPending((current) => ({
      ids: [...current.ids, ...captures.map((capture) => capture.id)],
      acceptedAt: Date.now(),
    }));
  };
}
