import { useState } from "react";
import type {
  CaptureCropDto,
  CaptureUploadAcceptedDto,
} from "@repo/wrapper/server";
import {
  CaptureCropEditorModal,
  CaptureUploadModal,
  useRefreshFeedWhenCapturesReady,
  useRouter,
} from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";

interface CropRequest {
  imageUrl: string;
  originalWidth?: number;
  originalHeight?: number;
  initialCrop: CaptureCropDto | null;
  onConfirm: (crop: CaptureCropDto) => void;
}

interface Options {
  /** Owner of the captures being uploaded; empty while signed out. */
  userId?: string;
  onPublished?: (captures: CaptureUploadAcceptedDto[]) => void;
}

/**
 * Mobile upload stack shared by the M1 profile FAB and the M5 Home camera
 * entry: the M3/M4 sheet plus its non-destructive crop editor and the two
 * navigation callbacks the sheet needs. Returns the modal stack as an element
 * because it always renders in the same position as its caller.
 */
export function useMobileCaptureUpload({ userId, onPublished }: Options) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const refreshFeedWhenReady = useRefreshFeedWhenCapturesReady();
  const [opened, setOpened] = useState(false);
  const [cropRequest, setCropRequest] = useState<CropRequest | null>(null);

  const handlePublished = (captures: CaptureUploadAcceptedDto[]) => {
    void queryClient.invalidateQueries({ queryKey: ["captures"] });
    refreshFeedWhenReady(captures);

    if (userId) {
      void queryClient.invalidateQueries({
        queryKey: ["userProfile", userId],
      });
    }

    onPublished?.(captures);
  };

  const modals = (
    <>
      <CaptureUploadModal
        variant={"mobile"}
        opened={opened}
        onClose={() => setOpened(false)}
        onPublished={handlePublished}
        onRequestCrop={(imageUrl, initialCrop, onConfirm) => {
          if (!imageUrl) return;

          setCropRequest({ imageUrl, initialCrop, onConfirm });
        }}
        onNavigateManageCaptures={() => {
          setOpened(false);

          if (userId) {
            void router.push(`/profile/${userId}/captures`);
          }
        }}
        onNavigateSupporter={() => {
          setOpened(false);
          void router.push("/preferences/supporter");
        }}
      />
      {cropRequest && (
        <CaptureCropEditorModal
          opened
          onClose={() => setCropRequest(null)}
          imageUrl={cropRequest.imageUrl}
          originalWidth={cropRequest.originalWidth}
          originalHeight={cropRequest.originalHeight}
          initialCrop={cropRequest.initialCrop}
          onConfirm={(crop) => {
            cropRequest.onConfirm(crop);
            setCropRequest(null);
          }}
        />
      )}
    </>
  );

  return {
    openUpload: () => setOpened(true),
    closeUpload: () => setOpened(false),
    modals,
  };
}
