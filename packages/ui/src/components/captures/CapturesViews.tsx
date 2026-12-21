import { useEffect, useState } from "react";
import { ActionIcon } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconCloudUpload } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureCropDto, CaptureResponseDto } from "@repo/wrapper/server";
import { useAppExperience } from "#@/theme/AppThemeProvider";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { cn, useRouter } from "#@/util";
import { CaptureAddToAlbumModal } from "./albums/CaptureAddToAlbumModal";
import { CaptureAlbumView } from "./albums/CaptureAlbumView";
import { CaptureCropEditorModal } from "./crop/CaptureCropEditorModal";
import { CaptureFeedProfilePanel } from "./feed/CaptureFeedProfilePanel";
import { CaptureFeedSidebar } from "./feed/CaptureFeedSidebar";
import { CaptureFeedView } from "./feed/CaptureFeedView";
import { HomeCapturesShowcase } from "./feed/HomeCapturesShowcase";
import { ProfileCapturesGalleryView } from "./gallery/ProfileCapturesGalleryView";
import { useUpdateCaptureMutation } from "./hooks/useCaptureMutations";
import { CaptureSavedView } from "./saved/CaptureSavedView";
import { CaptureShowcaseEditorModal } from "./showcase/CaptureShowcaseEditorModal";
import { ProfileCapturesShowcase } from "./showcase/ProfileCapturesShowcase";
import {
  CaptureDraftComposer,
  CaptureUploadModal,
  MOBILE_VIEWPORT_QUERY,
} from "./upload/CaptureUploadModal";
import {
  type CaptureFeedCriteria,
  DEFAULT_CAPTURE_FEED_CRITERIA,
  getCaptureImageUrl,
} from "./util/captureConstants";
import { CaptureViewerModal } from "./viewer/CaptureViewerModal";

interface ViewerRequest {
  captures: CaptureResponseDto[];
  initialIndex: number;
  contextTitle?: string;
}

interface CropRequest {
  imageUrl: string;
  originalWidth?: number;
  originalHeight?: number;
  slotNumber?: number;
  initialCrop: CaptureCropDto | null;
  onConfirm: (crop: CaptureCropDto) => void;
}

/**
 * Owns every cross-modal interaction of the capture screens: the viewer, the
 * upload surface, the showcase editor, the album picker and the crop editor.
 *
 * The screens stay presentational and only receive the callbacks they expose;
 * the stack below is rendered next to the screen, so opening a modal never
 * unmounts (or resets) the page underneath. Returns the stack as an element
 * because it is always rendered in the same position as its caller.
 */
function useCaptureModalStack(userId: string) {
  const router = useRouter();
  const updateCapture = useUpdateCaptureMutation();

  const [viewer, setViewer] = useState<ViewerRequest | null>(null);
  const [uploadOpened, setUploadOpened] = useState(false);
  const [editorOpened, setEditorOpened] = useState(false);
  const [addToAlbumIds, setAddToAlbumIds] = useState<string[]>([]);
  const [cropRequest, setCropRequest] = useState<CropRequest | null>(null);

  const openViewer = (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => {
    setViewer({ captures, initialIndex, contextTitle });
  };

  const openCropForCapture = (capture: CaptureResponseDto) => {
    const imageUrl = getCaptureImageUrl(capture.imageUrl);
    if (!imageUrl) return;

    setCropRequest({
      imageUrl,
      originalWidth: capture.width,
      originalHeight: capture.height,
      initialCrop: capture.crop ?? null,
      onConfirm: (crop) => {
        updateCapture.mutate({ captureId: capture.id, update: { crop } });
        setCropRequest(null);
      },
    });
  };

  const openUploadCrop = (
    previewUrl: string,
    initialCrop: CaptureCropDto | null,
    onConfirm: (crop: CaptureCropDto) => void,
  ) => {
    if (!previewUrl) return;

    setCropRequest({
      imageUrl: previewUrl,
      initialCrop,
      onConfirm: (crop) => {
        onConfirm(crop);
        setCropRequest(null);
      },
    });
  };

  const openShowcaseCrop = (
    capture: CaptureResponseDto,
    slotIndex: number,
    currentCrop: CaptureCropDto | null,
    onConfirm: (crop: CaptureCropDto) => void,
  ) => {
    const imageUrl = getCaptureImageUrl(capture.imageUrl);
    if (!imageUrl) return;

    setCropRequest({
      imageUrl,
      originalWidth: capture.width,
      originalHeight: capture.height,
      slotNumber: slotIndex + 1,
      initialCrop: currentCrop,
      onConfirm: (crop) => {
        onConfirm(crop);
        setCropRequest(null);
      },
    });
  };

  const modals = (
    <>
      <CaptureViewerModal
        opened={!!viewer}
        onClose={() => setViewer(null)}
        captures={viewer?.captures ?? []}
        initialIndex={viewer?.initialIndex}
        contextTitle={viewer?.contextTitle}
        onOpenAddToAlbum={(capture) => setAddToAlbumIds([capture.id])}
        onOpenCrop={openCropForCapture}
      />
      <CaptureUploadModal
        opened={uploadOpened}
        onClose={() => setUploadOpened(false)}
        onRequestCrop={openUploadCrop}
        onNavigateManageCaptures={() => {
          void router.push(`/profile/${userId}/captures`);
        }}
        onNavigateSupporter={() => {
          void router.push("/preferences/supporter");
        }}
      />
      <CaptureShowcaseEditorModal
        opened={editorOpened}
        onClose={() => setEditorOpened(false)}
        userId={userId}
        onRequestCrop={openShowcaseCrop}
      />
      <CaptureAddToAlbumModal
        opened={addToAlbumIds.length > 0}
        onClose={() => setAddToAlbumIds([])}
        userId={userId}
        captureIds={addToAlbumIds}
      />
      {cropRequest && (
        <CaptureCropEditorModal
          opened
          onClose={() => setCropRequest(null)}
          imageUrl={cropRequest.imageUrl}
          originalWidth={cropRequest.originalWidth}
          originalHeight={cropRequest.originalHeight}
          slotNumber={cropRequest.slotNumber}
          initialCrop={cropRequest.initialCrop}
          onConfirm={cropRequest.onConfirm}
        />
      )}
    </>
  );

  return {
    openViewer,
    openUpload: () => setUploadOpened(true),
    openEditor: () => setEditorOpened(true),
    modals,
  };
}

export interface ProfileCapturesSectionProps {
  userId: string;
  /** Defaults to the standalone `/profile/:id/captures` route. */
  onViewAll?: () => void;
}

/**
 * W1/M1 · profile showcase section wired to every capture surface. Rendered on
 * the profile main page, right below the favorite games.
 */
export function ProfileCapturesSection({
  userId,
  onViewAll,
}: ProfileCapturesSectionProps) {
  const router = useRouter();
  const profile = useUserProfile(userId);
  const modals = useCaptureModalStack(userId);

  return (
    <div className={"flex w-full min-w-0 flex-col"}>
      <ProfileCapturesShowcase
        userId={userId}
        username={profile.data?.username}
        onOpenViewer={modals.openViewer}
        onOpenUpload={modals.openUpload}
        onOpenEditor={modals.openEditor}
        onViewAll={() => {
          if (onViewAll) onViewAll();
          else void router.push(`/profile/${userId}/captures`);
        }}
      />
      {modals.modals}
    </div>
  );
}

export interface ProfileCapturesPageViewProps {
  userId: string;
  /** See `ProfileCapturesGalleryViewProps.withBackLink`. */
  withBackLink?: boolean;
}

/**
 * W2 · standalone captures page (`/profile/:id/captures`): albums, filters,
 * month-grouped gallery and the owner bulk actions.
 */
export function ProfileCapturesPageView({
  userId,
  withBackLink,
}: ProfileCapturesPageViewProps) {
  const router = useRouter();
  const modals = useCaptureModalStack(userId);

  return (
    <div className={"flex w-full min-w-0 flex-col"}>
      <ProfileCapturesGalleryView
        userId={userId}
        withBackLink={withBackLink}
        onOpenViewer={modals.openViewer}
        onOpenUpload={modals.openUpload}
        onOpenAlbum={(albumId) => {
          void router.push(`/profile/${userId}/captures/albums/${albumId}`);
        }}
      />
      {modals.modals}
    </div>
  );
}

export interface ProfileCaptureAlbumPageViewProps {
  userId: string;
  albumId: string;
}

/** W2b · narrated album page (`/profile/:id/captures/albums/:albumId`). */
export function ProfileCaptureAlbumPageView({
  userId,
  albumId,
}: ProfileCaptureAlbumPageViewProps) {
  const router = useRouter();
  const modals = useCaptureModalStack(userId);

  return (
    <div className={"flex w-full min-w-0 flex-col"}>
      <CaptureAlbumView
        albumId={albumId}
        profileUserId={userId}
        onOpenViewer={modals.openViewer}
        onBackToCaptures={() => {
          void router.push(`/profile/${userId}/captures`);
        }}
      />
      {modals.modals}
    </div>
  );
}

export interface CapturesFeedPageViewProps {
  /** Home section mode: no tabs (Community only), three groups and a "see all" link. */
  compact?: boolean;
  /**
   * Web layout: feed column plus a left rail with the viewer's profile and
   * latest captures (from `xl`) and a right rail with games and authors (also from `xl`).
   */
  withSidebar?: boolean;
  /**
   * Builds the post as a draft at the top of the feed instead of opening the
   * upload modal. Web only; mobile keeps the modal.
   */
  inlineComposer?: boolean;
}

/** M5 + web `/captures`: the community capture feed, with Following as an opt-in tab. */
export function CapturesFeedPageView({
  compact,
  withSidebar,
  inlineComposer,
}: CapturesFeedPageViewProps) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const router = useRouter();
  const isConsole = useAppExperience() === "console";
  const modals = useCaptureModalStack(viewerId ?? "");
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedCriteria, setSelectedCriteria] = useState<CaptureFeedCriteria>(
    DEFAULT_CAPTURE_FEED_CRITERIA,
  );
  const isMobileViewport = useMediaQuery(MOBILE_VIEWPORT_QUERY, false);
  const supportsInlineComposer = !!inlineComposer && !compact;
  const useInlineComposer = supportsInlineComposer && !isMobileViewport;

  useEffect(() => {
    if (!useInlineComposer) {
      // oxlint-disable-next-line react/set-state-in-effect -- close the draft when the upload surface switches to the modal
      setComposerOpen(false);
    }
  }, [useInlineComposer]);

  const openUpload = viewerId
    ? useInlineComposer
      ? () => {
          setComposerOpen(true);
          // The draft sits at the top of the feed.
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      : modals.openUpload
    : undefined;

  return (
    <div
      className={cn(
        "flex w-full min-w-0",
        withSidebar ? "justify-center gap-10" : "flex-col",
      )}
    >
      {withSidebar && !compact && viewerId && (
        <aside className={"hidden w-72 shrink-0 xl:block"}>
          <div className={"sticky top-6"}>
            <CaptureFeedProfilePanel
              onOpenViewer={modals.openViewer}
              onOpenUpload={openUpload}
            />
          </div>
        </aside>
      )}
      <div
        className={cn(
          "min-w-0",
          // Lifts the feed header into the empty shell topbar on wide screens
          // (the page adds 24px above this view).
          withSidebar &&
            "max-w-[630px] flex-1 max-xl:mt-[calc(-1*var(--app-shell-padding,0px))]",
          // The console topbar is painted and would hide the tabs.
          withSidebar &&
            !isConsole &&
            "xl:mt-[calc(-1*var(--app-shell-header-offset,0px)-24px)]",
        )}
      >
        <CaptureFeedView
          compact={compact}
          onOpenViewer={modals.openViewer}
          onOpenUpload={openUpload}
          composer={
            composerOpen && viewerId && useInlineComposer ? (
              <CaptureDraftComposer
                onClose={() => setComposerOpen(false)}
                onNavigateManageCaptures={() => {
                  void router.push(`/profile/${viewerId}/captures`);
                }}
                onNavigateSupporter={() => {
                  void router.push("/preferences/supporter");
                }}
              />
            ) : null
          }
          hideUploadOnXl={withSidebar}
          hideUploadOnSmall={supportsInlineComposer}
          criteria={selectedCriteria}
          onCriteriaChange={setSelectedCriteria}
        />
      </div>
      {withSidebar && !compact && (
        <aside className={"hidden w-72 shrink-0 xl:block"}>
          <div className={"sticky top-6"}>
            <CaptureFeedSidebar
              criteria={viewerId ? selectedCriteria : undefined}
            />
          </div>
        </aside>
      )}
      {/* Small web screens: a floating button where thumbs reach. */}
      {supportsInlineComposer && openUpload && !composerOpen && (
        <ActionIcon
          size={48}
          radius={"xl"}
          aria-label={t("captures.common.upload")}
          title={t("captures.common.upload")}
          className={"fixed bottom-5 right-5 z-[95] shadow-lg md:hidden"}
          onClick={openUpload}
        >
          <IconCloudUpload size={22} aria-hidden />
        </ActionIcon>
      )}
      {modals.modals}
    </div>
  );
}

export interface CapturesSavedPageViewProps {
  /** The mobile page shows the title in `AppPage`; web renders it in the view. */
  showTitle?: boolean;
  /** The mobile page has an `AppPage` back button; web keeps the link in the view. */
  showBackLink?: boolean;
}

/** Web `/captures/saved` and mobile saved list: the viewer's private bookmarks. */
export function CapturesSavedPageView({
  showTitle,
  showBackLink,
}: CapturesSavedPageViewProps) {
  const viewerId = useUserId();
  const modals = useCaptureModalStack(viewerId ?? "");

  return (
    <div className={"flex w-full min-w-0 flex-col"}>
      <CaptureSavedView
        showTitle={showTitle}
        showBackLink={showBackLink}
        onOpenViewer={modals.openViewer}
      />
      {modals.modals}
    </div>
  );
}

/**
 * Web Home captures entry point: asymmetric community mosaic that opens the
 * capture viewer/uploader in place and links to `/captures`.
 */
export function HomeCapturesSection() {
  const viewerId = useUserId();
  const modals = useCaptureModalStack(viewerId ?? "");

  return (
    <div className={"flex w-full min-w-0 flex-col"}>
      <HomeCapturesShowcase
        onOpenViewer={modals.openViewer}
        onOpenUpload={viewerId ? modals.openUpload : undefined}
      />
      {modals.modals}
    </div>
  );
}
