import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { CapturesService, PostsService } from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toBlob } from "html-to-image";
import { useRef } from "react";
import { capturesKeys } from "#@/components/captures/hooks/captureQueryKeys";
import { useUploadCaptureMutation } from "#@/components/captures/hooks/useCaptureMutations";
import { trackEvent } from "#@/util";
import { NODE_DASH_HEIGHT, NODE_DASH_WIDTH } from "./nodeDashModel";

const POLL_INTERVAL_MS = 1500;
const POLL_ATTEMPTS = 60;

/** A capture can only join a post after the server finished processing it. */
async function waitForCapture(captureId: string) {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
    const status = await CapturesService.capturesControllerGetProcessingStatusV1();
    if (status.failed.some((item) => item.id === captureId)) {
      throw new Error("Node Dash processing failed.");
    }
    if (!status.processing.some((item) => item.id === captureId)) return;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error("Node Dash processing timed out.");
}

export interface PublishNodeDashVariables {
  node: HTMLElement;
  gameId: number;
  /** Repeated as the capture caption: it is what screen readers and translation get. */
  text: string;
}

/** Turns the card into an image, uploads it as a capture and posts it. */
export function usePublishNodeDash(onPublished: () => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const upload = useUploadCaptureMutation({ notifyOnError: false });
  // A retry after a failed post must not upload the same image again.
  const uploaded = useRef<{ key: string; id: string } | null>(null);

  return useMutation({
    mutationFn: async ({ node, gameId, text }: PublishNodeDashVariables) => {
      const key = `${gameId}:${node.outerHTML}`;
      if (uploaded.current?.key !== key) {
        const blob = await toBlob(node, {
          width: NODE_DASH_WIDTH,
          height: NODE_DASH_HEIGHT,
          pixelRatio: 1,
        });
        if (!blob) throw new Error("Failed to generate the Node Dash card.");
        const file = new File([blob], `gamenode-node-dash-${Date.now()}.png`, {
          type: "image/png",
        });
        const accepted = await upload.mutateAsync({
          file,
          gameId,
          caption: text,
          forPost: true,
        });
        uploaded.current = { key, id: accepted.id };
      }
      const captureId = uploaded.current.id;
      await waitForCapture(captureId);
      return PostsService.postsControllerCreateV1({
        gameId,
        content: "",
        captureIds: [captureId],
      });
    },
    onSuccess: (post, { gameId }) => {
      uploaded.current = null;
      trackEvent("feed_post_published", {
        post_id: post.id,
        game_id: gameId,
        capture_count: 1,
        has_text: false,
        made_captures_public: false,
      });
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
      notifications.show({
        color: "green",
        message: t("feed.notice.postPublished"),
      });
      onPublished();
    },
    onError: (error) => {
      console.error(error);
      notifications.show({
        color: "red",
        message: t("feed.nodeDash.publishError"),
      });
    },
  });
}
