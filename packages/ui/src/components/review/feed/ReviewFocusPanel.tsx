import {
  lazy,
  Suspense,
  useCallback,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import {
  ApiError,
  CollectionsEntriesService,
  CreateUpdateCollectionEntryDto,
  type CollectionEntry,
  type ProfileReviewsFeedResponseDto,
  type ReviewFeedItemDto,
  type ReviewFeedPaginatedResponseDto,
  type ReviewFeedViewerEntryDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { createErrorNotification, Link, Modal, cn } from "#@/util";
import { notifications } from "@mantine/notifications";
import styles from "./ReviewFeed.module.css";
import { getFeedCoverSrc } from "./feedImage";
import {
  formatFeedMonth,
  formatFeedScore,
  formatFeedShortDate,
  getFeedLocale,
} from "./feedModel";

const GameInfoReviewEditorView = lazy(() =>
  import("../../game/info/review/editor/GameInfoReviewEditorView").then(
    (module) => ({ default: module.GameInfoReviewEditorView }),
  ),
);

export interface ReviewFocusPanelProps {
  item: ReviewFeedItemDto;
  layout: "web" | "mobile";
  /** Enabled preferred platform ids of the signed-in viewer. */
  preferredPlatformIds?: number[];
  /** Intercepts link activation (e.g. a bottom sheet closing before navigation). */
  onLinkClick?: (
    href: string,
    event: ReactMouseEvent<HTMLAnchorElement>,
  ) => void;
  /** Whether the "More from {username}" block is shown on the game page. */
  showOtherReviews?: boolean;
  /** On the viewer's own profile the primary action edits their review. */
  isOwnProfile?: boolean;
  /** Called after the review editor saves a review. */
  onReviewSaved?: () => void;
}

type ShelfStatus = "planned" | "playing" | "finished";

interface ShelfEntryPatch {
  status: ShelfStatus;
  platformIds: number[];
  visibility?: string;
  collectionIds?: string[];
}

interface ShelfMutationVariables {
  gameId: number;
  status: ShelfStatus;
  viewerId?: string;
  preferredPlatformIds: number[];
  fallbackPlatformIds: number[];
  snapshotEntry?: {
    collectionIds: string[];
    platformIds: number[];
    visibility?: string;
  };
}

interface ShelfMutationResult extends ShelfEntryPatch {
  gameId: number;
  viewerId?: string;
}

function patchFeedItemsViewerEntry<T extends { data: ReviewFeedItemDto[] }>(
  current: InfiniteData<T> | undefined,
  gameId: number,
  patch: ShelfEntryPatch,
  now: string,
): InfiniteData<T> | undefined {
  if (!current) return current;
  let changed = false;
  const pages = current.pages.map((page) => {
    let pageChanged = false;
    const data = page.data.map((item) => {
      if (item.gameId !== gameId) return item;
      pageChanged = true;
      const previous = item.focus.viewerEntry;
      const status = patch.status;
      return {
        ...item,
        focus: {
          ...item.focus,
          viewerEntry: {
            status: status as ReviewFeedViewerEntryDto["status"],
            visibility: patch.visibility ?? previous?.visibility ?? "public",
            plannedAt:
              previous?.plannedAt ?? (status === "planned" ? now : null),
            finishedAt: status === "finished" ? now : null,
            collectionIds: patch.collectionIds ?? previous?.collectionIds ?? [],
            platformIds: patch.platformIds,
          },
        },
      };
    });
    if (!pageChanged) return page;
    changed = true;
    return { ...page, data };
  });
  return changed ? { ...current, pages } : current;
}

function patchReviewFeedViewerEntry(
  queryClient: ReturnType<typeof useQueryClient>,
  viewerId: string | undefined,
  gameId: number,
  patch: ShelfEntryPatch,
) {
  const now = new Date().toISOString();
  const viewerPartition = viewerId ?? null;
  const belongsToViewer = (query: { queryKey: readonly unknown[] }) =>
    query.queryKey[query.queryKey.length - 1] === viewerPartition;
  const update = <T extends { data: ReviewFeedItemDto[] }>(
    current: InfiniteData<T> | undefined,
  ) => patchFeedItemsViewerEntry(current, gameId, patch, now);
  queryClient.setQueriesData<InfiniteData<ReviewFeedPaginatedResponseDto>>(
    {
      queryKey: ["reviews", "feed", "list"],
      predicate: belongsToViewer,
    },
    update,
  );
  queryClient.setQueriesData<InfiniteData<ProfileReviewsFeedResponseDto>>(
    {
      queryKey: ["reviews", "profile-feed"],
      predicate: belongsToViewer,
    },
    update,
  );
}

export function ReviewFocusPanel({
  item,
  layout,
  preferredPlatformIds,
  onLinkClick,
  showOtherReviews = true,
  isOwnProfile = false,
  onReviewSaved,
}: ReviewFocusPanelProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const userId = useUserId();
  const queryClient = useQueryClient();
  const signedIn = !!userId;
  const focus = item.focus;
  const entry = focus.viewerEntry;

  const [editorSession, setEditorSession] = useState<{
    id: number;
    editMode: boolean;
  } | null>(null);
  const editorSessionRef = useRef(0);

  const openEditor = useCallback((editMode: boolean) => {
    editorSessionRef.current += 1;
    setEditorSession({ id: editorSessionRef.current, editMode });
  }, []);

  const closeEditor = useCallback((id?: number | null) => {
    if (id != null && id !== editorSessionRef.current) return;
    editorSessionRef.current += 1;
    setEditorSession(null);
  }, []);

  const handleEditorSaved = useCallback(
    (id: number) => {
      if (id !== editorSessionRef.current) return;
      closeEditor(id);
      onReviewSaved?.();
    },
    [closeEditor, onReviewSaved],
  );

  const shelfMutation = useMutation<
    ShelfMutationResult,
    Error,
    ShelfMutationVariables
  >({
    mutationFn: async ({
      gameId,
      status,
      viewerId,
      preferredPlatformIds: preferredIds,
      fallbackPlatformIds,
      snapshotEntry,
    }) => {
      let currentEntry: CollectionEntry | null = null;
      let entryUnavailable = false;
      try {
        currentEntry =
          await CollectionsEntriesService.collectionsEntriesControllerFindOwnEntryByGameIdV1(
            gameId,
          );
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          currentEntry = null;
        } else {
          entryUnavailable = true;
        }
      }

      let platformIds = entryUnavailable
        ? [...(snapshotEntry?.platformIds ?? [])]
        : (currentEntry?.ownedPlatforms?.map((platform) => platform.id) ?? []);
      if (platformIds.length === 0) {
        platformIds = preferredIds.filter((platformId) =>
          Number.isFinite(platformId),
        );
      }
      if (platformIds.length === 0) {
        const fallbackPlatform = fallbackPlatformIds[0];
        if (fallbackPlatform != null) platformIds = [fallbackPlatform];
      }
      if (platformIds.length === 0) {
        throw new Error(t("reviews.feed.focus.noPlatform"));
      }

      const collectionIds = entryUnavailable
        ? [...(snapshotEntry?.collectionIds ?? [])]
        : (currentEntry?.collections?.map((collection) => collection.id) ?? []);
      const visibility = (
        entryUnavailable ? snapshotEntry?.visibility : currentEntry?.visibility
      ) as CreateUpdateCollectionEntryDto.visibility | undefined;
      const now = new Date().toISOString();
      await CollectionsEntriesService.collectionsEntriesControllerCreateOrUpdateV1(
        {
          gameId,
          collectionIds,
          platformIds,
          status: status as CreateUpdateCollectionEntryDto.status,
          visibility,
          startedAt: status === "playing" ? now : undefined,
          finishedAt: status === "finished" ? now : undefined,
        },
      );
      return {
        gameId,
        status,
        platformIds,
        viewerId,
        visibility,
        collectionIds,
      };
    },
    onSuccess: ({
      gameId,
      status,
      platformIds,
      viewerId,
      visibility,
      collectionIds,
    }) => {
      void invalidateLibraryContentQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["collection-entries"] });
      patchReviewFeedViewerEntry(queryClient, viewerId, gameId, {
        status,
        platformIds,
        visibility,
        collectionIds,
      });
      notifications.show({
        message: t("library.notifications.statusUpdated"),
      });
    },
    onError: createErrorNotification,
  });

  const updateShelf = (status: ShelfStatus) => {
    shelfMutation.mutate({
      gameId: item.gameId,
      status,
      viewerId: userId,
      preferredPlatformIds: preferredPlatformIds ?? [],
      fallbackPlatformIds: focus.game.platformIds ?? [],
      snapshotEntry: entry
        ? {
            collectionIds: entry.collectionIds,
            platformIds: entry.platformIds,
            visibility: entry.visibility,
          }
        : undefined,
    });
  };

  const gameHref = `/game/${item.gameId}?tab=reviews`;
  const profileHref = `/profile/${item.profileUserId}`;
  const linkClick = (href: string) =>
    onLinkClick
      ? (event: ReactMouseEvent<HTMLAnchorElement>) => onLinkClick(href, event)
      : undefined;
  const username = item.profile?.username ?? item.profile?.slug ?? "";
  const panelArt =
    focus.game.artUrl ??
    getFeedCoverSrc(item.game.cover, ImageSize.COVER_BIG_2X);

  const detailsParts = [
    focus.game.year != null ? String(focus.game.year) : undefined,
    focus.game.developer,
    focus.game.genre,
  ].filter((part): part is string => part != null && part.length > 0);
  const detailsLabel = detailsParts.join(" · ");

  const scoreCount = focus.scoreCount;
  const formattedScore = formatFeedScore(
    focus.scoreMedian ?? undefined,
    locale,
  );
  const showScore = !!formattedScore && scoreCount > 0;

  const ttbMain = focus.timeToBeatSeconds ?? 0;
  const showTtb = ttbMain > 0;
  const ttbHours = Math.max(1, Math.round(ttbMain / 3600));

  const shelfValue = (() => {
    if (!entry) return t("reviews.feed.focus.notInShelf");
    if (entry.status === "planned") {
      const month = formatFeedMonth(entry.plannedAt, locale);
      return month
        ? t("reviews.feed.focus.inQueueSince", { month })
        : t("reviews.feed.status.planned");
    }
    if (entry.status === "finished") {
      const month = formatFeedMonth(entry.finishedAt, locale);
      return month
        ? t("reviews.feed.focus.finishedIn", { month })
        : t("reviews.feed.status.finished");
    }
    return t(`reviews.feed.status.${entry.status}`);
  })();

  const primaryAction = (() => {
    if (isOwnProfile) {
      return {
        label: t("reviews.profile.editReview"),
        disabled: false,
        kind: "edit" as const,
        editMode: true,
      };
    }
    if (!signedIn) return null;
    if (!entry) {
      return {
        label: t("reviews.feed.focus.wantToPlay"),
        disabled: shelfMutation.isPending,
        kind: "shelf" as const,
        status: "planned" as const,
      };
    }
    if (entry.status === "planned") {
      return {
        label: t("reviews.feed.focus.startPlaying"),
        disabled: shelfMutation.isPending,
        kind: "shelf" as const,
        status: "playing" as const,
      };
    }
    if (entry.status === "finished") {
      return {
        label: focus.viewerHasReview
          ? t("reviews.feed.focus.editReview")
          : t("reviews.feed.focus.writeReview"),
        disabled: shelfMutation.isPending,
        kind: "edit" as const,
        editMode: focus.viewerHasReview,
      };
    }
    return {
      label: t("reviews.feed.focus.markFinished"),
      disabled: shelfMutation.isPending,
      kind: "shelf" as const,
      status: "finished" as const,
    };
  })();

  return (
    <div
      className={cn(layout === "web" && styles.focusRail)}
      data-slot={"review-feed-focus-panel"}
    >
      <div className={styles.focusArt}>
        {panelArt && (
          <img
            src={panelArt}
            alt={item.game.name}
            loading={"lazy"}
            decoding={"async"}
            onError={(event) => {
              event.currentTarget.src = getFeedCoverSrc(
                item.game.cover,
                ImageSize.COVER_BIG_2X,
              );
            }}
          />
        )}
      </div>

      <div className={styles.focusInfo}>
        <h2 className={styles.focusTitle}>{item.game.name}</h2>
        {detailsLabel && <p className={styles.focusDetails}>{detailsLabel}</p>}

        <div className={styles.focusFacts}>
          {showScore && (
            <div className={styles.focusFactRow}>
              <span className={styles.focusFactLabel}>
                {t("reviews.feed.focus.gameScore")}
              </span>
              <span className={styles.focusFactValue}>
                {t("reviews.feed.focus.scoreCount", {
                  score: formattedScore,
                  count: scoreCount,
                })}
              </span>
            </div>
          )}
          {showTtb && (
            <div className={styles.focusFactRow}>
              <span className={styles.focusFactLabel}>
                {t("reviews.feed.focus.timeToBeat")}
              </span>
              <span className={styles.focusFactValue}>
                {t("reviews.feed.focus.aboutHours", { hours: ttbHours })}
              </span>
            </div>
          )}
          {signedIn && (
            <div className={styles.focusFactRow}>
              <span className={styles.focusFactLabel}>
                {t("reviews.feed.focus.inYourShelf")}
              </span>
              <span className={styles.focusFactValue}>{shelfValue}</span>
            </div>
          )}
        </div>

        <div
          className={cn(
            styles.focusButtons,
            !primaryAction && styles.focusButtonsSingle,
          )}
        >
          {primaryAction && (
            <button
              type={"button"}
              className={styles.focusButton}
              disabled={primaryAction.disabled || shelfMutation.isPending}
              onClick={() => {
                if (primaryAction.kind === "edit") {
                  openEditor(primaryAction.editMode);
                } else {
                  updateShelf(primaryAction.status);
                }
              }}
              data-slot={"review-feed-focus-primary"}
            >
              {primaryAction.label}
            </button>
          )}
          <Link
            href={gameHref}
            className={styles.focusButton}
            onClick={linkClick(gameHref)}
          >
            {t("reviews.feed.focus.viewGame")}
          </Link>
        </div>
      </div>

      {showOtherReviews && focus.otherReviews.length > 0 && (
        <>
          <div className={styles.focusDivider} aria-hidden />
          <div>
            <div className={styles.focusAuthorHeader}>
              <h3 className={styles.focusAuthorTitle}>
                {t("reviews.feed.focus.moreFrom", { username })}
              </h3>
              <Link
                href={profileHref}
                className={styles.focusProfileLink}
                onClick={linkClick(profileHref)}
              >
                {t("reviews.feed.focus.viewProfile")}
              </Link>
            </div>
            <div className={styles.otherReviewList}>
              {focus.otherReviews.map((review) => {
                const otherHref = `/game/${review.game.id}?tab=reviews`;
                const date = formatFeedShortDate(
                  new Date(review.createdAt),
                  locale,
                );
                const kind = review.hasContent
                  ? t("reviews.feed.focus.withText")
                  : t("reviews.feed.focus.scoreOnly");
                return (
                  <Link
                    key={review.id}
                    href={otherHref}
                    className={styles.otherReviewCard}
                    onClick={linkClick(otherHref)}
                  >
                    <img
                      src={getFeedCoverSrc(
                        review.game.cover,
                        ImageSize.COVER_SMALL_2X,
                      )}
                      alt={review.game.name}
                      loading={"lazy"}
                      decoding={"async"}
                      className={styles.otherReviewCover}
                      onError={(event) => {
                        event.currentTarget.src = "/img/game_placeholder.jpeg";
                      }}
                    />
                    <div className={styles.otherReviewBody}>
                      <p className={styles.otherReviewTitle}>
                        {review.game.name}
                      </p>
                      <GameStarRating
                        value={review.rating}
                        size={14}
                        className={cn(styles.otherReviewStars, "gap-[1.75px]")}
                      />
                      <p className={styles.otherReviewMeta}>
                        {date} · {kind}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}

      <Modal
        opened={editorSession != null}
        onClose={() => closeEditor(editorSession?.id)}
        title={t("reviews.feed.focus.reviewModalTitle")}
        size={"xl"}
      >
        {editorSession != null && (
          <Suspense fallback={<CenteredLoading />}>
            <GameInfoReviewEditorView
              gameId={item.gameId}
              editMode={editorSession.editMode}
              onReviewSaved={() => handleEditorSaved(editorSession.id)}
            />
          </Suspense>
        )}
      </Modal>
    </div>
  );
}
