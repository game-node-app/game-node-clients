import {
  lazy,
  Suspense,
  useState,
  type ComponentType,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import {
  CollectionsEntriesService,
  CreateUpdateCollectionEntryDto,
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

function patchFeedItemsViewerEntry<T extends { data: ReviewFeedItemDto[] }>(
  current: InfiniteData<T> | undefined,
  gameId: number,
  status: ShelfStatus,
  platformIds: number[],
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
      return {
        ...item,
        focus: {
          ...item.focus,
          viewerEntry: {
            status: status as ReviewFeedViewerEntryDto["status"],
            visibility: previous?.visibility ?? "public",
            plannedAt:
              previous?.plannedAt ?? (status === "planned" ? now : null),
            finishedAt: status === "finished" ? now : null,
            collectionIds: previous?.collectionIds ?? [],
            platformIds,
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
  gameId: number,
  status: ShelfStatus,
  platformIds: number[],
) {
  const now = new Date().toISOString();
  const patch = <T extends { data: ReviewFeedItemDto[] }>(
    current: InfiniteData<T> | undefined,
  ) => patchFeedItemsViewerEntry(current, gameId, status, platformIds, now);
  queryClient.setQueriesData<InfiniteData<ReviewFeedPaginatedResponseDto>>(
    { queryKey: ["reviews", "feed", "list"] },
    patch,
  );
  queryClient.setQueriesData<InfiniteData<ProfileReviewsFeedResponseDto>>(
    { queryKey: ["reviews", "profile-feed"] },
    patch,
  );
}

const ReviewEditorView = GameInfoReviewEditorView as unknown as ComponentType<{
  gameId: number;
  onReviewSaved?: () => void;
}>;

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

  const [editorOpened, setEditorOpened] = useState(false);

  const shelfMutation = useMutation({
    mutationFn: async (status: ShelfStatus) => {
      let platformIds = [...(entry?.platformIds ?? [])];
      if (platformIds.length === 0) {
        platformIds = (preferredPlatformIds ?? []).filter((platformId) =>
          Number.isFinite(platformId),
        );
      }
      if (platformIds.length === 0) {
        const fallbackPlatform = focus.game.platformIds?.[0];
        if (fallbackPlatform != null) platformIds = [fallbackPlatform];
      }
      if (platformIds.length === 0) {
        throw new Error(t("reviews.feed.focus.noPlatform"));
      }

      const now = new Date().toISOString();
      await CollectionsEntriesService.collectionsEntriesControllerCreateOrUpdateV1(
        {
          gameId: item.gameId,
          collectionIds: entry?.collectionIds ?? [],
          platformIds,
          status: status as CreateUpdateCollectionEntryDto.status,
          visibility: entry?.visibility as
            | CreateUpdateCollectionEntryDto.visibility
            | undefined,
          startedAt: status === "playing" ? now : undefined,
          finishedAt: status === "finished" ? now : undefined,
        },
      );
      return { status, platformIds };
    },
    onSuccess: ({ status, platformIds }) => {
      void invalidateLibraryContentQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["collection-entries"] });
      patchReviewFeedViewerEntry(queryClient, item.gameId, status, platformIds);
      notifications.show({
        message: t("library.notifications.statusUpdated"),
      });
    },
    onError: createErrorNotification,
  });

  const gameHref = `/game/${item.gameId}?tab=reviews&reviewId=${item.id}`;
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
        onClick: () => setEditorOpened(true),
      };
    }
    if (!signedIn) return null;
    if (!entry) {
      return {
        label: t("reviews.feed.focus.wantToPlay"),
        disabled: shelfMutation.isPending,
        onClick: () => shelfMutation.mutate("planned"),
      };
    }
    if (entry.status === "planned") {
      return {
        label: t("reviews.feed.focus.startPlaying"),
        disabled: shelfMutation.isPending,
        onClick: () => shelfMutation.mutate("playing"),
      };
    }
    if (entry.status === "finished") {
      return {
        label: focus.viewerHasReview
          ? t("reviews.feed.focus.editReview")
          : t("reviews.feed.focus.writeReview"),
        disabled: shelfMutation.isPending,
        onClick: () => setEditorOpened(true),
      };
    }
    return {
      label: t("reviews.feed.focus.markFinished"),
      disabled: shelfMutation.isPending,
      onClick: () => shelfMutation.mutate("finished"),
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
              onClick={primaryAction.onClick}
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
                const otherHref = `/game/${review.game.id}?tab=reviews&reviewId=${review.id}`;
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
        opened={editorOpened}
        onClose={() => setEditorOpened(false)}
        title={t("reviews.feed.focus.reviewModalTitle")}
        size={"xl"}
      >
        {editorOpened && (
          <Suspense fallback={<CenteredLoading />}>
            <ReviewEditorView
              gameId={item.gameId}
              onReviewSaved={() => {
                setEditorOpened(false);
                onReviewSaved?.();
              }}
            />
          </Suspense>
        )}
      </Modal>
    </div>
  );
}
