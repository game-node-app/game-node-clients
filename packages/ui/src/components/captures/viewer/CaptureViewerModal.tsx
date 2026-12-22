import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  ActionIcon,
  Button,
  Collapse,
  Divider,
  Group,
  Loader,
  Menu,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useHotkeys } from "@tanstack/react-hotkeys";
import { useI18nContext, useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import {
  BulkCaptureActionDto,
  CreateReportRequestDto,
  FindTranslationsRequestDto,
} from "@repo/wrapper/server";
import {
  IconAlbum,
  IconBookmark,
  IconBookmarkFilled,
  IconCalendar,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconClock,
  IconCrop,
  IconDeviceDesktop,
  IconDots,
  IconExternalLink,
  IconEyeOff,
  IconFlag,
  IconHeart,
  IconHeartFilled,
  IconLink,
  IconMessageCircle,
  IconMovie,
  IconPalette,
  IconPencil,
  IconPhoto,
  IconPhotoStar,
  IconPin,
  IconPinFilled,
  IconShare,
  IconTrash,
  IconTrophy,
  IconX,
  IconZoomIn,
  IconZoomOut,
} from "@tabler/icons-react";
import { createErrorNotification, Link, Modal, cn } from "#@/util";
import { HOTKEYS } from "#@/util/hotkeys";
import { ThemeScope } from "#@/theme/ThemeScope";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { UserFollowActions } from "#@/components/follow/input/UserFollowActions";
import { ReportCreateFormModal } from "#@/components/report/modal/ReportCreateFormModal";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import {
  CaptureContextBadge,
  CaptureMomentChip,
  CapturePaletteStrip,
} from "../primitives";
import {
  useApplyPaletteAccentMutation,
  useBulkCaptureActionMutation,
  useCapture,
  useCaptureShowcase,
  useDeleteCaptureMutation,
  useFlagCaptureSpoilerMutation,
  useSetCoverCaptureMutation,
  useToggleCaptureLikeMutation,
  useToggleCaptureSaveMutation,
  useUpdateCaptureMutation,
  useUpdateShowcaseMutation,
} from "../hooks";
import {
  formatCompactCount,
  formatCapturePlaytimeHours,
  getCaptureImageUrl,
  getCaptureShareUrl,
  type CaptureVisibilityValue,
} from "../util/captureConstants";
import {
  CaptureCommentComposer,
  CaptureCommentsSection,
  CaptureCommentThread,
  CaptureCommentsPreview,
} from "./CaptureViewerComments";
import { toClearedCoverUpdate, toShowcaseUpdate } from "../util/showcaseUpdate";
import { CaptureEditModal } from "./CaptureEditModal";
import { CaptureReportModal } from "./CaptureReportModal";
import { CaptureUsageWarningModal } from "../warnings";
import {
  CAPTURE_IMAGE_MAX_ZOOM,
  CAPTURE_SWIPE_THRESHOLD,
  clampCaptureImageZoom,
  formatHoursLabel,
  formatViewerDate,
  formatViewerRelativeTime,
  getMobileSheetExpandedAfterDrag,
  getPagerWindow,
  simplifyAspectRatio,
  zoomCaptureImage,
  type CaptureImageZoom,
  type CaptureImageZoomBounds,
} from "./captureViewerUtils";

export interface CaptureViewerModalProps {
  opened: boolean;
  onClose: () => void;
  captures: CaptureResponseDto[];
  initialIndex?: number;
  /** e.g. `Vitrine de ThePrado` — shown after the position counter. */
  contextTitle?: string;
  onOpenAddToAlbum?: (capture: CaptureResponseDto) => void;
  onOpenCrop?: (capture: CaptureResponseDto) => void;
}

const clampIndex = (index: number, length: number) =>
  Math.min(Math.max(index, 0), Math.max(length - 1, 0));

/** Collapsed height of the mobile sheet (share of the viewport). */
const MOBILE_SHEET_COLLAPSED_RATIO = 0.46;
/** Expanded sheet leaves the close/navigation header visible. */
const MOBILE_SHEET_EXPANDED_TOP = 56;
/** One tap of the zoom buttons. */
const ZOOM_BUTTON_STEP = 1.5;
/** Visible hint on the cinema-mode button, kept in sync with the binding. */
const CINEMA_SHORTCUT = HOTKEYS.captures.toggleCinema;
/** A plain click on the desktop photo zooms to this level. */
const ZOOM_CLICK_SCALE = 2;
/** Double tap zooms to this level, a second double tap resets it. */
const ZOOM_DOUBLE_TAP_SCALE = 2.5;

const IDENTITY_ZOOM: CaptureImageZoom = { scale: 1, x: 0, y: 0 };

const getTouchDistance = (
  a: Pick<Touch, "clientX" | "clientY">,
  b: Pick<Touch, "clientX" | "clientY">,
) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

const VISIBILITY_LABELS = {
  public: "captures.visibility.publicAdjective",
  followers: "captures.visibility.followers",
  private: "captures.visibility.private",
} as const;

/**
 * Full-screen capture viewer (W3 owner / W3v visitor / M2 mobile).
 *
 * The component is intentionally self-contained: it owns navigation, cinema
 * mode, spoiler reveals, highlighting actions, reactions and comments, and
 * leaves album/crop pickers to the parent through the optional callbacks.
 */
export function CaptureViewerModal({
  opened,
  onClose,
  captures,
  initialIndex,
  contextTitle,
  onOpenAddToAlbum,
  onOpenCrop,
}: CaptureViewerModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      fullScreen
      withCloseButton={false}
      padding={0}
      radius={0}
      closeOnEscape={false}
      closeOnClickOutside={false}
      styles={{
        body: { height: "100%", padding: 0 },
        content: { height: "100%", maxHeight: "100dvh" },
      }}
    >
      {opened && (
        <CaptureViewerContent
          key={initialIndex ?? 0}
          onClose={onClose}
          captures={captures}
          initialIndex={initialIndex}
          contextTitle={contextTitle}
          onOpenAddToAlbum={onOpenAddToAlbum}
          onOpenCrop={onOpenCrop}
        />
      )}
    </Modal>
  );
}

interface CaptureViewerContentProps {
  onClose: () => void;
  captures: CaptureResponseDto[];
  initialIndex?: number;
  contextTitle?: string;
  onOpenAddToAlbum?: (capture: CaptureResponseDto) => void;
  onOpenCrop?: (capture: CaptureResponseDto) => void;
}

function CaptureViewerContent({
  onClose,
  captures,
  initialIndex,
  contextTitle,
  onOpenAddToAlbum,
  onOpenCrop,
}: CaptureViewerContentProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const viewerId = useUserId();
  const [currentIndex, setCurrentIndex] = useState(() =>
    clampIndex(initialIndex ?? 0, captures.length),
  );
  const [cinemaMode, setCinemaMode] = useState(false);
  const [manuallyRevealedIds, setManuallyRevealedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [revealedAchievementIds, setRevealedAchievementIds] = useState<
    Set<string>
  >(() => new Set());
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [editModalOpened, setEditModalOpened] = useState(false);
  const [reportModalOpened, setReportModalOpened] = useState(false);
  // Comment currently being reported, through the unified reports queue.
  const [reportedCommentId, setReportedCommentId] = useState<string | null>(
    null,
  );
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [imageZoom, setImageZoom] = useState<CaptureImageZoom>({
    ...IDENTITY_ZOOM,
  });
  // Height in px only while the mobile sheet is being dragged.
  const [sheetDragHeight, setSheetDragHeight] = useState<number | null>(null);
  const [accentSelection, setAccentSelection] = useState<{
    captureId: string;
    color: string;
  } | null>(null);
  const [touchStart, setTouchStart] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const commentsAnchorRef = useRef<HTMLDivElement | null>(null);
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const desktopCanvasRef = useRef<HTMLDivElement | null>(null);
  const desktopBoundsRef = useRef<CaptureImageZoomBounds | undefined>(
    undefined,
  );
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);
  const mobileCanvasRef = useRef<HTMLDivElement | null>(null);
  const mobileSheetRef = useRef<HTMLDivElement | null>(null);
  const sheetDragRef = useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    minHeight: number;
    maxHeight: number;
    moved: boolean;
  } | null>(null);
  const lastSheetDragAtRef = useRef(0);
  const pinchRef = useRef<{ distance: number; scale: number } | null>(null);
  const desktopPanRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    /** Measured once on pointer down to avoid layout reads while dragging. */
    bounds?: CaptureImageZoomBounds;
  } | null>(null);
  const panRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
    bounds?: CaptureImageZoomBounds;
  } | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(
    null,
  );

  const safeIndex = clampIndex(currentIndex, captures.length);
  const listedCapture = captures[safeIndex] ?? null;
  // `captures` is often a snapshot taken when the viewer opened, so read the
  // current one through its detail query: like/save/edit mutations patch and
  // invalidate that cache, which a frozen prop never sees.
  const liveCaptureQuery = useCapture(listedCapture?.id, {
    enabled: !!listedCapture,
    initialData: listedCapture ?? undefined,
  });
  const currentCapture =
    liveCaptureQuery.data?.id === listedCapture?.id
      ? (liveCaptureQuery.data ?? listedCapture)
      : listedCapture;
  const isOwner = viewerId === currentCapture?.profileUserId;
  const captionTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION,
    sourceId: currentCapture?.id,
    content: currentCapture?.caption,
    authorId: currentCapture?.profileUserId,
  });

  const showcaseQuery = useCaptureShowcase(currentCapture?.profileUserId, {
    enabled: Boolean(currentCapture) && isOwner,
  });
  const toggleLikeMutation = useToggleCaptureLikeMutation();
  const toggleSaveMutation = useToggleCaptureSaveMutation();
  const updateCaptureMutation = useUpdateCaptureMutation();
  const deleteCaptureMutation = useDeleteCaptureMutation();
  const flagSpoilerMutation = useFlagCaptureSpoilerMutation();
  const setCoverMutation = useSetCoverCaptureMutation();
  const bulkActionMutation = useBulkCaptureActionMutation();
  const updateShowcaseMutation = useUpdateShowcaseMutation();
  // Its own instance so removing the cover spins only the cover action.
  const clearCoverMutation = useUpdateShowcaseMutation();
  const applyAccentMutation = useApplyPaletteAccentMutation();

  const resetImageZoom = useCallback(() => {
    setImageZoom({ ...IDENTITY_ZOOM });
    pinchRef.current = null;
    panRef.current = null;
    lastTapRef.current = null;
  }, []);

  const goTo = useCallback(
    (index: number) => {
      // Each capture starts unzoomed so the next one is never cropped.
      resetImageZoom();
      setCurrentIndex(clampIndex(index, captures.length));
    },
    [captures.length, resetImageZoom],
  );
  const navigateBy = useCallback(
    (delta: number) => {
      resetImageZoom();
      setCurrentIndex((previous) =>
        clampIndex(
          clampIndex(previous, captures.length) + delta,
          captures.length,
        ),
      );
    },
    [captures.length, resetImageZoom],
  );

  /** Layout sizes of whichever layout (desktop rail or mobile) is visible. */
  const readImageZoomBounds = useCallback(():
    | CaptureImageZoomBounds
    | undefined => {
    const containers = [desktopCanvasRef.current, mobileCanvasRef.current];
    const container =
      containers.find(
        (element) =>
          element != null &&
          element.clientWidth > 0 &&
          element.clientHeight > 0,
      ) ?? containers.find((element) => element != null);

    const image = container?.querySelector<HTMLImageElement>(
      "img[data-capture-image]",
    );

    if (!container || !image) return undefined;

    return {
      imageWidth: image.clientWidth,
      imageHeight: image.clientHeight,
      containerWidth: container.clientWidth,
      containerHeight: container.clientHeight,
    };
  }, []);

  const zoomByFactor = useCallback(
    (factor: number, focus?: { x: number; y: number }) => {
      const bounds = readImageZoomBounds();

      setImageZoom((previous) =>
        zoomCaptureImage(previous, previous.scale * factor, bounds, focus),
      );
    },
    [readImageZoomBounds],
  );

  const zoomToScale = useCallback(
    (scale: number, focus?: { x: number; y: number }) => {
      const bounds = readImageZoomBounds();

      setImageZoom((previous) =>
        zoomCaptureImage(previous, scale, bounds, focus),
      );
    },
    [readImageZoomBounds],
  );

  // React registers wheel as a passive root listener, so zoom needs a native
  // listener to be able to stop the page from scrolling behind the viewer.
  useEffect(() => {
    const containers = [
      desktopCanvasRef.current,
      mobileCanvasRef.current,
    ].filter((element): element is HTMLDivElement => element != null);

    if (containers.length === 0) return;

    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;

      event.preventDefault();
      const container = event.currentTarget as HTMLDivElement;
      const rect = container.getBoundingClientRect();
      const factor = event.deltaY < 0 ? 1.2 : 1 / 1.2;

      zoomByFactor(factor, {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      });
    };

    containers.forEach((container) =>
      container.addEventListener("wheel", handleWheel, { passive: false }),
    );

    return () => {
      containers.forEach((container) =>
        container.removeEventListener("wheel", handleWheel),
      );
    };
  }, [currentCapture?.id, zoomByFactor]);

  // Keep the cached desktop pan limits fresh when the canvas or the photo
  // changes size (cinema mode, breakpoints, window resizes), so a drag never
  // clamps against a stale layout. ResizeObserver does not react to the zoom
  // transform, which does not change layout.
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;

    const container = desktopCanvasRef.current;

    if (!container) return;

    const measure = () => {
      if (container.clientWidth === 0 || container.clientHeight === 0) return;

      const bounds = readImageZoomBounds();

      desktopBoundsRef.current = bounds;
      setImageZoom((previous) => clampCaptureImageZoom(previous, bounds));
    };

    const observer = new ResizeObserver(measure);
    const image = container.querySelector<HTMLImageElement>(
      "img[data-capture-image]",
    );

    observer.observe(container);
    if (image) observer.observe(image);

    return () => observer.disconnect();
  }, [currentCapture?.id, readImageZoomBounds]);

  // Arrow-key navigation can select a thumbnail outside the visible strip, so
  // keep the active one in view without moving the rest of the viewer.
  useEffect(() => {
    const thumb = activeThumbRef.current;

    if (!thumb || typeof thumb.scrollIntoView !== "function") return;

    thumb.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }, [captures.length, safeIndex]);

  const toggleLike = useCallback(() => {
    if (!currentCapture || !viewerId) return;

    toggleLikeMutation.mutate({
      captureId: currentCapture.id,
      liked: !currentCapture.isLikedByViewer,
    });
  }, [currentCapture, viewerId, toggleLikeMutation]);

  const zoomOut = () => zoomByFactor(1 / ZOOM_BUTTON_STEP);

  // Mantine's nested modals portal outside this viewer, so a key aimed at
  // another dialog must never close the viewer even if its exclusive scope is
  // temporarily bypassed. Claim the event only when the viewer handles it, so
  // an external dialog can still process its own Escape.
  const handleViewerEscape = (event: KeyboardEvent) => {
    const targetDialog =
      event.target instanceof Element
        ? event.target.closest('[role="dialog"]')
        : null;

    if (targetDialog && !targetDialog.querySelector("[data-gn-media-viewer]")) {
      return;
    }

    event.preventDefault();

    if (cinemaMode) {
      setCinemaMode(false);
      return;
    }

    onClose();
  };

  useHotkeys(
    [
      {
        hotkey: HOTKEYS.captures.previous,
        callback: () => navigateBy(-1),
      },
      {
        hotkey: HOTKEYS.captures.next,
        callback: () => navigateBy(1),
      },
      {
        hotkey: HOTKEYS.captures.toggleLike,
        callback: toggleLike,
        options: { requireReset: true },
      },
      {
        hotkey: HOTKEYS.captures.toggleCinema,
        callback: () => setCinemaMode((previous) => !previous),
        options: { requireReset: true },
      },
      {
        hotkey: HOTKEYS.captures.zoomIn,
        callback: () => zoomByFactor(ZOOM_BUTTON_STEP),
      },
      {
        hotkey: HOTKEYS.captures.zoomOut,
        callback: zoomOut,
      },
      {
        hotkey: HOTKEYS.captures.resetZoom,
        callback: resetImageZoom,
      },
      {
        hotkey: HOTKEYS.captures.close,
        callback: handleViewerEscape,
        options: {
          preventDefault: false,
          requireReset: true,
          stopPropagation: false,
        },
      },
    ],
    {
      ignoreInputs: true,
      target: typeof window === "undefined" ? undefined : window,
    },
  );

  if (!currentCapture) {
    return (
      <ThemeScope
        theme={"gamenode"}
        surface
        data-gn-media-viewer=""
        className={
          "flex h-full min-h-[100dvh] w-full items-center justify-center"
        }
      >
        <Text c="dimmed">{t("captures.common.loading")}</Text>
      </ThemeScope>
    );
  }

  const capture = currentCapture;
  const gameName = capture.game?.name ?? t("captures.common.unknownGame");
  const authorName = capture.author?.username ?? gameName;
  const resolvedContextTitle =
    contextTitle ?? t("captures.viewer.galleryOf", { username: authorName });
  const imageSource = getCaptureImageUrl(
    capture.imageUrl || capture.storageKey,
  );
  const spoilerHidden =
    capture.viewerShouldBlur && !manuallyRevealedIds.has(capture.id);
  const captureIsSpoiler =
    capture.isSpoiler || capture.communitySpoilerFlags >= 3;
  const positionLabel = t("captures.viewer.position", {
    current: safeIndex + 1,
    total: captures.length,
  });
  const visibilityLabel = t(
    VISIBILITY_LABELS[capture.visibility as CaptureVisibilityValue],
  );
  const publishedAgo = formatViewerRelativeTime(capture.createdAt, language);
  const aspectLabel = simplifyAspectRatio(capture.width, capture.height);
  const fileLabel = capture.originalFormat?.toUpperCase();
  const metadataLabel = [
    `${capture.width} × ${capture.height}`,
    aspectLabel,
    fileLabel,
  ]
    .filter(Boolean)
    .join(" · ");

  const contextNotes = [
    capture.moments.includes("photo_mode")
      ? t("captures.viewer.capturedInPhotoMode")
      : undefined,
    capture.crop
      ? t("captures.viewer.editedCropNote", {
          aspect: capture.crop.aspect,
        })
      : undefined,
  ].filter((note): note is string => Boolean(note));

  const playtimeHours = formatCapturePlaytimeHours(
    capture.playtimeMinutesAtCapture,
  );
  const playtimeHoursLabel =
    playtimeHours != null
      ? formatHoursLabel(capture.playtimeMinutesAtCapture, language)
      : undefined;
  const playtimeSourceNote = capture.playtimeSource
    ? capture.playtimeSource === "steam"
      ? t("captures.viewer.playtimeSyncSource")
      : t("captures.viewer.playtimeLibrarySource")
    : undefined;
  const captureDateLabel = formatViewerDate(capture.capturedAt);
  const achievementOffsetMinutes = capture.achievementUnlockedOffsetMinutes;
  const achievementHidden =
    !isOwner &&
    capture.viewerShouldBlur &&
    !revealedAchievementIds.has(capture.id);
  const hasAutomaticContext = Boolean(
    playtimeHoursLabel ||
      capture.platformLabel ||
      captureDateLabel ||
      capture.achievementName,
  );

  const thresholdHoursLabel = formatHoursLabel(
    capture.spoilerThresholdMinutes,
    language,
  );
  const viewerHoursLabel = formatHoursLabel(
    capture.viewerPlaytimeMinutes,
    language,
  );
  const spoilerThresholdNote =
    thresholdHoursLabel && viewerHoursLabel
      ? t("captures.viewer.spoilerThresholdCompare", {
          threshold: thresholdHoursLabel,
          game: gameName,
          viewerHours: viewerHoursLabel,
        })
      : t("captures.viewer.spoilerThresholdGeneral", { game: gameName });

  const palette = capture.palette ?? [];
  const selectedAccentColor =
    accentSelection?.captureId === capture.id &&
    palette.includes(accentSelection.color)
      ? accentSelection.color
      : palette[0];

  const revealSpoiler = () => {
    setManuallyRevealedIds((previous) => {
      const next = new Set(previous);
      next.add(capture.id);
      return next;
    });
  };

  const hideSpoiler = () => {
    setManuallyRevealedIds((previous) => {
      const next = new Set(previous);
      next.delete(capture.id);
      return next;
    });
  };

  const revealAchievement = () => {
    setRevealedAchievementIds((previous) => {
      const next = new Set(previous);
      next.add(capture.id);
      return next;
    });
  };

  const toggleSave = () => {
    // The owner cannot save their own capture; the UI shows a read-only stat.
    if (!viewerId || isOwner) return;

    toggleSaveMutation.mutate({
      captureId: capture.id,
      saved: !capture.isSavedByViewer,
    });
  };

  const share = async () => {
    const url = getCaptureShareUrl(capture.id);

    try {
      await navigator.clipboard.writeText(url);
      notifications.show({ message: t("captures.common.linkCopied") });
    } catch (error) {
      createErrorNotification(error as Error);
    }
  };

  const openOriginal = () => {
    if (!imageSource || typeof window === "undefined") return;

    window.open(imageSource, "_blank", "noopener,noreferrer");
  };

  const toggleSpoiler = () => {
    updateCaptureMutation.mutate({
      captureId: capture.id,
      update: { isSpoiler: !capture.isSpoiler },
    });
  };

  const flagSpoiler = () => {
    flagSpoilerMutation.mutate(
      { captureId: capture.id },
      {
        onSuccess: () => {
          notifications.show({
            message: t("captures.viewer.spoilerFlagged"),
          });
        },
      },
    );
  };

  const isShowcaseCover = showcaseQuery.data?.coverCapture?.id === capture.id;

  /**
   * Toggles this capture as the profile cover, like the pin next to it: a
   * second tap on the current cover removes it and the banner shows again.
   */
  const toggleCover = () => {
    if (isShowcaseCover) {
      const showcase = showcaseQuery.data;
      if (!showcase) return;

      clearCoverMutation.mutate(toClearedCoverUpdate(showcase), {
        onSuccess: () => {
          notifications.show({
            message: t("captures.cover.coverRemoved"),
          });
        },
      });
      return;
    }

    setCoverMutation.mutate(
      { captureId: capture.id },
      {
        onSuccess: () => {
          notifications.show({
            message: t("captures.cover.coverUpdated"),
          });
        },
      },
    );
  };

  const togglePin = () => {
    if (capture.isPinnedInShowcase) {
      const showcase = showcaseQuery.data;

      if (!showcase) {
        void showcaseQuery.refetch();
        return;
      }

      const update = toShowcaseUpdate(showcase);
      updateShowcaseMutation.mutate({
        ...update,
        slots: update.slots.filter((slot) => slot.captureId !== capture.id),
        // An unpinned capture can no longer be the cover.
        coverCaptureId:
          update.coverCaptureId === capture.id ? null : update.coverCaptureId,
      });
      return;
    }

    bulkActionMutation.mutate({
      captureIds: [capture.id],
      action: BulkCaptureActionDto.action.PIN_TO_SHOWCASE,
    });
  };

  const removeCapture = () => {
    deleteCaptureMutation.mutate(
      { captureId: capture.id },
      {
        onSuccess: () => {
          setDeleteModalOpened(false);
          onClose();
        },
      },
    );
  };

  const ownerIsSupporter =
    capture.author?.isSupporter ?? showcaseQuery.data?.isSupporter ?? false;

  const applyAccent = () => {
    if (!selectedAccentColor) return;

    if (!ownerIsSupporter) {
      notifications.show({
        message: t("captures.viewer.supporterAccentPrompt"),
      });
      return;
    }

    applyAccentMutation.mutate(
      { hexColor: selectedAccentColor },
      {
        onSuccess: () => {
          notifications.show({
            message: t("captures.viewer.accentApplied"),
          });
        },
      },
    );
  };

  /**
   * Owner-only highlight actions, shared by the desktop rail and the mobile
   * sheet so both surfaces offer the same pin/cover/album/spoiler controls.
   */
  const highlightActions: {
    key: string;
    icon: ReactNode;
    label: string;
    active?: boolean;
    loading?: boolean;
    onClick: () => void;
  }[] = [
    {
      key: "pin",
      icon: capture.isPinnedInShowcase ? (
        <IconPinFilled size={16} />
      ) : (
        <IconPin size={16} />
      ),
      label: capture.isPinnedInShowcase
        ? t("captures.showcase.pinned")
        : t("captures.showcase.pin"),
      active: capture.isPinnedInShowcase,
      loading: bulkActionMutation.isPending || updateShowcaseMutation.isPending,
      onClick: togglePin,
    },
    {
      key: "cover",
      icon: <IconPhotoStar size={16} />,
      label: isShowcaseCover
        ? t("captures.cover.isCover")
        : t("captures.cover.setAsCover"),
      active: isShowcaseCover,
      loading: setCoverMutation.isPending || clearCoverMutation.isPending,
      onClick: toggleCover,
    },
    ...(onOpenAddToAlbum
      ? [
          {
            key: "album",
            icon: <IconAlbum size={16} />,
            label: t("captures.viewer.addToAlbum"),
            onClick: () => onOpenAddToAlbum(capture),
          },
        ]
      : []),
    {
      key: "spoiler",
      icon: <IconEyeOff size={16} />,
      label: capture.isSpoiler
        ? t("captures.viewer.unmarkSpoiler")
        : t("captures.viewer.markSpoiler"),
      active: capture.isSpoiler,
      loading: updateCaptureMutation.isPending,
      onClick: toggleSpoiler,
    },
  ];

  const getCanvasFocus = (
    container: HTMLDivElement | null,
    clientX: number,
    clientY: number,
  ) => {
    if (!container) return undefined;

    const rect = container.getBoundingClientRect();

    return {
      x: clientX - rect.left - rect.width / 2,
      y: clientY - rect.top - rect.height / 2,
    };
  };

  const getTouchFocus = (clientX: number, clientY: number) =>
    getCanvasFocus(mobileCanvasRef.current, clientX, clientY);

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    const touches = event.touches;

    if (touches.length >= 2) {
      const first = touches[0];
      const second = touches[1];

      if (!first || !second) return;

      pinchRef.current = {
        distance: Math.max(1, getTouchDistance(first, second)),
        scale: imageZoom.scale,
      };
      panRef.current = null;
      lastTapRef.current = null;
      setTouchStart(null);
      return;
    }

    const touch = touches[0];

    if (!touch) return;

    panRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      originX: imageZoom.x,
      originY: imageZoom.y,
      moved: false,
      bounds: readImageZoomBounds(),
    };
    setTouchStart({ x: touch.clientX, y: touch.clientY });
  };

  const handleTouchMove = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length >= 2 && pinchRef.current) {
      const first = event.touches[0];
      const second = event.touches[1];

      if (!first || !second) return;

      const distance = Math.max(1, getTouchDistance(first, second));
      const focus = getTouchFocus(
        (first.clientX + second.clientX) / 2,
        (first.clientY + second.clientY) / 2,
      );

      // The pinched point stays under the fingers; each frame scales from the
      // gesture start so no rounding accumulates.
      zoomToScale(
        pinchRef.current.scale * (distance / pinchRef.current.distance),
        focus,
      );
      return;
    }

    const pan = panRef.current;
    const touch = event.touches[0];

    if (!pan || !touch || imageZoom.scale <= 1) return;

    const deltaX = touch.clientX - pan.startX;
    const deltaY = touch.clientY - pan.startY;

    if (Math.abs(deltaX) > 3 || Math.abs(deltaY) > 3) pan.moved = true;

    setImageZoom((previous) =>
      clampCaptureImageZoom(
        {
          scale: previous.scale,
          x: pan.originX + deltaX,
          y: pan.originY + deltaY,
        },
        pan.bounds,
      ),
    );
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const touch = event.changedTouches[0];

    if (pinchRef.current) {
      pinchRef.current = null;

      if (event.touches.length === 0) {
        panRef.current = null;
        setTouchStart(null);
        setImageZoom((previous) =>
          clampCaptureImageZoom(previous, readImageZoomBounds()),
        );
      }
      return;
    }

    if (!touch) {
      setTouchStart(null);
      return;
    }

    const now = Date.now();
    const lastTap = lastTapRef.current;
    const isDoubleTap =
      lastTap != null &&
      now - lastTap.time < 320 &&
      Math.abs(touch.clientX - lastTap.x) < 28 &&
      Math.abs(touch.clientY - lastTap.y) < 28;

    lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };

    if (isDoubleTap) {
      lastTapRef.current = null;

      if (imageZoom.scale > 1) {
        resetImageZoom();
      } else {
        zoomToScale(
          ZOOM_DOUBLE_TAP_SCALE,
          getTouchFocus(touch.clientX, touch.clientY),
        );
      }

      panRef.current = null;
      setTouchStart(null);
      return;
    }

    const panned = panRef.current?.moved ?? false;

    if (panned) lastTapRef.current = null;

    if (event.touches.length === 0) {
      panRef.current = null;
      setTouchStart(null);
    }

    // While zoomed, a swipe moves the photo instead of flipping it.
    if (imageZoom.scale > 1 || !touchStart) return;

    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;

    if (
      Math.abs(deltaX) >= CAPTURE_SWIPE_THRESHOLD &&
      Math.abs(deltaX) > Math.abs(deltaY)
    ) {
      navigateBy(deltaX < 0 ? 1 : -1);
    }

    setTouchStart(null);
  };

  const handleTouchCancel = () => {
    pinchRef.current = null;
    panRef.current = null;
    setTouchStart(null);
  };

  const handleDesktopPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0 || imageZoom.scale <= 1) return;

    const bounds = readImageZoomBounds();

    desktopBoundsRef.current = bounds;
    desktopPanRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: imageZoom.x,
      originY: imageZoom.y,
      bounds,
    };

    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Synthetic pointers have no active capture.
    }
  };

  const handleDesktopPointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const pan = desktopPanRef.current;

    if (!pan || pan.pointerId !== event.pointerId) return;

    setImageZoom((previous) =>
      clampCaptureImageZoom(
        {
          scale: previous.scale,
          x: pan.originX + (event.clientX - pan.startX),
          y: pan.originY + (event.clientY - pan.startY),
        },
        desktopBoundsRef.current ?? pan.bounds,
      ),
    );
  };

  const finishDesktopPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (desktopPanRef.current?.pointerId !== event.pointerId) return;

    desktopPanRef.current = null;
    // The canvas may have changed size during the drag (e.g. cinema mode), so
    // settle against the current layout instead of the captured one.
    setImageZoom((previous) =>
      clampCaptureImageZoom(
        previous,
        desktopBoundsRef.current ?? readImageZoomBounds(),
      ),
    );
  };

  /**
   * The canvas shows a zoom-in cursor at 1x, so a plain click must zoom there.
   * While zoomed the same gesture is a pan, hence the 1x guard.
   */
  const handleDesktopCanvasClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (imageZoom.scale > 1 || spoilerHidden || !imageSource) return;

    zoomToScale(
      ZOOM_CLICK_SCALE,
      getCanvasFocus(desktopCanvasRef.current, event.clientX, event.clientY),
    );
  };

  const toggleMobileSheet = () => {
    // A drag that just ended must not also toggle the sheet through its click.
    if (Date.now() - lastSheetDragAtRef.current < 350) return;

    setMobileSheetExpanded((previous) => !previous);
  };

  const handleSheetPointerDown = (
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const sheet = mobileSheetRef.current;
    const frame = sheet?.parentElement;

    if (!sheet || !frame) return;

    const frameHeight = frame.clientHeight || window.innerHeight;
    const minHeight = frameHeight * MOBILE_SHEET_COLLAPSED_RATIO;
    const maxHeight = Math.max(
      minHeight,
      frameHeight - MOBILE_SHEET_EXPANDED_TOP,
    );

    sheetDragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: sheet.getBoundingClientRect().height || minHeight,
      minHeight,
      maxHeight,
      moved: false,
    };

    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Synthetic pointers (tests, assistive tech) have no active capture.
    }
  };

  const handleSheetPointerMove = (
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    const drag = sheetDragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const distance = event.clientY - drag.startY;

    if (Math.abs(distance) > 4) drag.moved = true;

    setSheetDragHeight(
      Math.min(
        Math.max(drag.startHeight - distance, drag.minHeight),
        drag.maxHeight,
      ),
    );
  };

  const finishSheetDrag = (
    event: ReactPointerEvent<HTMLButtonElement>,
    cancelled: boolean,
  ) => {
    const drag = sheetDragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    sheetDragRef.current = null;

    const distance = event.clientY - drag.startY;
    const nextHeight = Math.min(
      Math.max(drag.startHeight - distance, drag.minHeight),
      drag.maxHeight,
    );

    setSheetDragHeight(null);

    if (cancelled || !drag.moved) return;

    lastSheetDragAtRef.current = Date.now();

    setMobileSheetExpanded(
      getMobileSheetExpandedAfterDrag({
        distance,
        height: nextHeight,
        minHeight: drag.minHeight,
        maxHeight: drag.maxHeight,
      }),
    );
  };

  const viewerMenu = (onMedia: boolean) => (
    <CaptureViewerMenu
      isOwner={isOwner}
      onMedia={onMedia}
      onShare={() => void share()}
      onOpenOriginal={openOriginal}
      onEdit={() => setEditModalOpened(true)}
      onDelete={() => setDeleteModalOpened(true)}
      onReport={() => setReportModalOpened(true)}
      onOpenCrop={onOpenCrop ? () => onOpenCrop(capture) : undefined}
    />
  );

  const ambientGlow = imageSource ? (
    <img
      src={imageSource}
      alt={""}
      aria-hidden
      className={
        "pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-3xl"
      }
    />
  ) : null;

  return (
    <ThemeScope
      theme={"gamenode"}
      surface
      // Full-bleed media surface: theme atmosphere overlays (e.g. the Ruins
      // paper grid) must stay out of the photographs.
      data-gn-media-viewer=""
      className={"flex h-full min-h-[100dvh] w-full flex-col overflow-hidden"}
    >
      {/* Desktop: owner W3 / visitor W3v */}
      <div className={"hidden min-h-0 flex-1 md:flex"}>
        <div
          className={
            "relative flex min-w-0 flex-1 flex-col overflow-hidden bg-paper-0"
          }
        >
          <header
            className={
              "flex shrink-0 items-center justify-between gap-3 border-b border-line bg-paper-0 px-4 py-2.5"
            }
          >
            <Group gap={"sm"} wrap={"nowrap"} className={"min-w-0"}>
              <ActionIcon
                variant={"subtle"}
                color={"gray"}
                aria-label={t("captures.common.close")}
                onClick={onClose}
              >
                <IconX size={18} />
              </ActionIcon>
              <div className={"min-w-0"}>
                <Text size="sm" fw={600} className={"truncate"}>
                  {positionLabel}
                </Text>
                <Text size="xs" c="dimmed" className={"truncate"}>
                  {resolvedContextTitle} · {gameName}
                </Text>
              </div>
            </Group>

            <Group gap={"xs"} wrap={"nowrap"}>
              {capture.viewerShouldBlur &&
                manuallyRevealedIds.has(capture.id) && (
                  <Button
                    variant={"subtle"}
                    color={"gray"}
                    size={"compact-sm"}
                    leftSection={<IconEyeOff size={14} />}
                    onClick={hideSpoiler}
                  >
                    {t("captures.viewer.hideSpoiler")}
                  </Button>
                )}
              <Button
                variant={cinemaMode ? "light" : "subtle"}
                color={cinemaMode ? "brand" : "gray"}
                size={"compact-sm"}
                leftSection={<IconMovie size={15} />}
                aria-pressed={cinemaMode}
                onClick={() => setCinemaMode((previous) => !previous)}
              >
                {t("captures.viewer.cinemaMode")} [{CINEMA_SHORTCUT}]
              </Button>
              <Tooltip label={t("captures.common.share")} withArrow>
                <ActionIcon
                  variant={"subtle"}
                  color={"gray"}
                  aria-label={t("captures.common.share")}
                  onClick={() => void share()}
                >
                  <IconShare size={17} />
                </ActionIcon>
              </Tooltip>
              {viewerMenu(false)}
            </Group>
          </header>

          <div
            className={
              "relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-3"
            }
          >
            {!spoilerHidden && ambientGlow}

            <div
              ref={desktopCanvasRef}
              className={cn(
                "relative z-10 flex h-full w-full select-none items-center justify-center",
                imageZoom.scale > 1
                  ? "cursor-grab active:cursor-grabbing"
                  : "cursor-zoom-in",
              )}
              onPointerDown={handleDesktopPointerDown}
              onPointerMove={handleDesktopPointerMove}
              onPointerUp={finishDesktopPan}
              onPointerCancel={finishDesktopPan}
              onClick={handleDesktopCanvasClick}
            >
              {imageSource && (
                <img
                  src={imageSource}
                  alt={capture.caption ?? gameName}
                  data-capture-image=""
                  style={{
                    transform: `translate3d(${imageZoom.x}px, ${imageZoom.y}px, 0) scale(${imageZoom.scale})`,
                  }}
                  className={cn(
                    "pointer-events-none max-h-full max-w-full select-none object-contain transition-[filter] duration-300",
                    spoilerHidden && "blur-2xl",
                  )}
                  draggable={false}
                />
              )}

              {spoilerHidden && (
                <SpoilerGate gameName={gameName} onReveal={revealSpoiler} />
              )}
            </div>

            {/* Centered with a flex rail, not `-translate-y-1/2`: Mantine's
                `:active` press style sets `transform`, which would drop the
                button by half its height on every click. */}
            {captures.length > 1 && (
              <>
                <div
                  className={
                    "pointer-events-none absolute inset-y-0 left-4 z-20 flex items-center"
                  }
                >
                  <ActionIcon
                    variant={"filled"}
                    className={
                      "bg-media-scrim/70 text-media hover:bg-media-scrim/90 pointer-events-auto rounded-full backdrop-blur-sm"
                    }
                    size={"lg"}
                    aria-label={t("actions.goBack")}
                    disabled={safeIndex === 0}
                    onClick={() => navigateBy(-1)}
                  >
                    <IconChevronLeft size={20} />
                  </ActionIcon>
                </div>
                <div
                  className={
                    "pointer-events-none absolute inset-y-0 right-4 z-20 flex items-center"
                  }
                >
                  <ActionIcon
                    variant={"filled"}
                    className={
                      "bg-media-scrim/70 text-media hover:bg-media-scrim/90 pointer-events-auto rounded-full backdrop-blur-sm"
                    }
                    size={"lg"}
                    aria-label={t("actions.viewMore")}
                    disabled={safeIndex === captures.length - 1}
                    onClick={() => navigateBy(1)}
                  >
                    <IconChevronRight size={20} />
                  </ActionIcon>
                </div>
              </>
            )}

            <div
              className={"pointer-events-none absolute bottom-3 left-3 px-4"}
            >
              <CaptureContextBadge icon={<IconPhoto size={12} />}>
                {metadataLabel}
              </CaptureContextBadge>
            </div>

            {imageSource && !spoilerHidden && (
              <div className={"absolute bottom-3 right-3 z-20"}>
                <ImageViewerZoomControls
                  scale={imageZoom.scale}
                  onZoomIn={() => zoomByFactor(ZOOM_BUTTON_STEP)}
                  onZoomOut={() => zoomByFactor(1 / ZOOM_BUTTON_STEP)}
                  onReset={resetImageZoom}
                  className={"bg-media-scrim/70 backdrop-blur-sm"}
                />
              </div>
            )}
          </div>

          <div className={"shrink-0 border-t border-line bg-paper-0 px-4 py-3"}>
            {contextNotes.length > 0 && (
              <p className={"m-0 mt-1.5 text-xs text-dimmed"}>
                {contextNotes.join(" · ")}
              </p>
            )}

            {captures.length > 1 && (
              <div className={"mt-2.5 flex gap-2 overflow-x-auto pb-1"}>
                {captures.map((entry, index) => {
                  const entryImage = getCaptureImageUrl(
                    entry.imageUrl || entry.storageKey,
                  );
                  const entryHidden =
                    entry.viewerShouldBlur &&
                    !manuallyRevealedIds.has(entry.id);
                  const active = index === safeIndex;

                  return (
                    <button
                      key={entry.id}
                      type={"button"}
                      ref={active ? activeThumbRef : undefined}
                      aria-label={t("captures.viewer.position", {
                        current: index + 1,
                        total: captures.length,
                      })}
                      aria-current={active}
                      onClick={() => goTo(index)}
                      className={cn(
                        "focus-visible:ring-focus relative h-14 w-24 shrink-0 overflow-hidden rounded-md border transition-[border,opacity] focus-visible:outline-none focus-visible:ring-2",
                        active
                          ? "border-brand opacity-100"
                          : "border-line opacity-60 hover:opacity-100",
                      )}
                    >
                      {entryImage && (
                        <img
                          src={entryImage}
                          alt={""}
                          className={cn(
                            "h-full w-full object-cover",
                            entryHidden && "blur-md",
                          )}
                        />
                      )}
                      {active && (
                        <span
                          className={
                            "pointer-events-none absolute inset-0 rounded-md ring-2 ring-brand"
                          }
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              className={
                "mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-dimmed"
              }
            >
              <ShortcutHint keys={"← →"}>
                {t("captures.viewer.shortcutNavigate")}
              </ShortcutHint>
              <ShortcutHint keys={"L"}>
                {t("captures.viewer.shortcutLike")}
              </ShortcutHint>
              <ShortcutHint keys={"F"}>
                {t("captures.viewer.shortcutCinema")}
              </ShortcutHint>
              <ShortcutHint keys={"+ −"}>
                {t("captures.viewer.shortcutZoom")}
              </ShortcutHint>
              <ShortcutHint keys={"Esc"}>
                {t("captures.viewer.shortcutClose")}
              </ShortcutHint>
            </div>
          </div>
        </div>

        {!cinemaMode && (
          <aside
            className={
              "flex w-[420px] shrink-0 flex-col overflow-hidden border-l border-line bg-paper-0"
            }
          >
            <div className={"flex shrink-0 items-center gap-3 border-b border-line py-3 pl-4 pr-16"}>
              <UserAvatar
                userId={capture.author?.userId ?? capture.profileUserId}
                src={getCaptureImageUrl(capture.author?.avatarUrl)}
                radius={"xl"}
                size={"md"}
                className={"shrink-0"}
              >
                {capture.author?.username?.charAt(0).toUpperCase()}
              </UserAvatar>
              <div className={"min-w-0 flex-1"}>
                <Text size="sm" fw={600} className={"truncate"}>
                  {capture.author?.username}
                </Text>
                <Text size="xs" c="dimmed" className={"truncate"}>
                  {t("captures.viewer.publishedAgo", {
                    ago: publishedAgo ?? "",
                  })}{" "}
                  · {visibilityLabel}
                </Text>
              </div>
              {isOwner ? (
                <Button
                  variant={"default"}
                  size={"compact-xs"}
                  leftSection={<IconPencil size={13} />}
                  onClick={() => setEditModalOpened(true)}
                >
                  {t("captures.common.edit")}
                </Button>
              ) : (
                capture.author && (
                  <UserFollowActions targetUserId={capture.author.userId} />
                )
              )}
            </div>

            <div className={"min-h-0 flex-1 overflow-y-auto"}>
              <button
                type={"button"}
                onClick={() => setDetailsOpen((open) => !open)}
                aria-expanded={detailsOpen}
                className={
                  "focus-visible:ring-focus flex w-full items-center justify-between gap-2 border-b border-line px-4 py-2.5 text-left text-xs font-semibold text-dimmed transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
                }
              >
                {t("captures.viewer.detailsSection")}
                <IconChevronDown
                  size={14}
                  aria-hidden
                  className={cn(
                    "transition-transform",
                    detailsOpen && "rotate-180",
                  )}
                />
              </button>
              <Collapse expanded={detailsOpen}>
            {capture.game && (
              <Link
                href={`/game/${capture.game.id}`}
                className={
                  "mx-4 mt-3 flex items-center gap-3 rounded-md border border-line bg-paper-1 p-2 transition-colors hover:border-line-strong"
                }
              >
                <div
                  className={
                    "h-12 w-9 shrink-0 overflow-hidden rounded-md bg-paper-3"
                  }
                >
                  {capture.game.coverUrl && (
                    <img
                      src={capture.game.coverUrl}
                      alt={capture.game.name}
                      className={"h-full w-full object-cover"}
                    />
                  )}
                </div>
                <div className={"min-w-0 flex-1"}>
                  <Text size="xs" c="dimmed">
                    {t("captures.common.title")}
                  </Text>
                  <Text size="sm" fw={600} className={"truncate"}>
                    {capture.game.name}
                  </Text>
                </div>
                <IconChevronRight
                  size={16}
                  className={"shrink-0 text-dimmed"}
                  aria-hidden
                />
              </Link>
            )}

            {isOwner && (
              <div className={"border-b border-line p-4"}>
                <Text
                  size="xs"
                  fw={600}
                  c="dimmed"
                  tt={"uppercase"}
                  className={"tracking-wide"}
                >
                  {t("captures.viewer.highlightSection")}
                </Text>
                <div className={"mt-2 grid grid-cols-2 gap-2"}>
                  {highlightActions.map((action) => (
                    <HighlightAction
                      key={action.key}
                      active={action.active}
                      icon={action.icon}
                      label={action.label}
                      loading={action.loading}
                      onClick={action.onClick}
                    />
                  ))}
                </div>
              </div>
            )}

            {!isOwner && (
              <div className={"border-b border-line p-4"}>
                {captureIsSpoiler ? (
                  <div
                    className={
                      "rounded-md border border-line bg-paper-2 p-3 text-foreground"
                    }
                  >
                    <Group gap={6} wrap={"nowrap"}>
                      <IconEyeOff size={15} aria-hidden />
                      <Text size="sm" fw={600}>
                        {manuallyRevealedIds.has(capture.id)
                          ? t("captures.viewer.spoilerRevealedManual")
                          : t("captures.viewer.spoilerLabel")}
                      </Text>
                    </Group>
                    <p
                      className={"m-0 mt-1 text-xs leading-relaxed opacity-90"}
                    >
                      {spoilerThresholdNote}
                    </p>
                    <Group gap={"xs"} mt={"sm"} wrap={"wrap"}>
                      <Button
                        variant={"default"}
                        size={"compact-xs"}
                        leftSection={<IconFlag size={13} />}
                        loading={flagSpoilerMutation.isPending}
                        disabled={capture.hasViewerFlaggedSpoiler}
                        onClick={flagSpoiler}
                      >
                        {t("captures.viewer.markSpoiler")}
                      </Button>
                      <Button
                        variant={"subtle"}
                        color={"red"}
                        size={"compact-xs"}
                        leftSection={<IconFlag size={13} />}
                        onClick={() => setReportModalOpened(true)}
                      >
                        {t("captures.viewer.report")}
                      </Button>
                    </Group>
                  </div>
                ) : (
                  <Group gap={"xs"} wrap={"wrap"}>
                    <Button
                      variant={"default"}
                      size={"compact-xs"}
                      leftSection={<IconFlag size={13} />}
                      loading={flagSpoilerMutation.isPending}
                      disabled={capture.hasViewerFlaggedSpoiler}
                      onClick={flagSpoiler}
                    >
                      {t("captures.viewer.markSpoiler")}
                    </Button>
                    <Button
                      variant={"subtle"}
                      color={"red"}
                      size={"compact-xs"}
                      leftSection={<IconFlag size={13} />}
                      onClick={() => setReportModalOpened(true)}
                    >
                      {t("captures.viewer.report")}
                    </Button>
                  </Group>
                )}
              </div>
            )}

            {hasAutomaticContext && (
              <div className={"border-b border-line p-4"}>
                <Text
                  size="xs"
                  fw={600}
                  c="dimmed"
                  tt={"uppercase"}
                  className={"tracking-wide"}
                >
                  {t("captures.viewer.autoContext")}
                </Text>
                <Stack gap={"sm"} mt={"sm"}>
                  {playtimeHoursLabel && (
                    <ContextRow
                      icon={<IconClock size={15} />}
                      title={t("captures.common.atHoursFull", {
                        hours: playtimeHoursLabel,
                      })}
                      note={playtimeSourceNote}
                    />
                  )}
                  {capture.platformLabel && (
                    <ContextRow
                      icon={<IconDeviceDesktop size={15} />}
                      title={capture.platformLabel}
                      note={
                        capture.originalFilename
                          ? t("captures.viewer.detectedFromFilename", {
                              filename: capture.originalFilename,
                            })
                          : undefined
                      }
                    />
                  )}
                  {captureDateLabel && (
                    <ContextRow
                      icon={<IconCalendar size={15} />}
                      title={captureDateLabel}
                      note={t("captures.viewer.originalCaptureDate")}
                    />
                  )}
                  {capture.achievementName && achievementHidden && (
                    <button
                      type={"button"}
                      onClick={revealAchievement}
                      className={
                        "focus-visible:ring-focus flex items-start gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2"
                      }
                    >
                      <IconTrophy
                        size={15}
                        className={"mt-0.5 shrink-0 text-brand-4"}
                        aria-hidden
                      />
                      <span className={"text-sm font-medium text-brand-4"}>
                        {t("captures.viewer.achievementHiddenSpoiler")}
                      </span>
                    </button>
                  )}
                  {capture.achievementName && !achievementHidden && (
                    <ContextRow
                      icon={<IconTrophy size={15} />}
                      title={t("captures.viewer.rightAfterAchievement", {
                        name: capture.achievementName,
                      })}
                      note={
                        achievementOffsetMinutes != null
                          ? t("captures.viewer.achievementUnlockedOffset", {
                              minutes: achievementOffsetMinutes,
                            })
                          : undefined
                      }
                    />
                  )}
                </Stack>
              </div>
            )}

            {capture.moments.length > 0 && (
              <div className={"border-b border-line p-4"}>
                <Text
                  size="xs"
                  fw={600}
                  c="dimmed"
                  tt={"uppercase"}
                  className={"tracking-wide"}
                >
                  {t("captures.viewer.momentsSection")}
                </Text>
                <div className={"mt-2 flex flex-wrap gap-1.5"}>
                  {capture.moments.map((moment) => (
                    <CaptureMomentChip
                      key={moment}
                      moment={moment}
                      size={"xs"}
                    />
                  ))}
                </div>
              </div>
            )}

            {palette.length > 0 && (
              <div className={"border-b border-line p-4"}>
                <Text
                  size="xs"
                  fw={600}
                  c="dimmed"
                  tt={"uppercase"}
                  className={"tracking-wide"}
                >
                  {t("captures.viewer.extractedPalette")}
                </Text>
                <div className={"mt-2"}>
                  <CapturePaletteStrip
                    colors={palette}
                    selectedColor={isOwner ? selectedAccentColor : undefined}
                    onSelectColor={
                      isOwner
                        ? (color) =>
                            setAccentSelection({
                              captureId: capture.id,
                              color,
                            })
                        : undefined
                    }
                  />
                </div>
                {isOwner && (
                  <Button
                    variant={"light"}
                    color={"brand"}
                    size={"compact-xs"}
                    mt={"sm"}
                    leftSection={<IconPalette size={13} />}
                    loading={applyAccentMutation.isPending}
                    onClick={applyAccent}
                  >
                    {t("captures.viewer.useColorAsAccent")} ·{" "}
                    {t("captures.common.supporter")}
                  </Button>
                )}
              </div>
            )}

              </Collapse>

              <div ref={commentsAnchorRef} className={"p-4"}>
                <CaptureCommentThread
                  key={capture.id}
                  captureId={capture.id}
                  commentsCount={capture.commentsCount}
                  viewerId={viewerId}
                  onReportComment={setReportedCommentId}
                  header={
                    capture.caption ? (
                      <div className={"flex items-start gap-3"}>
                        <UserAvatar
                          userId={
                            capture.author?.userId ?? capture.profileUserId
                          }
                          src={getCaptureImageUrl(capture.author?.avatarUrl)}
                          radius={"xl"}
                          size={32}
                          className={"shrink-0"}
                        >
                          {capture.author?.username?.charAt(0).toUpperCase()}
                        </UserAvatar>
                        <div className={"min-w-0 flex-1"}>
                          <ContentTranslationSwap
                            translation={captionTranslation}
                          >
                            <Text
                              size="sm"
                              className={
                                "whitespace-pre-wrap break-words leading-snug"
                              }
                            >
                              <span className={"mr-1.5 font-semibold"}>
                                {capture.author?.username}
                              </span>
                              {captionTranslation.content}
                            </Text>
                          </ContentTranslationSwap>
                          <Text size="xs" c="dimmed" mt={4}>
                            {publishedAgo}
                          </Text>
                          <ContentTranslationToggle
                            translation={captionTranslation}
                            className={"mt-0.5"}
                          />
                        </div>
                      </div>
                    ) : undefined
                  }
                />
              </div>
            </div>

            <div className={"shrink-0 border-t border-line"}>
              <div className={"flex items-center gap-1 px-3 py-2"}>
                <Button
                  variant={"subtle"}
                  color={capture.isLikedByViewer ? "brand" : "gray"}
                  size={"compact-md"}
                  radius={"xl"}
                  aria-pressed={capture.isLikedByViewer}
                  aria-label={`${t("actions.like")} · ${t(
                    "captures.viewer.likesCount",
                    { count: capture.likesCount },
                  )}`}
                  leftSection={
                    capture.isLikedByViewer ? (
                      <IconHeartFilled size={20} />
                    ) : (
                      <IconHeart size={20} />
                    )
                  }
                  className={"tabular-nums"}
                  onClick={toggleLike}
                >
                  {formatCompactCount(capture.likesCount, language)}
                </Button>
                <Button
                  variant={"subtle"}
                  color={"gray"}
                  size={"compact-md"}
                  radius={"xl"}
                  aria-label={t("actions.viewComments")}
                  leftSection={<IconMessageCircle size={20} />}
                  className={"tabular-nums"}
                  onClick={() => commentInputRef.current?.focus()}
                >
                  {formatCompactCount(capture.commentsCount, language)}
                </Button>
                <ActionIcon
                  variant={"subtle"}
                  color={"gray"}
                  size={"lg"}
                  radius={"xl"}
                  aria-label={t("actions.share")}
                  onClick={() => void share()}
                >
                  <IconShare size={20} />
                </ActionIcon>
                <div className={"flex-1"} />
                {isOwner ? (
                  <span
                    role={"img"}
                    aria-label={t("captures.saved.ownerSavesCount", {
                      count: capture.savesCount ?? 0,
                    })}
                    className={"inline-flex items-center gap-1.5 pr-2"}
                  >
                    <IconBookmark
                      size={20}
                      className={"text-dimmed"}
                      aria-hidden
                    />
                    <Text size="sm" className={"tabular-nums"}>
                      {formatCompactCount(capture.savesCount ?? 0, language)}
                    </Text>
                  </span>
                ) : (
                  <ActionIcon
                    variant={"subtle"}
                    color={capture.isSavedByViewer ? "brand" : "gray"}
                    size={"lg"}
                    aria-pressed={capture.isSavedByViewer}
                    aria-label={t("captures.common.save")}
                    onClick={toggleSave}
                  >
                    {capture.isSavedByViewer ? (
                      <IconBookmarkFilled size={22} />
                    ) : (
                      <IconBookmark size={22} />
                    )}
                  </ActionIcon>
                )}
              </div>
              <div className={"border-t border-line"}>
                <CaptureCommentComposer
                  key={capture.id}
                  captureId={capture.id}
                  viewerId={viewerId}
                  inputRef={commentInputRef}
                  variant={"pill"}
                />
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile: M2 */}
      <div
        className={
          "relative flex min-h-0 flex-1 flex-col overflow-hidden md:hidden"
        }
      >
        <div
          className={
            "relative flex min-h-0 flex-1 flex-col overflow-hidden bg-paper-0"
          }
        >
          {!spoilerHidden && ambientGlow}

          <div
            className={
              "media-ink absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 bg-gradient-to-b from-media-scrim/85 to-transparent px-3 pb-8 pt-3 text-media"
            }
          >
            <div className={"flex min-w-0 items-center gap-2"}>
              <ActionIcon
                variant={"transparent"}
                className={"text-media"}
                aria-label={t("captures.common.close")}
                onClick={onClose}
              >
                <IconX size={20} />
              </ActionIcon>
              <div className={"min-w-0"}>
                <Text size="xs" fw={600} className={"text-media"}>
                  {positionLabel}
                </Text>
                <Text size="xs" className={"truncate text-media-muted"}>
                  {resolvedContextTitle}
                </Text>
              </div>
            </div>
            <div className={"flex items-center gap-1"}>
              <ActionIcon
                variant={"transparent"}
                className={"text-media"}
                aria-label={t("captures.common.share")}
                onClick={() => void share()}
              >
                <IconShare size={18} />
              </ActionIcon>
              {viewerMenu(true)}
            </div>
          </div>

          <div
            ref={mobileCanvasRef}
            className={
              "relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 pt-16"
            }
            style={{ touchAction: "none" }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
          >
            {imageSource && (
              <img
                src={imageSource}
                alt={capture.caption ?? gameName}
                data-capture-image=""
                style={{
                  transform: `translate3d(${imageZoom.x}px, ${imageZoom.y}px, 0) scale(${imageZoom.scale})`,
                }}
                className={cn(
                  "pointer-events-none max-h-full max-w-full select-none object-contain transition-[filter] duration-300",
                  spoilerHidden && "blur-2xl",
                )}
                draggable={false}
              />
            )}

            {spoilerHidden && (
              <SpoilerGate gameName={gameName} onReveal={revealSpoiler} />
            )}
          </div>

          {/* The gesture legend and the zoom controls sit below the photo, in
              the band the collapsed sheet does not cover, so they never hide
              the capture itself. */}
          <div
            className={
              "relative z-10 flex shrink-0 items-center gap-2 px-3 pb-2"
            }
          >
            <span
              className={
                "min-w-0 flex-1 truncate rounded-full bg-media-scrim/70 px-3 py-1 text-center text-[11px] text-media backdrop-blur-sm"
              }
            >
              {t("captures.viewer.mobileGestureHint")}
            </span>
            {imageSource && !spoilerHidden && (
              <ImageViewerZoomControls
                scale={imageZoom.scale}
                onZoomIn={() => zoomByFactor(ZOOM_BUTTON_STEP)}
                onZoomOut={() => zoomByFactor(1 / ZOOM_BUTTON_STEP)}
                onReset={resetImageZoom}
                className={"shrink-0 bg-media-scrim/70 backdrop-blur-sm"}
              />
            )}
          </div>

          {/* Reserved for the collapsed sheet, so the photo is centered in the
              visible band instead of behind it. */}
          <div
            aria-hidden
            className={"shrink-0"}
            style={{ height: `${MOBILE_SHEET_COLLAPSED_RATIO * 100}%` }}
          />

          <div
            ref={mobileSheetRef}
            style={{
              height:
                sheetDragHeight != null
                  ? sheetDragHeight
                  : mobileSheetExpanded
                    ? `calc(100% - ${MOBILE_SHEET_EXPANDED_TOP}px)`
                    : `${MOBILE_SHEET_COLLAPSED_RATIO * 100}%`,
            }}
            className={cn(
              "absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-2xl border-t border-line bg-paper-1",
              sheetDragHeight == null
                ? "transition-[height] duration-300"
                : "transition-none",
            )}
          >
            <button
              type={"button"}
              className={
                "focus-visible:ring-focus flex w-full shrink-0 cursor-grab touch-none justify-center py-2 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2"
              }
              aria-expanded={mobileSheetExpanded}
              aria-label={t("captures.viewer.mobileGestureHint")}
              onPointerDown={handleSheetPointerDown}
              onPointerMove={handleSheetPointerMove}
              onPointerUp={(event) => finishSheetDrag(event, false)}
              onPointerCancel={(event) => finishSheetDrag(event, true)}
              onClick={toggleMobileSheet}
            >
              <span className={"h-1.5 w-10 rounded-full bg-line-strong"} />
            </button>

            <div className={"min-h-0 flex-1 overflow-y-auto px-4 pb-6"}>
              <div className={"flex items-start gap-3"}>
                <UserAvatar
                  userId={capture.author?.userId ?? capture.profileUserId}
                  src={getCaptureImageUrl(capture.author?.avatarUrl)}
                  radius={"xl"}
                  size={"md"}
                  className={"shrink-0"}
                >
                  {capture.author?.username?.charAt(0).toUpperCase()}
                </UserAvatar>
                <div className={"min-w-0 flex-1"}>
                  <Text size="sm" fw={600} className={"truncate"}>
                    {capture.author?.username}
                  </Text>
                  <Text size="xs" c="dimmed" className={"truncate"}>
                    {t("captures.viewer.publishedAgo", {
                      ago: publishedAgo ?? "",
                    })}{" "}
                    · {visibilityLabel}
                  </Text>
                </div>
                {isOwner ? (
                  <Button
                    variant={"default"}
                    size={"compact-xs"}
                    leftSection={<IconPencil size={13} />}
                    onClick={() => setEditModalOpened(true)}
                  >
                    {t("captures.common.edit")}
                  </Button>
                ) : (
                  <ActionIcon
                    variant={"subtle"}
                    color={"gray"}
                    aria-label={
                      mobileSheetExpanded
                        ? t("actions.showLess")
                        : t("actions.showMore")
                    }
                    onClick={() =>
                      setMobileSheetExpanded((previous) => !previous)
                    }
                  >
                    {mobileSheetExpanded ? (
                      <IconChevronDown size={17} />
                    ) : (
                      <IconChevronUp size={17} />
                    )}
                  </ActionIcon>
                )}
              </div>

              {capture.caption && (
                <div>
                  <ContentTranslationSwap translation={captionTranslation}>
                    <p
                      className={
                        "m-0 mt-2 border-l-2 border-brand pl-3 text-sm leading-relaxed text-foreground"
                      }
                    >
                      “{captionTranslation.content}”
                    </p>
                  </ContentTranslationSwap>
                  <ContentTranslationToggle
                    translation={captionTranslation}
                    className={"mt-1 pl-3"}
                  />
                </div>
              )}

              <div className={"mt-2 flex flex-wrap gap-1.5"}>
                {capture.game && (
                  <span
                    className={
                      "border-line bg-paper-2 text-muted inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs"
                    }
                  >
                    <IconPhoto size={12} aria-hidden />
                    {capture.game.name}
                  </span>
                )}
                {playtimeHoursLabel && (
                  <span
                    className={
                      "border-line bg-paper-2 text-muted inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs"
                    }
                  >
                    <IconClock size={12} aria-hidden />
                    {t("captures.common.atHours", {
                      hours: playtimeHoursLabel,
                    })}
                  </span>
                )}
                {capture.platformLabel && (
                  <span
                    className={
                      "border-line bg-paper-2 text-muted inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs"
                    }
                  >
                    <IconDeviceDesktop size={12} aria-hidden />
                    {capture.platformLabel}
                  </span>
                )}
                {capture.moments[0] && (
                  <CaptureMomentChip moment={capture.moments[0]} size={"xs"} />
                )}
              </div>

              {isOwner && (
                <div
                  role={"group"}
                  aria-label={t("captures.viewer.highlightSection")}
                  className={"mt-3 grid grid-cols-2 gap-2"}
                >
                  {highlightActions.map((action) => (
                    <HighlightAction
                      key={action.key}
                      layout={"inline"}
                      active={action.active}
                      icon={action.icon}
                      label={action.label}
                      loading={action.loading}
                      onClick={action.onClick}
                    />
                  ))}
                </div>
              )}

              <Group gap={"xs"} mt={"sm"} grow>
                <MobileAction
                  icon={
                    capture.isLikedByViewer ? (
                      <IconHeartFilled size={18} />
                    ) : (
                      <IconHeart size={18} />
                    )
                  }
                  label={formatCompactCount(capture.likesCount, language)}
                  active={capture.isLikedByViewer}
                  onClick={toggleLike}
                />
                <MobileAction
                  icon={<IconMessageCircle size={18} />}
                  label={formatCompactCount(capture.commentsCount, language)}
                  active={mobileSheetExpanded}
                  onClick={() => setMobileSheetExpanded(true)}
                />
                {isOwner ? (
                  <span
                    role={"img"}
                    aria-label={t("captures.saved.ownerSavesCount", {
                      count: capture.savesCount ?? 0,
                    })}
                    className={
                      "border-line bg-paper-2 text-muted flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-xs"
                    }
                  >
                    <IconBookmark size={18} aria-hidden />
                    <span className={"tabular-nums"}>
                      {formatCompactCount(capture.savesCount ?? 0, language)}
                    </span>
                  </span>
                ) : (
                  <MobileAction
                    icon={
                      capture.isSavedByViewer ? (
                        <IconBookmarkFilled size={18} />
                      ) : (
                        <IconBookmark size={18} />
                      )
                    }
                    label={t("captures.common.save")}
                    active={capture.isSavedByViewer}
                    onClick={toggleSave}
                  />
                )}
              </Group>

              {captures.length > 1 && (
                <div className={"mt-3 flex justify-center gap-1"}>
                  {getPagerWindow(captures, safeIndex).map(
                    ({ entry, index }) => (
                      <button
                        key={entry.id}
                        type={"button"}
                        aria-label={t("captures.viewer.position", {
                          current: index + 1,
                          total: captures.length,
                        })}
                        aria-current={index === safeIndex}
                        onClick={() => goTo(index)}
                        className={cn(
                          "h-1.5 rounded-full transition-[width,background-color]",
                          index === safeIndex
                            ? "w-5 bg-brand"
                            : "w-1.5 bg-line-strong",
                        )}
                      />
                    ),
                  )}
                </div>
              )}

              {mobileSheetExpanded && (
                <>
                  <Divider my={"sm"} />
                  <CaptureCommentsSection
                    key={capture.id}
                    captureId={capture.id}
                    commentsCount={capture.commentsCount}
                    viewerId={viewerId}
                    onReportComment={setReportedCommentId}
                    dense
                  />
                </>
              )}

              {!mobileSheetExpanded && capture.commentsCount > 0 && (
                <CaptureCommentsPreview
                  captureId={capture.id}
                  commentsCount={capture.commentsCount}
                  onExpand={() => setMobileSheetExpanded(true)}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <CaptureEditModal
        opened={editModalOpened}
        onClose={() => setEditModalOpened(false)}
        capture={capture}
      />
      <CaptureReportModal
        opened={reportModalOpened}
        onClose={() => setReportModalOpened(false)}
        capture={capture}
      />
      <ReportCreateFormModal
        opened={reportedCommentId !== null}
        onClose={() => setReportedCommentId(null)}
        sourceId={reportedCommentId ?? ""}
        sourceType={CreateReportRequestDto.sourceType.CAPTURE_COMMENT}
      />
      {(capture.reviewUsages?.length ?? 0) > 0 ||
      (capture.postUsages?.length ?? 0) > 0 ? (
        <CaptureUsageWarningModal
          opened={deleteModalOpened}
          onClose={() => setDeleteModalOpened(false)}
          action={"delete"}
          gameName={
            capture.reviewUsages?.[0]?.gameName ??
            capture.postUsages?.[0]?.gameName
          }
          captures={[capture]}
          onConfirm={removeCapture}
          loading={deleteCaptureMutation.isPending}
        />
      ) : (
        <Modal
          opened={deleteModalOpened}
          onClose={() => setDeleteModalOpened(false)}
          title={t("captures.common.delete")}
          centered
        >
          <Text size="sm">{t("captures.common.delete")}?</Text>
          <Group justify={"flex-end"} mt={"md"}>
            <Button
              variant={"default"}
              onClick={() => setDeleteModalOpened(false)}
            >
              {t("captures.common.cancel")}
            </Button>
            <Button
              color={"red"}
              loading={deleteCaptureMutation.isPending}
              onClick={removeCapture}
            >
              {t("captures.common.delete")}
            </Button>
          </Group>
        </Modal>
      )}
    </ThemeScope>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Small view parts                              */
/* -------------------------------------------------------------------------- */

interface SpoilerGateProps {
  gameName: string;
  onReveal: () => void;
}

function SpoilerGate({ gameName, onReveal }: SpoilerGateProps) {
  const { t } = useTranslation();

  return (
    <button
      type={"button"}
      onClick={onReveal}
      className={
        "bg-media-scrim/60 text-media absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 px-6 text-center backdrop-blur-md"
      }
    >
      <IconEyeOff size={26} className={"text-media"} aria-hidden />
      <span
        className={"text-media text-xs font-semibold uppercase tracking-wide"}
      >
        {t("captures.viewer.spoilerLabel")}
      </span>
      <span className={"text-media text-base font-semibold"}>{gameName}</span>
      <span className={"text-media-muted text-xs"}>
        <span className={"hidden md:inline"}>
          {t("captures.viewer.spoilerClickReveal")}
        </span>
        <span className={"md:hidden"}>
          {t("captures.viewer.spoilerTapReveal")}
        </span>
      </span>
    </button>
  );
}

interface ShortcutHintProps {
  keys: string;
  children: ReactNode;
}

function ShortcutHint({ keys, children }: ShortcutHintProps) {
  return (
    <span className={"inline-flex items-center gap-1"}>
      <kbd
        className={
          "border-line bg-paper-2 text-muted rounded border px-1.5 py-0.5 text-[10px] font-medium"
        }
      >
        {keys}
      </kbd>
      {children}
    </span>
  );
}

interface ImageViewerZoomControlsProps {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  className?: string;
}

/**
 * Shared zoom stepper: desktop sits it over the media canvas, mobile keeps it
 * in the band below the photo. The percentage doubles as the reset button.
 */
function ImageViewerZoomControls({
  scale,
  onZoomIn,
  onZoomOut,
  onReset,
  className,
}: ImageViewerZoomControlsProps) {
  const { t } = useTranslation();

  return (
    <div
      role={"group"}
      aria-label={t("captures.viewer.zoom")}
      className={cn(
        "text-media flex items-center gap-0.5 rounded-full p-0.5",
        className,
      )}
    >
      <ActionIcon
        variant={"transparent"}
        className={"hover:bg-media-scrim/60 text-media"}
        size={"sm"}
        aria-label={t("captures.viewer.zoomOut")}
        disabled={scale <= 1}
        onClick={onZoomOut}
      >
        <IconZoomOut size={16} />
      </ActionIcon>
      <button
        type={"button"}
        onClick={onReset}
        aria-label={t("captures.viewer.resetZoom")}
        className={
          "focus-visible:ring-focus text-media min-w-9 rounded px-0.5 text-[11px] font-medium tabular-nums focus-visible:outline-none focus-visible:ring-2"
        }
      >
        {Math.round(scale * 100)}%
      </button>
      <ActionIcon
        variant={"transparent"}
        className={"hover:bg-media-scrim/60 text-media"}
        size={"sm"}
        aria-label={t("captures.viewer.zoomIn")}
        disabled={scale >= CAPTURE_IMAGE_MAX_ZOOM}
        onClick={onZoomIn}
      >
        <IconZoomIn size={16} />
      </ActionIcon>
    </div>
  );
}

interface HighlightActionProps {
  icon: ReactNode;
  label: string;
  active?: boolean;
  loading?: boolean;
  /**
   * `stacked` (icon over label) fills the desktop rail; `inline` keeps the
   * mobile sheet to two short rows so the capture stays in view.
   */
  layout?: "stacked" | "inline";
  onClick: () => void;
}

function HighlightAction({
  icon,
  label,
  active = false,
  loading = false,
  layout = "stacked",
  onClick,
}: HighlightActionProps) {
  return (
    <button
      type={"button"}
      aria-pressed={active}
      aria-busy={loading || undefined}
      disabled={loading}
      onClick={onClick}
      className={cn(
        "focus-visible:ring-focus flex rounded-md border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-wait",
        layout === "stacked"
          ? "min-h-16 flex-col items-start gap-1 p-2.5"
          : "min-h-11 min-w-0 items-center gap-2 px-3 py-2",
        active
          ? "border-brand bg-brand/10 text-brand-4"
          : cn(
              "border-line text-foreground hover:border-line-strong",
              layout === "stacked" ? "bg-paper-1" : "bg-paper-2",
            ),
      )}
    >
      <span
        className={cn(
          "inline-flex shrink-0",
          active ? "text-brand-4" : "text-muted",
        )}
      >
        {loading ? <Loader size={16} color={"currentColor"} /> : icon}
      </span>
      <span className={"min-w-0 text-xs font-medium leading-tight"}>
        {label}
      </span>
    </button>
  );
}

interface ContextRowProps {
  icon: ReactNode;
  title: string;
  note?: string;
}

function ContextRow({ icon, title, note }: ContextRowProps) {
  return (
    <div className={"flex items-start gap-2"}>
      <span className={"mt-0.5 shrink-0 text-muted"}>{icon}</span>
      <div className={"min-w-0"}>
        <p className={"m-0 text-sm text-foreground"}>{title}</p>
        {note && <p className={"m-0 text-xs text-muted"}>{note}</p>}
      </div>
    </div>
  );
}

interface MobileActionProps {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}

function MobileAction({
  icon,
  label,
  active = false,
  onClick,
}: MobileActionProps) {
  return (
    <button
      type={"button"}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "focus-visible:ring-focus flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2",
        active
          ? "border-brand bg-brand/10 text-brand-4"
          : "border-line bg-paper-2 text-muted",
      )}
    >
      {icon}
      <span className={"tabular-nums"}>{label}</span>
    </button>
  );
}

interface CaptureViewerMenuProps {
  isOwner: boolean;
  onMedia?: boolean;
  onShare: () => void;
  onOpenOriginal: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onReport: () => void;
  onOpenCrop?: () => void;
}

function CaptureViewerMenu({
  isOwner,
  onMedia = false,
  onShare,
  onOpenOriginal,
  onEdit,
  onDelete,
  onReport,
  onOpenCrop,
}: CaptureViewerMenuProps) {
  const { t } = useTranslation();

  return (
    <Menu position={"bottom-end"} width={210} withinPortal>
      <Menu.Target>
        <ActionIcon
          variant={onMedia ? "transparent" : "subtle"}
          color={onMedia ? undefined : "gray"}
          className={onMedia ? "text-media" : undefined}
          aria-label={t("actions.showMore")}
        >
          <IconDots size={18} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<IconLink size={14} />} onClick={onShare}>
          {t("game.share.actions.copyLink")}
        </Menu.Item>
        <Menu.Item
          leftSection={<IconExternalLink size={14} />}
          onClick={onOpenOriginal}
        >
          {t("captures.crop.aspectOriginalShort")}
        </Menu.Item>
        {isOwner && onOpenCrop && (
          <Menu.Item leftSection={<IconCrop size={14} />} onClick={onOpenCrop}>
            {t("captures.crop.cropButton")}
          </Menu.Item>
        )}
        <Menu.Divider />
        {isOwner ? (
          <>
            <Menu.Item leftSection={<IconPencil size={14} />} onClick={onEdit}>
              {t("captures.common.edit")}
            </Menu.Item>
            <Menu.Item
              color={"red"}
              leftSection={<IconTrash size={14} />}
              onClick={onDelete}
            >
              {t("captures.common.delete")}
            </Menu.Item>
          </>
        ) : (
          <Menu.Item leftSection={<IconFlag size={14} />} onClick={onReport}>
            {t("captures.viewer.report")}
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
