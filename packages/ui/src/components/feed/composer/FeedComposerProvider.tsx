import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import type {
  CaptureResponseDto,
  CaptureUploadAcceptedDto,
} from "@repo/wrapper/server";
import { useQueryClient } from "@tanstack/react-query";
import { useHooks } from "#@/context";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { capturesKeys } from "#@/components/captures/hooks/captureQueryKeys";
import { useRefreshFeedWhenCapturesReady } from "#@/components/captures/hooks/useRefreshFeedWhenCapturesReady";
import { CaptureMobileUploadModal } from "#@/components/captures/upload/CaptureMobileUploadModal";
import { CaptureUploadModal } from "#@/components/captures/upload/CaptureUploadModal";
import { trackEvent, useRouter } from "#@/util";
import {
  FeedComposerContext,
  type FeedComposerContextValue,
  type FeedComposerMode,
  type FeedComposerPrefill,
} from "./FeedComposerContext";
import { PostComposer } from "./PostComposer";
import { PostCapturePicker } from "./PostCapturePicker";
import { DiscardDraftModal } from "./DiscardDraftModal";
import {
  usePostDraft,
  type PostDraftController,
  type PostDraftGame,
} from "./usePostDraft";
import { FeedNoticeMessage } from "./FeedNoticeMessage";
import { FeedCreateButton } from "./FeedCreateButton";
import { FeedCreateSheet } from "./FeedCreateSheet";

export interface FeedComposerProviderProps {
  layout: "web" | "mobile";
  /** On a game's page: only posts, always about this game. */
  fixedGame?: PostDraftGame;
  children: ReactNode;
}

export interface FeedComposerInternalValue {
  layout: "web" | "mobile";
  fixedGame?: PostDraftGame;
  placeholder: string;
  mode: FeedComposerMode;
  postDraft: PostDraftController;
  captureDraftHasContent: boolean;
  captureDraftCount: number;
  setCaptureDraftHasContent: (hasContent: boolean) => void;
  setCaptureDraftCount: (count: number) => void;
  captureMounted: boolean;
  focusRequest: number;
  setMode: (mode: "post" | "capture") => void;
  openCapturePicker: (options?: { replaceCaptureId?: string }) => void;
  handleCaptureDraftPublished: (
    captures: CaptureUploadAcceptedDto[],
  ) => void;
}

export const FeedComposerInternalContext =
  createContext<FeedComposerInternalValue | null>(null);

export function useFeedComposerController(): FeedComposerInternalValue {
  const value = useContext(FeedComposerInternalContext);
  if (!value) {
    throw new Error(
      "useFeedComposerController must be used inside FeedComposerProvider",
    );
  }
  return value;
}

interface PickerState {
  open: boolean;
  replaceCaptureId?: string;
}

interface UploadState {
  open: boolean;
  files: File[];
}

export function FeedComposerProvider({
  layout,
  fixedGame,
  children,
}: FeedComposerProviderProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const redirectToAuth = useRedirectToAuth();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const refreshFeedWhenReady = useRefreshFeedWhenCapturesReady();
  const { useIsViewActive } = useHooks();
  const isViewActive = useIsViewActive?.() ?? true;

  const [mode, setModeState] = useState<FeedComposerMode>("closed");
  const [captureMounted, setCaptureMounted] = useState(false);
  const [captureDraftHasContent, setCaptureDraftHasContent] = useState(false);
  const [captureDraftCount, setCaptureDraftCount] = useState(0);
  const [focusRequest, setFocusRequest] = useState(0);
  const [publishCount, setPublishCount] = useState(0);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [pickerState, setPickerState] = useState<PickerState>({ open: false });
  const [uploadState, setUploadState] = useState<UploadState>({
    open: false,
    files: [],
  });
  const [uploadedCaptureIds, setUploadedCaptureIds] = useState<string[]>([]);
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [captureInitialFiles, setCaptureInitialFiles] = useState<File[]>([]);
  const openerRef = useRef<HTMLElement | null>(null);
  const mobilePostRef = useRef<HTMLDivElement | null>(null);
  const previousUserIdRef = useRef(userId);
  const previousLayoutRef = useRef(layout);
  const sheetWasOpenRef = useRef(false);

  const closePicker = () => {
    setPickerState({ open: false });
    setUploadedCaptureIds([]);
  };

  const closeNow = () => {
    draft.reset();
    setModeState("closed");
    setDiscardOpen(false);
    setCaptureMounted(false);
    setCaptureDraftHasContent(false);
    setCaptureDraftCount(0);
    setCaptureInitialFiles([]);
    setCreateSheetOpen(false);
    closePicker();
    setUploadState({ open: false, files: [] });
  };

  const draft = usePostDraft({
    fixedGame,
    onPublished: () => {
      setPublishCount((current) => current + 1);
      closeNow();
    },
  });

  const openPost = (prefill?: FeedComposerPrefill) => {
    if (!userId) {
      void redirectToAuth();
      return;
    }
    if (mode === "closed") {
      openerRef.current =
        typeof document !== "undefined"
          ? (document.activeElement as HTMLElement | null)
          : null;
    }
    if (prefill?.game && draft.game == null) {
      draft.setGame(prefill.game);
    }
    if (prefill?.capture) {
      draft.addCapture(prefill.capture, { game: prefill.game });
    }
    setModeState("post");
    setFocusRequest((current) => current + 1);
  };

  const openCaptureWithFiles = (files: File[]) => {
    if (!userId) {
      void redirectToAuth();
      return;
    }
    if (mode === "closed") {
      openerRef.current =
        typeof document !== "undefined"
          ? (document.activeElement as HTMLElement | null)
          : null;
    }
    setCaptureInitialFiles(files);
    setCaptureMounted(true);
    setModeState("capture");
  };

  const openCapture = () => {
    openCaptureWithFiles([]);
  };

  const openCreateSheet = () => {
    if (!userId) {
      void redirectToAuth();
      return;
    }
    setCreateSheetOpen(true);
  };

  const requestClose = () => {
    if (mode === "post" && draft.isPublishing) return;
    if (draft.hasContent || captureDraftHasContent) {
      setDiscardOpen(true);
      return;
    }
    closeNow();
  };

  const confirmDiscard = () => {
    if (draft.isPublishing) return;
    closeNow();
  };

  const setMode = (next: "post" | "capture") => {
    if (next === "capture") {
      setCaptureMounted(true);
    }
    setModeState(next);
    if (next === "post") {
      setFocusRequest((current) => current + 1);
    }
  };

  const openCapturePicker = (options?: { replaceCaptureId?: string }) => {
    setPickerState({ open: true, replaceCaptureId: options?.replaceCaptureId });
  };

  const handlePickerConfirm = (
    _captureIds: string[],
    captures: CaptureResponseDto[],
  ) => {
    const replaceId = pickerState.replaceCaptureId;
    if (replaceId) {
      draft.replaceCapture(replaceId, captures);
    } else {
      draft.setActiveCaptures(captures);
    }
    closePicker();
  };

  const handlePickerUploadFiles = (files: File[]) => {
    if (files.length === 0) return;
    setUploadState({ open: true, files });
  };

  const invalidateAfterPublish = () => {
    void queryClient.invalidateQueries({ queryKey: ["feed"] });
    void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
  };

  const showCapturesNotice = (count: number) => {
    notifications.show({
      color: "green",
      autoClose: 5000,
      message: (
        <FeedNoticeMessage
          text={
            count === 1
              ? t("feed.notice.captureOne")
              : t("feed.notice.captureMany", { count })
          }
          actionLabel={t("feed.notice.view")}
          onAction={() => {
            void router.push(
              userId ? `/profile/${userId}/captures` : "/explore",
            );
          }}
        />
      ),
    });
  };

  const handleCapturesPublished = (
    captures: CaptureUploadAcceptedDto[],
  ) => {
    const count = captures.length;
    if (count <= 0) return;
    invalidateAfterPublish();
    refreshFeedWhenReady(captures);
    trackEvent("feed_captures_published", {
      capture_count: count,
      surface: "feed_composer",
    });
    showCapturesNotice(count);
  };

  const handleCaptureDraftPublished = (
    captures: CaptureUploadAcceptedDto[],
  ) => {
    if (captures.length === 0) return;
    handleCapturesPublished(captures);
    setPublishCount((current) => current + 1);
    closeNow();
  };

  const handleCloseUpload = () => {
    setUploadState({ open: false, files: [] });
  };

  // Restore focus once the composer leaves post/capture mode. The mobile
  // overlays return focus to the FAB; on web the quick bar field wins.
  useEffect(() => {
    if (mode !== "closed" || !openerRef.current) return;
    const opener = openerRef.current;
    openerRef.current = null;
    if (typeof document === "undefined") return;
    // Game pages have no FAB; another kept-alive page might.
    if (layout === "mobile" && !fixedGame) {
      const fab = document.querySelector<HTMLElement>(
        '[data-slot="feed-create-button"]',
      );
      if (fab) {
        fab.focus({ preventScroll: true });
        return;
      }
    }
    const target = opener.isConnected
      ? opener
      : document.querySelector<HTMLElement>(
          '[data-slot="feed-quickbar-field"]',
        );
    target?.focus?.({ preventScroll: true });
  }, [mode, layout, fixedGame]);

  // Closing the sheet without choosing an option returns focus to the FAB.
  useEffect(() => {
    if (createSheetOpen) {
      sheetWasOpenRef.current = true;
      return;
    }
    if (!sheetWasOpenRef.current) return;
    sheetWasOpenRef.current = false;
    if (mode !== "closed" || !isViewActive || typeof document === "undefined") {
      return;
    }
    document
      .querySelector<HTMLElement>('[data-slot="feed-create-button"]')
      ?.focus({ preventScroll: true });
  }, [createSheetOpen, mode, isViewActive]);

  // Signing out or switching accounts clears every draft and closes all layers.
  useEffect(() => {
    if (previousUserIdRef.current === userId) return;
    previousUserIdRef.current = userId;
    openerRef.current = null;
    closeNow();
    // oxlint-disable-next-line react/exhaustive-deps -- reset only when the viewer changes
  }, [userId]);

  // Switching layouts unmounts the capture draft surface, so the provider
  // flags must stop describing a queue that no longer exists.
  useEffect(() => {
    if (previousLayoutRef.current === layout) return;
    previousLayoutRef.current = layout;
    setCaptureDraftHasContent(false);
    setCaptureDraftCount(0);
    setCaptureInitialFiles([]);
  }, [layout]);

  // Focus trap for the portaled mobile post screen. Nested dialogs and
  // popovers manage their own focus.
  const mobilePostVisible =
    layout === "mobile" && mode === "post" && isViewActive;
  const mobilePostCovered =
    pickerState.open ||
    uploadState.open ||
    discardOpen ||
    draft.privacyReview.opened;

  useEffect(() => {
    if (!mobilePostVisible || typeof document === "undefined") return;
    const node = mobilePostRef.current;
    if (!node) return;
    if (!node.contains(document.activeElement)) {
      node.focus({ preventScroll: true });
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || mobilePostCovered) return;
      const target = event.target;
      if (target instanceof Element) {
        const nested = target.closest(
          '[role="dialog"], [role="alertdialog"], ion-modal, ion-popover',
        );
        if (nested && nested !== node) return;
      }
      const focusable = Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        node.focus({ preventScroll: true });
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      const index = active ? focusable.indexOf(active) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          focusable[focusable.length - 1]?.focus({ preventScroll: true });
        }
      } else if (index === -1 || index === focusable.length - 1) {
        event.preventDefault();
        focusable[0]?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [mobilePostVisible, mobilePostCovered]);

  // Escape and the Android back button close the topmost layer only.
  const handleBackLayer = () => {
    // While publishing, neither Escape nor back may dismiss or discard.
    if (draft.isPublishing) return true;
    if (discardOpen) {
      setDiscardOpen(false);
      return true;
    }
    if (uploadState.open) {
      handleCloseUpload();
      return true;
    }
    if (pickerState.open) {
      closePicker();
      return true;
    }
    if (draft.privacyReview.opened) {
      draft.cancelPrivacyReview();
      return true;
    }
    if (layout === "mobile" && createSheetOpen) {
      setCreateSheetOpen(false);
      return true;
    }
    if (mode !== "closed") {
      requestClose();
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isViewActive || event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest(
          ".mantine-Popover-dropdown, [role='dialog'][data-position], ion-popover",
        )
      ) {
        return;
      }
      if (handleBackLayer()) {
        event.preventDefault();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleBackButton = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          register?: (
            priority: number,
            handler: (processNextHandler: () => void) => void,
          ) => void;
        }>
      ).detail;
      detail?.register?.(50, (processNextHandler) => {
        if (!isViewActive) {
          processNextHandler?.();
          return;
        }
        // An open popover (game picker, link) is the topmost layer. Those only
        // listen for Escape, so back is forwarded to them as that key.
        const popover =
          mode === "closed"
            ? null
            : document.querySelector(".mantine-Popover-dropdown");
        if (popover) {
          popover.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Escape",
              bubbles: true,
              cancelable: true,
            }),
          );
          return;
        }
        if (!handleBackLayer()) {
          processNextHandler?.();
        }
      });
    };
    document.addEventListener("ionBackButton", handleBackButton);
    return () => document.removeEventListener("ionBackButton", handleBackButton);
  });

  const contextValue: FeedComposerContextValue = {
    mode,
    openPost,
    openCapture,
    requestClose,
    publishCount,
  };

  const placeholder = fixedGame?.name
    ? t("game.page.discussion.editorPlaceholder", { game: fixedGame.name })
    : t("feed.composer.placeholder");

  const internalValue: FeedComposerInternalValue = {
    layout,
    fixedGame,
    placeholder,
    mode,
    postDraft: draft,
    captureDraftHasContent,
    captureDraftCount,
    setCaptureDraftHasContent,
    setCaptureDraftCount,
    captureMounted,
    focusRequest,
    setMode,
    openCapturePicker,
    handleCaptureDraftPublished,
  };

  const captureCountForDiscard =
    captureDraftCount > 0 ? captureDraftCount : captureDraftHasContent ? 1 : 0;
  const discardVariant: "post" | "captures" =
    mode === "post" && draft.hasContent
      ? "post"
      : mode === "capture" && captureDraftHasContent
        ? "captures"
        : captureDraftHasContent
          ? "captures"
          : "post";

  return (
    <FeedComposerContext.Provider value={contextValue}>
      <FeedComposerInternalContext.Provider value={internalValue}>
        {children}

        {layout === "mobile" &&
        !fixedGame &&
        userId &&
        mode === "closed" &&
        !createSheetOpen ? (
          <FeedCreateButton onClick={openCreateSheet} />
        ) : null}

        {layout === "mobile" ? (
          <FeedCreateSheet
            opened={createSheetOpen && isViewActive}
            onClose={() => setCreateSheetOpen(false)}
            onPost={() => openPost()}
            onCapture={() => openCapture()}
            onTakePhoto={(files) => openCaptureWithFiles(files)}
          />
        ) : null}

        {layout === "mobile" &&
        mode === "post" &&
        isViewActive &&
        typeof document !== "undefined"
          ? createPortal(
              <div
                ref={mobilePostRef}
                role={"dialog"}
                aria-modal={"true"}
                aria-label={t("feed.composer.newPost")}
                tabIndex={-1}
                // Below Mantine modals (200): on the web phone layout they share
                // the body with this screen and must open above it.
                className={
                  "bg-body fixed inset-0 z-[199] flex flex-col overflow-hidden outline-none"
                }
                data-slot={"mobile-post-composer"}
              >
                <PostComposer
                  layout="mobile"
                  controller={draft}
                  gameFixed={!!fixedGame}
                  placeholder={placeholder}
                  onRequestClose={requestClose}
                  onOpenCapturePicker={openCapturePicker}
                  active={mode === "post"}
                  focusRequest={focusRequest}
                />
              </div>,
              // Ionic keeps its modals inside ion-app, a stacking context of its
              // own: a screen on the body would cover every one of them.
              document.querySelector("ion-app") ?? document.body,
            )
          : null}

        {layout === "mobile" && mode === "capture" && captureMounted ? (
          <CaptureMobileUploadModal
            opened
            initialFiles={captureInitialFiles}
            onClose={requestClose}
            defaultGame={draft.game}
            onDraftContentChange={setCaptureDraftHasContent}
            onDraftCountChange={setCaptureDraftCount}
            onPublished={handleCaptureDraftPublished}
            onNavigateManageCaptures={() => {
              void router.push(
                userId ? `/profile/${userId}/captures` : "/explore",
              );
            }}
            onNavigateSupporter={() => {
              void router.push("/preferences/supporter");
            }}
          />
        ) : null}

        <PostCapturePicker
          opened={pickerState.open}
          layout={layout}
          gameId={draft.game?.id ?? null}
          gameName={draft.game?.name ?? ""}
          initialCaptureIds={draft.activeCaptures.map((capture) => capture.id)}
          knownCaptures={draft.activeCaptures}
          uploadedCaptureIds={uploadedCaptureIds}
          uploadDisabled={draft.isPublishing}
          suspended={uploadState.open}
          onCancel={closePicker}
          onClose={closePicker}
          onConfirm={handlePickerConfirm}
          onUploadFiles={handlePickerUploadFiles}
        />

        <CaptureUploadModal
          variant={layout === "mobile" ? "mobile" : "desktop"}
          opened={uploadState.open}
          defaultGame={draft.game}
          initialFiles={uploadState.files}
          onClose={handleCloseUpload}
          forPost
          onPublished={(captures) => {
            setUploadedCaptureIds((current) => [
              ...current,
              ...captures.map((capture) => capture.id),
            ]);
            void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
          }}
          onNavigateManageCaptures={() => {
            void router.push(
              userId ? `/profile/${userId}/captures` : "/explore",
            );
          }}
          onNavigateSupporter={() => {
            void router.push("/preferences/supporter");
          }}
        />

        <DiscardDraftModal
          opened={discardOpen && (draft.hasContent || captureDraftHasContent)}
          variant={discardVariant}
          captureCount={
            discardVariant === "post"
              ? draft.activeCaptures.length
              : captureCountForDiscard
          }
          hasUploads={draft.activeCaptures.some(
            (capture) => capture.isAwaitingPost,
          )}
          onClose={() => setDiscardOpen(false)}
          onConfirm={confirmDiscard}
        />
      </FeedComposerInternalContext.Provider>
    </FeedComposerContext.Provider>
  );
}
