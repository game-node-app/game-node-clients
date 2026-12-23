import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { useMutation } from "@tanstack/react-query";
import { toPng } from "html-to-image";
import { useState } from "react";
import { exportRecapVideo } from "#@/components/wrapped/util/exportRecapVideo";
import { createImage } from "#@/util/imageUtils";
import { NODE_DASH_HEIGHT, NODE_DASH_WIDTH } from "./nodeDashModel";

const SIZE = { width: NODE_DASH_WIDTH, height: NODE_DASH_HEIGHT };

async function shareOrDownload(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      // The share sheet refused the file: fall back to the download.
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Draws the card over the clip and hands the MP4 to the device: posts cannot carry video yet, so
 * it is shared or saved instead of published.
 */
export function useExportNodeDashVideo() {
  const { t } = useTranslation();
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: async ({ node, file }: { node: HTMLElement; file: File }) => {
      setProgress(0);
      const overlay = await toPng(node, { ...SIZE, pixelRatio: 1 });
      const video = await exportRecapVideo({
        file,
        overlay: await createImage(overlay),
        format: "story",
        size: SIZE,
        hero: { x: 0, y: 0, ...SIZE, radius: 0 },
        filenamePrefix: "gamenode-node-dash",
        onProgress: setProgress,
      });
      await shareOrDownload(video);
    },
    onError: (error) => {
      console.error(error);
      notifications.show({
        color: "red",
        message: t("feed.nodeDash.videoError"),
      });
    },
  });

  return { ...mutation, progress };
}
