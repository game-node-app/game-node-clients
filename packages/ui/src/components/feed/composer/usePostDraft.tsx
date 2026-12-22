import { useEffect, useMemo, useRef, useState } from "react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import {
  CapturesService,
  PostsService,
  CaptureResponseDto,
  type Post,
} from "@repo/wrapper/server";
import { useQueryClient } from "@tanstack/react-query";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { capturesKeys } from "#@/components/captures/hooks/captureQueryKeys";
import type { CaptureProcessingStatusSnapshot } from "#@/components/captures/hooks/useCaptureProcessingStatus";
import { trackEvent, useRouter } from "#@/util";
import { FeedNoticeMessage } from "./FeedNoticeMessage";

export const MAX_POST_CAPTURES = 10;

export interface PostDraftGame {
  id: number;
  name: string;
  coverUrl?: string | null;
}

export interface PostDraftCaptureEntry {
  id: string;
  capture: CaptureResponseDto;
  /** The server said this capture no longer exists; the slot can be replaced or removed. */
  deleted: boolean;
}

export interface PostPrivacyReviewState {
  opened: boolean;
  captures: CaptureResponseDto[];
}

export interface UsePostDraftOptions {
  /** The game of every post written here; the author cannot change it. */
  fixedGame?: PostDraftGame;
  onPublished?: (post: Post) => void;
}

export interface PostDraftPublishPayload {
  content: string;
  gameId: number;
  captureIds?: string[];
  makeCapturesPublic?: boolean;
}

export interface PostDraftController {
  content: string;
  setContent: (html: string) => void;
  game: PostDraftGame | null;
  setGame: (game: PostDraftGame | null) => void;
  captures: PostDraftCaptureEntry[];
  activeCaptures: CaptureResponseDto[];
  hasText: boolean;
  hasContent: boolean;
  isValid: boolean;
  privateCaptures: CaptureResponseDto[];
  privateCount: number;
  isPublishing: boolean;
  privacyReview: PostPrivacyReviewState;
  addCapture: (
    capture: CaptureResponseDto,
    options?: { game?: PostDraftGame | null },
  ) => boolean;
  addCaptures: (
    captures: CaptureResponseDto[],
    options?: { game?: PostDraftGame | null },
  ) => void;
  removeCapture: (captureId: string) => void;
  moveCapture: (captureId: string, delta: -1 | 1) => void;
  replaceCapture: (captureId: string, captures: CaptureResponseDto[]) => void;
  setActiveCaptures: (captures: CaptureResponseDto[]) => void;
  requestPublish: () => void;
  requestPrivacyReview: () => void;
  confirmPrivacyPublish: (includeIds: string[]) => void;
  cancelPrivacyReview: () => void;
  reset: () => void;
}

/**
 * Whether an HTML body has anything the server would keep: visible text.
 * Mirrors the create-post validation so the publish button stays
 * disabled for empty paragraphs and whitespace entities.
 */
export function hasPostText(html: string | null | undefined): boolean {
  if (!html) return false;

  return (
    html
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&[a-z#0-9]+;/gi, " ")
      .replace(/\s+/g, " ")
      .trim().length > 0
  );
}

function normalizeId(id: string): string {
  return id.toLowerCase();
}

function getErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const value = (error as { status?: unknown }).status;
  return typeof value === "number" ? value : undefined;
}

function getErrorText(error: unknown): string {
  if (!error || typeof error !== "object") return "";
  const { body, message } = error as { body?: unknown; message?: unknown };
  const parts: string[] = [];
  if (typeof message === "string") parts.push(message);
  if (typeof body === "string") parts.push(body);
  else if (body && typeof body === "object") {
    const bodyMessage = (body as { message?: unknown }).message;
    if (typeof bodyMessage === "string") parts.push(bodyMessage);
    else if (Array.isArray(bodyMessage)) {
      for (const item of bodyMessage) {
        if (typeof item === "string") parts.push(item);
      }
    }
  }
  return parts.join(" ");
}

function isCapturesNotPublicError(error: unknown): boolean {
  return /not[_ ]public|captures?_?public/i.test(getErrorText(error));
}

function isGoneError(error: unknown): boolean {
  const status = getErrorStatus(error);
  return status === 404 || status === 400;
}

function gameFromCapture(
  capture: CaptureResponseDto,
): PostDraftGame | null {
  const id = capture.game?.id ?? capture.gameId ?? undefined;
  const name = capture.game?.name;
  if (id == null || !name) return null;
  return { id, name, coverUrl: capture.game?.coverUrl ?? null };
}

/** Captures uploaded for this post are already meant for it, so they need no consent. */
const needsConsent = (capture: CaptureResponseDto) =>
  capture.visibility !== CaptureResponseDto.visibility.PUBLIC &&
  !capture.isAwaitingPost;

export function usePostDraft(
  options: UsePostDraftOptions = {},
): PostDraftController {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useUserId();

  const [content, setContentState] = useState("");
  const [pickedGame, setGameState] = useState<PostDraftGame | null>(null);
  const game = options.fixedGame ?? pickedGame;
  const [entries, setEntriesState] = useState<PostDraftCaptureEntry[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [privacyReview, setPrivacyReview] = useState<PostPrivacyReviewState>({
    opened: false,
    captures: [],
  });

  const contentRef = useRef("");
  const gameRef = useRef<PostDraftGame | null>(null);
  const entriesRef = useRef<PostDraftCaptureEntry[]>([]);
  const publishingRef = useRef(false);
  const onPublishedRef = useRef(options.onPublished);
  useEffect(() => {
    onPublishedRef.current = options.onPublished;
  }, [options.onPublished]);

  const commitEntries = (
    next:
      | PostDraftCaptureEntry[]
      | ((current: PostDraftCaptureEntry[]) => PostDraftCaptureEntry[]),
  ) => {
    const resolved =
      typeof next === "function" ? next(entriesRef.current) : next;
    entriesRef.current = resolved;
    setEntriesState(resolved);
  };

  const setContent = (html: string) => {
    const value = html ?? "";
    contentRef.current = value;
    setContentState(value);
  };

  const setGame = (next: PostDraftGame | null) => {
    gameRef.current = next;
    setGameState(next);
  };

  const isCaptureProcessing = (capture: CaptureResponseDto) => {
    if (
      (capture as CaptureResponseDto & { processingStatus?: string })
        .processingStatus === "processing"
    ) {
      return true;
    }
    if (!userId) return false;
    const cached = queryClient.getQueryData<CaptureProcessingStatusSnapshot>(
      capturesKeys.processing(userId),
    );
    const status = cached?.status as
      | { processing?: Array<{ id: string }>; processingCount?: number }
      | undefined;
    const processing = status?.processing ?? [];
    return processing.some(
      (item) => normalizeId(item.id) === normalizeId(capture.id),
    );
  };

  /** The captures already say which game this is; a chosen game always wins. */
  const suggestGame = (next: PostDraftGame | null | undefined) => {
    if (gameRef.current == null && next != null) setGame(next);
  };

  const addCapture = (
    capture: CaptureResponseDto,
    addOptions?: { game?: PostDraftGame | null },
  ): boolean => {
    if (!capture || isCaptureProcessing(capture)) return false;
    const id = normalizeId(capture.id);
    if (entriesRef.current.some((entry) => normalizeId(entry.id) === id)) {
      return false;
    }
    if (entriesRef.current.length >= MAX_POST_CAPTURES) return false;

    suggestGame(addOptions?.game ?? gameFromCapture(capture));

    commitEntries([
      ...entriesRef.current,
      { id: capture.id, capture, deleted: false },
    ]);
    return true;
  };

  const addCaptures = (
    captures: CaptureResponseDto[],
    addOptions?: { game?: PostDraftGame | null },
  ) => {
    for (const capture of captures) {
      addCapture(capture, addOptions);
    }
  };

  const removeCapture = (captureId: string) => {
    const id = normalizeId(captureId);
    commitEntries(
      entriesRef.current.filter((entry) => normalizeId(entry.id) !== id),
    );
  };

  const moveCapture = (captureId: string, delta: -1 | 1) => {
    const id = normalizeId(captureId);
    const current = [...entriesRef.current];
    const index = current.findIndex((entry) => normalizeId(entry.id) === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= current.length) return;
    const [entry] = current.splice(index, 1);
    if (!entry) return;
    current.splice(target, 0, entry);
    commitEntries(current);
  };

  const appendUniqueEntries = (
    base: PostDraftCaptureEntry[],
    captures: CaptureResponseDto[],
    insertAt?: number,
  ): PostDraftCaptureEntry[] => {
    const next = [...base];
    let cursor = insertAt ?? next.length;
    for (const capture of captures) {
      if (isCaptureProcessing(capture)) continue;
      const id = normalizeId(capture.id);
      if (next.some((entry) => normalizeId(entry.id) === id)) continue;
      if (next.length >= MAX_POST_CAPTURES) break;
      next.splice(cursor, 0, { id: capture.id, capture, deleted: false });
      cursor += 1;
    }
    return next;
  };

  const replaceCapture = (
    captureId: string,
    captures: CaptureResponseDto[],
  ) => {
    const id = normalizeId(captureId);
    const current = entriesRef.current;
    const index = current.findIndex((entry) => normalizeId(entry.id) === id);
    if (index < 0) {
      commitEntries(appendUniqueEntries(current, captures));
      return;
    }
    const withoutTarget = current.filter(
      (entry) => normalizeId(entry.id) !== id,
    );
    const insertAt = Math.min(index, withoutTarget.length);
    commitEntries(appendUniqueEntries(withoutTarget, captures, insertAt));
  };

  const setActiveCaptures = (captures: CaptureResponseDto[]) => {
    const deletedEntries = entriesRef.current.filter(
      (entry) => entry.deleted,
    );
    const activeEntries: PostDraftCaptureEntry[] = [];
    for (const capture of captures) {
      if (isCaptureProcessing(capture)) continue;
      const id = normalizeId(capture.id);
      if (activeEntries.some((entry) => normalizeId(entry.id) === id)) continue;
      if (activeEntries.length >= MAX_POST_CAPTURES) break;
      activeEntries.push({ id: capture.id, capture, deleted: false });
    }
    if (activeEntries[0]) suggestGame(gameFromCapture(activeEntries[0].capture));
    commitEntries([...activeEntries, ...deletedEntries]);
  };

  const reset = () => {
    contentRef.current = "";
    setContentState("");
    gameRef.current = null;
    setGameState(null);
    commitEntries([]);
    setPrivacyReview({ opened: false, captures: [] });
  };

  const refreshEntriesFromServer = async (): Promise<PostDraftCaptureEntry[]> => {
    const current = entriesRef.current;
    const next = await Promise.all(
      current.map(async (entry) => {
        if (entry.deleted) return entry;
        try {
          const latest =
            (await CapturesService.capturesControllerFindOneByIdV1(
              entry.id,
            )) as CaptureResponseDto;
          if (!latest) return { ...entry, deleted: true };
          return { ...entry, capture: latest, deleted: false };
        } catch (error) {
          if (isGoneError(error)) return { ...entry, deleted: true };
          return entry;
        }
      }),
    );
    commitEntries(next);
    return next;
  };

  const showFailureNotice = (payload: PostDraftPublishPayload) => {
    notifications.show({
      color: "red",
      autoClose: 8000,
      message: (
        <FeedNoticeMessage
          text={t("feed.notice.error")}
          actionLabel={t("feed.notice.retry")}
          onAction={() => {
            void sendPublish(payload);
          }}
        />
      ),
    });
  };

  const buildPayload = (
    payloadContent: string,
    gameId: number,
    captureIds: string[],
    makeCapturesPublic: boolean,
  ): PostDraftPublishPayload => ({
    content: payloadContent,
    gameId,
    ...(captureIds.length > 0 ? { captureIds } : {}),
    ...(makeCapturesPublic ? { makeCapturesPublic: true } : {}),
  });

  const sendPublish = async (
    payload: PostDraftPublishPayload,
  ): Promise<{ ok: boolean; openedPrivacy: boolean }> => {
    if (publishingRef.current) {
      return { ok: false, openedPrivacy: false };
    }
    publishingRef.current = true;
    setIsPublishing(true);
    let openedPrivacy = false;
    try {
      const post = await PostsService.postsControllerCreateV1(payload);
      trackEvent("feed_post_published", {
        post_id: post.id,
        game_id: payload.gameId,
        capture_count: payload.captureIds?.length ?? 0,
        has_text: hasPostText(payload.content),
        made_captures_public: payload.makeCapturesPublic === true,
      });
      reset();
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
      notifications.show({
        color: "green",
        autoClose: 5000,
        message: (
          <FeedNoticeMessage
            text={t("feed.notice.postPublished")}
            actionLabel={t("feed.notice.view")}
            onAction={() => {
              void router.push(`/explore?postId=${post.id}`);
            }}
          />
        ),
      });
      onPublishedRef.current?.(post);
      return { ok: true, openedPrivacy: false };
    } catch (error) {
      let resolvedDeleted = false;
      if (getErrorStatus(error) === 400) {
        if (isCapturesNotPublicError(error)) {
          const refreshed = await refreshEntriesFromServer();
          const priv = refreshed.filter(
            (entry) =>
              !entry.deleted &&
              needsConsent(entry.capture),
          );
          if (priv.length > 0) {
            setPrivacyReview({
              opened: true,
              captures: priv.map((entry) => entry.capture),
            });
            openedPrivacy = true;
          }
        } else {
          const beforeDeleted = entriesRef.current.filter(
            (entry) => entry.deleted,
          ).length;
          const refreshed = await refreshEntriesFromServer();
          const afterDeleted = refreshed.filter(
            (entry) => entry.deleted,
          ).length;
          resolvedDeleted = afterDeleted > beforeDeleted;
        }
      }
      if (!openedPrivacy) {
        if (resolvedDeleted) {
          notifications.show({
            color: "red",
            message: t("feed.notice.error"),
            autoClose: 5000,
          });
        } else {
          showFailureNotice(payload);
        }
      }
      return { ok: false, openedPrivacy };
    } finally {
      publishingRef.current = false;
      setIsPublishing(false);
    }
  };

  const syncEntriesFromCache = (): PostDraftCaptureEntry[] => {
    let changed = false;
    const next = entriesRef.current.map((entry) => {
      if (entry.deleted) return entry;
      const cached = queryClient.getQueryData<CaptureResponseDto>(
        capturesKeys.detail(entry.id, userId),
      );
      if (!cached || cached === entry.capture) return entry;
      changed = true;
      return { ...entry, capture: cached };
    });
    if (changed) commitEntries(next);
    return next;
  };

  const requestPublish = () => {
    if (publishingRef.current) return;
    const currentEntries = syncEntriesFromCache();
    const currentGame = options.fixedGame ?? gameRef.current;
    const currentContent = contentRef.current;
    const active = currentEntries.filter((entry) => !entry.deleted);
    if (
      !currentGame ||
      (!hasPostText(currentContent) && active.length === 0)
    ) {
      return;
    }
    const nonPublic = active.filter(
      (entry) =>
        needsConsent(entry.capture),
    );
    if (nonPublic.length > 0) {
      setPrivacyReview({
        opened: true,
        captures: nonPublic.map((entry) => entry.capture),
      });
      return;
    }
    const payload = buildPayload(
      currentContent,
      currentGame.id,
      active.map((entry) => entry.id),
      false,
    );
    void sendPublish(payload);
  };

  const requestPrivacyReview = () => {
    const nonPublic = entriesRef.current.filter(
      (entry) =>
        !entry.deleted &&
        needsConsent(entry.capture),
    );
    if (nonPublic.length === 0) return;
    setPrivacyReview({
      opened: true,
      captures: nonPublic.map((entry) => entry.capture),
    });
  };

  const confirmPrivacyPublish = (includeIds: string[]) => {
    if (publishingRef.current) return;
    const includeSet = new Set(includeIds.map(normalizeId));
    const reviewedIds = new Set(
      privacyReview.captures.map((capture) => normalizeId(capture.id)),
    );
    const currentGame = options.fixedGame ?? gameRef.current;
    const currentContent = contentRef.current;
    // The draft keeps every capture while the request is in flight: a failure
    // must not silently lose the ones switched off in this dialog.
    const active = entriesRef.current.filter((entry) => {
      if (entry.deleted) return false;
      const id = normalizeId(entry.id);
      if (reviewedIds.has(id) && !includeSet.has(id)) return false;
      return true;
    });
    if (
      !currentGame ||
      (!hasPostText(currentContent) && active.length === 0)
    ) {
      setPrivacyReview({ opened: false, captures: [] });
      return;
    }
    const hasIncludedNonPublic = active.some(
      (entry) =>
        needsConsent(entry.capture),
    );
    const payload = buildPayload(
      currentContent,
      currentGame.id,
      active.map((entry) => entry.id),
      hasIncludedNonPublic,
    );
    void sendPublish(payload).then((result) => {
      if (!result.ok && !result.openedPrivacy) {
        setPrivacyReview({ opened: false, captures: [] });
      }
    });
  };

  const cancelPrivacyReview = () => {
    setPrivacyReview({ opened: false, captures: [] });
  };

  const activeCaptures = useMemo(
    () =>
      entries
        .filter((entry) => !entry.deleted)
        .map((entry) => entry.capture),
    [entries],
  );
  const privateCaptures = useMemo(
    () =>
      activeCaptures.filter(
        (capture) =>
          needsConsent(capture),
      ),
    [activeCaptures],
  );
  const hasText = hasPostText(content);
  const hasContent = hasText || activeCaptures.length > 0 || entries.some((entry) => entry.deleted);
  const isValid = game != null && (hasText || activeCaptures.length > 0);

  return {
    content,
    setContent,
    game,
    setGame,
    captures: entries,
    activeCaptures,
    hasText,
    hasContent,
    isValid,
    privateCaptures,
    privateCount: privateCaptures.length,
    isPublishing,
    privacyReview,
    addCapture,
    addCaptures,
    removeCapture,
    moveCapture,
    replaceCapture,
    setActiveCaptures,
    requestPublish,
    requestPrivacyReview,
    confirmPrivacyPublish,
    cancelPrivacyReview,
    reset,
  };
}
