import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useMediaQuery } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { IconArrowLeft } from "@tabler/icons-react";
import type {
  ProfileReviewsSummaryDto,
  ReviewFeedItemDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { sheetModalStyles } from "#@/components/general/sheetModalStyles";
import { useUrlState } from "#@/components/general/hooks/useUrlState";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { ContextualReviewItem } from "#@/components/review/feed/ContextualReviewItem";
import {
  formatFeedRating,
  formatFeedRatingRange,
  REVIEW_FEED_RATINGS,
} from "#@/components/review/feed/feedModel";
import {
  RatingRuler,
  RatingRulerSkeleton,
} from "#@/components/review/feed/RatingRuler";
import { ReviewCommentsSheet } from "#@/components/review/feed/ReviewCommentsSheet";
import { ReviewFeedCursorFooter } from "#@/components/review/feed/ReviewFeedCursorFooter";
import { ReviewFeedState } from "#@/components/review/feed/ReviewFeedState";
import { ReviewFocusPanel } from "#@/components/review/feed/ReviewFocusPanel";
import {
  getReviewListToolbarTabId,
  ReviewListToolbar,
} from "#@/components/review/feed/ReviewListToolbar";
import {
  useProfileReviewsFeed,
  type ProfileReviewsFeedSort,
} from "#@/components/review/feed/useProfileReviewsFeed";
import { cn, Link, Modal, PROJECT_CONTEXT, useRouter } from "#@/util";
import feedStyles from "#@/components/review/feed/ReviewFeed.module.css";
import styles from "./ProfileReviews.module.css";

const MOBILE_QUERY = "(max-width: 767px)";
const HIDE_RAIL_QUERY = "(max-width: 1279px)";

const GameInfoReviewEditorView = lazy(() =>
  import("../../game/info/review/editor/GameInfoReviewEditorView").then(
    (module) => ({ default: module.GameInfoReviewEditorView }),
  ),
);

interface ProfileReviewUrlState {
  reviewSort: ProfileReviewsFeedSort;
  reviewRating?: number;
  reviewWithContent?: boolean;
}

export interface ProfileReviewListViewProps {
  userId: string;
  layout?: "web" | "mobile";
  showTitle?: boolean;
  /** The isolated route uses a page `h1`; the profile tab nests it as `h2`. */
  headingLevel?: 1 | 2;
  /** Shows "Back to profile" (isolated `/profile/:userId/reviews` route). */
  showBackLink?: boolean;
  /** Username from the route's SSR data while the profile query resolves. */
  username?: string;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function parseSort(value: unknown): ProfileReviewsFeedSort {
  return value === "rating" ? "rating" : "recent";
}

function parseRating(value: unknown): number | undefined {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return undefined;
  return REVIEW_FEED_RATINGS.includes(numeric as never) ? numeric : undefined;
}

function ProfileReviewListView({
  userId,
  layout,
  showTitle = true,
  headingLevel = 1,
  showBackLink = false,
  username: fallbackUsername,
}: ProfileReviewListViewProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const router = useRouter();
  const ownUserId = useUserId();
  const profileQuery = useUserProfile(userId);
  const username = profileQuery.data?.username ?? fallbackUsername ?? "";
  const isOwnProfile = !!ownUserId && ownUserId === userId;
  const listPanelId = useId();
  const TitleTag = headingLevel === 2 ? "h2" : "h1";

  const isMobileViewport = useMediaQuery(MOBILE_QUERY, false);
  const hideRail = useMediaQuery(HIDE_RAIL_QUERY, false);
  const mobileApp =
    layout === "mobile" ||
    (layout !== "web" && PROJECT_CONTEXT?.client === "mobile");
  const itemLayout: "web" | "mobile" =
    mobileApp || isMobileViewport ? "mobile" : "web";
  const showRail = !mobileApp && !hideRail && !isMobileViewport;

  const [urlState, setUrlState] = useUrlState<ProfileReviewUrlState>({
    reviewSort: "recent",
    reviewRating: undefined,
    reviewWithContent: undefined,
  });
  const sort = parseSort(urlState.reviewSort);
  const activeRating = parseRating(urlState.reviewRating);
  const withContent = urlState.reviewWithContent === true;
  const hasActiveFilters = activeRating != null || withContent;

  const setSort = useCallback(
    (nextSort: ProfileReviewsFeedSort) => {
      setUrlState({ reviewSort: nextSort });
    },
    [setUrlState],
  );
  const toggleRating = useCallback(
    (rating: number) => {
      setUrlState({
        reviewRating: activeRating === rating ? undefined : rating,
      });
    },
    [activeRating, setUrlState],
  );
  const clearFilters = useCallback(() => {
    setUrlState({ reviewRating: undefined, reviewWithContent: undefined });
  }, [setUrlState]);
  const setWithContent = useCallback(
    (checked: boolean) => {
      setUrlState({ reviewWithContent: checked ? true : undefined });
    },
    [setUrlState],
  );

  const feed = useProfileReviewsFeed({
    userId,
    sort,
    rating: activeRating,
    withContent,
  });

  // A filter change starts a fresh query whose summary is null while loading;
  // keep the last loaded summary so the header and ruler stay stable.
  const [lastSummary, setLastSummary] = useState<{
    userId: string;
    summary: ProfileReviewsSummaryDto;
  } | null>(null);
  useEffect(() => {
    if (!feed.summary) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- keep the last loaded summary while a filtered query loads
    setLastSummary((previous) =>
      previous &&
      previous.userId === userId &&
      previous.summary === feed.summary
        ? previous
        : { userId, summary: feed.summary! },
    );
  }, [feed.summary, userId]);
  const summary =
    feed.summary ??
    (lastSummary?.userId === userId ? lastSummary.summary : null);

  const items = feed.items;
  const summaryLoading = feed.isLoading && !summary;
  const profileEmpty = !!summary && summary.total === 0;
  const activeBucketCount =
    activeRating != null
      ? (summary?.buckets.find((bucket) => bucket.rating === activeRating)
          ?.count ?? 0)
      : undefined;

  const ratingRange =
    activeRating != null
      ? formatFeedRatingRange(activeRating, language)
      : undefined;
  const filteredCount = withContent ? items.length : (activeBucketCount ?? 0);
  const summaryText = summaryLoading
    ? "\u00a0"
    : summary && summary.total > 0
      ? hasActiveFilters
        ? withContent
          ? t("reviews.profile.summaryFilteredShown", {
              count: filteredCount,
              total: summary.total,
            })
          : t("reviews.profile.summaryFilteredRating", {
              count: filteredCount,
              total: summary.total,
              range: ratingRange,
            })
        : summary.median != null
          ? t(
              itemLayout === "mobile"
                ? "reviews.profile.summaryMobile"
                : "reviews.profile.summaryWeb",
              {
                count: summary.total,
                median: formatFeedRating(summary.median, language),
              },
            )
          : t("reviews.profile.summaryNoMedian", { count: summary.total })
      : null;

  const [focusedReviewId, setFocusedReviewId] = useState<string | undefined>(
    undefined,
  );
  const [pendingScrollReviewId, setPendingScrollReviewId] = useState<
    string | null
  >(null);
  const [mobileFocusItem, setMobileFocusItem] =
    useState<ReviewFeedItemDto | null>(null);
  const [commentsReview, setCommentsReview] =
    useState<ReviewFeedItemDto | null>(null);
  const [editingGameId, setEditingGameId] = useState<number | null>(null);
  const [pendingMobileHref, setPendingMobileHref] = useState<string | null>(
    null,
  );
  const feedColumnRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const itemIdsKey = items.map((item) => item.id).join("|");

  // Keep focus on an item that still exists after a sort/filter change.
  useEffect(() => {
    if (items.length === 0) return;
    if (focusedReviewId && items.some((item) => item.id === focusedReviewId)) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- focus must follow the new review list
    setFocusedReviewId(items[0].id);
  }, [focusedReviewId, itemIdsKey, items]);

  const focusedItem =
    items.find((item) => item.id === focusedReviewId) ?? items[0];

  // Follow the review nearest the top third of the viewport.
  useEffect(() => {
    const root = feedColumnRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const elements = Array.from(
      root.querySelectorAll<HTMLElement>("[data-review-id]"),
    );
    if (elements.length === 0) return;

    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.reviewId;
          if (!id) continue;
          if (entry.isIntersecting) {
            visible.set(id, entry.boundingClientRect.top);
          } else {
            visible.delete(id);
          }
        }
        if (visible.size === 0) return;
        const targetLine = window.innerHeight * 0.33;
        let bestId: string | undefined;
        let bestDistance = Number.POSITIVE_INFINITY;
        for (const [id, top] of visible) {
          const distance = Math.abs(top - targetLine);
          if (distance < bestDistance) {
            bestDistance = distance;
            bestId = id;
          }
        }
        if (bestId) setFocusedReviewId(bestId);
      },
      { rootMargin: "-30% 0px -69% 0px", threshold: 0 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [itemIdsKey, sort, activeRating, withContent, itemLayout]);

  const {
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
  } = feed;

  useEffect(() => {
    if (!hasNextPage) return;
    const target = loadMoreRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchNextPage();
        }
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, itemIdsKey]);

  const scrollToReviewElement = useCallback((reviewId: string) => {
    const root = feedColumnRef.current;
    const match = root?.querySelector<HTMLElement>(
      `[data-review-id="${reviewId}"]`,
    );
    if (!match) return false;
    match.scrollIntoView?.({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
    return true;
  }, []);

  // A ruler cover whose review is not in the current list filters by rating
  // and scrolls to it once the matching item renders.
  useEffect(() => {
    if (!pendingScrollReviewId) return;
    const found = scrollToReviewElement(pendingScrollReviewId);
    if (found) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- scroll target rendered after a filter change
      setFocusedReviewId(pendingScrollReviewId);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- scroll target rendered after a filter change
      setPendingScrollReviewId(null);
      return;
    }
    if (isFetching) return;
    // The target may be on a later page of its rating; stop when pages run out.
    if (hasNextPage && !isFetchNextPageError) {
      void fetchNextPage();
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the target is not in this list
    setPendingScrollReviewId(null);
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetching,
    itemIdsKey,
    pendingScrollReviewId,
    scrollToReviewElement,
  ]);

  const handleRulerCoverClick = useCallback(
    (reviewId: string, rating: number) => {
      if (scrollToReviewElement(reviewId)) {
        setFocusedReviewId(reviewId);
        return;
      }
      setPendingScrollReviewId(reviewId);
      // The ruler covers every review, so the text filter could hide the target.
      setUrlState({ reviewRating: rating, reviewWithContent: undefined });
    },
    [scrollToReviewElement, setUrlState],
  );

  // Close the mobile sheet first and navigate after it dismisses; navigating
  // while the sheet is still open leaves it mounted when going back.
  const handleMobileLinkClick = useCallback(
    (href: string, event: ReactMouseEvent<HTMLAnchorElement>) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }
      event.preventDefault();
      setPendingMobileHref(href);
      setMobileFocusItem(null);
    },
    [],
  );

  const handleMobileSheetClose = useCallback(() => {
    setMobileFocusItem(null);
    if (!pendingMobileHref) return;
    const href = pendingMobileHref;
    setPendingMobileHref(null);
    void router.push(href);
  }, [pendingMobileHref, router]);

  const handleRetry = useCallback(() => {
    void feed.refetch();
  }, [feed]);

  const renderSkeleton = () => (
    <div data-slot={"profile-reviews-skeleton"}>
      {[0, 1, 2].map((index) => (
        <ReviewFeedCursorFooter
          key={index}
          layout={itemLayout}
          anchor={"cover"}
          context={"profile"}
          isLoading
        />
      ))}
    </div>
  );

  const renderList = () => {
    if (feed.isLoading) {
      return renderSkeleton();
    }
    if (feed.isError && items.length === 0) {
      return (
        <ReviewFeedState
          title={t("reviews.feed.empty.errorTitle")}
          body={t("reviews.feed.empty.errorBody")}
          action={{
            label: t("reviews.feed.empty.errorAction"),
            variant: "neutral",
            onClick: handleRetry,
          }}
        />
      );
    }
    if (items.length === 0) {
      if (hasActiveFilters) {
        const filterTitle =
          activeRating != null && withContent
            ? t("reviews.profile.filterEmptyBothTitle", {
                rating: formatFeedRating(activeRating, language),
                range: ratingRange,
              })
            : activeRating != null
              ? t("reviews.profile.filterEmptyRatingTitle", {
                  rating: formatFeedRating(activeRating, language),
                  range: ratingRange,
                })
              : t("reviews.profile.filterEmptyTextTitle");
        return (
          <ReviewFeedState
            title={filterTitle}
            body={t("reviews.profile.filterEmptyBody")}
            action={{
              label: t("reviews.feed.empty.filterAction"),
              variant: "neutral",
              onClick: clearFilters,
            }}
          />
        );
      }
      return null;
    }

    return (
      <>
        {items.map((item) => (
          <div key={item.id} className={styles.feedBlock}>
            <ContextualReviewItem
              item={item}
              context={"profile"}
              layout={itemLayout}
              onFocused={(focused) => setFocusedReviewId(focused.id)}
              onOpenGameSheet={!showRail ? setMobileFocusItem : undefined}
              onOpenCommentsSheet={
                itemLayout === "mobile" ? setCommentsReview : undefined
              }
              onEditStart={
                isOwnProfile ? () => setEditingGameId(item.gameId) : undefined
              }
            />
          </div>
        ))}
        <div
          ref={loadMoreRef}
          aria-hidden
          data-slot={"profile-reviews-load-more"}
          className={styles.loadMoreSentinel}
        />
        <ReviewFeedCursorFooter
          layout={itemLayout}
          anchor={"cover"}
          context={"profile"}
          isLoading={isFetchingNextPage}
          isError={isFetchNextPageError}
          onRetry={() => void fetchNextPage()}
          endOfList={!hasNextPage && !isFetchingNextPage && items.length > 0}
          count={
            withContent
              ? items.length
              : (activeBucketCount ?? summary?.total ?? items.length)
          }
        />
      </>
    );
  };

  const rulerLayoutAttribute = itemLayout === "mobile" ? "mobile" : undefined;

  return (
    <div
      className={styles.page}
      data-layout={itemLayout}
      data-mobile-app={mobileApp ? "true" : undefined}
      data-slot={"profile-reviews"}
    >
      <header className={styles.header}>
        {showTitle && (
          <div className={styles.headerTop}>
            <div className={styles.identityRow}>
              <UserAvatar
                userId={userId}
                profile={profileQuery.data}
                name={username}
                size={44}
                radius={"xl"}
              />
              <TitleTag
                className={styles.title}
                data-slot="profile-reviews-title"
              >
                {username
                  ? t("reviews.profile.mobileTitle", { username })
                  : t("reviews.profile.title")}
              </TitleTag>
            </div>
            {showBackLink && (
              <Link href={`/profile/${userId}`} className={styles.backLink}>
                <IconArrowLeft size={16} aria-hidden />
                {t("profile.overview.back")}
              </Link>
            )}
          </div>
        )}
        {summaryText && <p className={styles.summary}>{summaryText}</p>}
      </header>

      {feed.isError && !summary && !feed.isLoading ? (
        <ReviewFeedState
          title={t("reviews.feed.empty.errorTitle")}
          body={t("reviews.feed.empty.errorBody")}
          action={{
            label: t("reviews.feed.empty.errorAction"),
            variant: "neutral",
            onClick: handleRetry,
          }}
        />
      ) : summaryLoading ? (
        <>
          <div
            className={cn(feedStyles.page, styles.rulerWrap)}
            data-layout={rulerLayoutAttribute}
          >
            <RatingRulerSkeleton layout={itemLayout} />
          </div>
          {renderSkeleton()}
        </>
      ) : profileEmpty ? (
        <ReviewFeedState
          title={
            isOwnProfile
              ? t("reviews.profile.emptyOwnTitle")
              : t("reviews.profile.emptyTitle", { username })
          }
          body={t("reviews.profile.emptyBody")}
        />
      ) : (
        <>
          <div
            className={cn(feedStyles.page, styles.rulerWrap)}
            data-layout={rulerLayoutAttribute}
          >
            <RatingRuler
              layout={itemLayout}
              summary={summary}
              activeRating={activeRating}
              onToggleRating={toggleRating}
              onCoverClick={handleRulerCoverClick}
            />
          </div>
          <ReviewListToolbar<ProfileReviewsFeedSort>
            layout={itemLayout}
            sticky={mobileApp}
            tabs={[
              { value: "recent", label: t("reviews.profile.tabs.recent") },
              { value: "rating", label: t("reviews.profile.tabs.rating") },
            ]}
            activeTab={sort}
            onTabChange={setSort}
            tabsLabel={t("reviews.profile.tabs.label")}
            panelId={listPanelId}
            right={
              <button
                type={"button"}
                role={"switch"}
                aria-checked={withContent}
                className={styles.switchButton}
                data-checked={withContent}
                onClick={() => setWithContent(!withContent)}
              >
                <span className={styles.switchTrack} aria-hidden>
                  <span className={styles.switchKnob} />
                </span>
                <span>{t("reviews.feed.filters.withContentWeb")}</span>
              </button>
            }
          />
          {hasActiveFilters && (
            <div className={styles.filterSummaryRow}>
              <p className={styles.filterSummaryText}>
                {activeRating != null && withContent
                  ? t("reviews.game.ratingsFilter.activeSummaryStarAndText", {
                      rating: formatFeedRating(activeRating, language),
                      range: ratingRange,
                    })
                  : activeRating != null
                    ? t("reviews.profile.filterSummary", {
                        count: activeBucketCount ?? 0,
                        rating: formatFeedRating(activeRating, language),
                        range: ratingRange,
                      })
                    : t("reviews.game.ratingsFilter.activeSummaryWithText")}
              </p>
              <button
                type={"button"}
                className={styles.clearFilterButton}
                onClick={clearFilters}
              >
                {t("reviews.feed.ruler.clear")}
              </button>
            </div>
          )}
          <div className={styles.body}>
            <div
              id={listPanelId}
              role="tabpanel"
              aria-labelledby={getReviewListToolbarTabId(listPanelId, sort)}
              tabIndex={0}
              className={styles.feedColumn}
              ref={feedColumnRef}
            >
              {renderList()}
            </div>
            {showRail && focusedItem && (
              <aside className={styles.focusRail}>
                <ReviewFocusPanel
                  item={focusedItem}
                  layout={"web"}
                  preferredPlatformIds={feed.viewer?.preferredPlatformIds}
                  showOtherReviews={false}
                  isOwnProfile={isOwnProfile}
                />
              </aside>
            )}
          </div>
        </>
      )}

      {!showRail && (
        <Modal
          opened={mobileFocusItem != null}
          onClose={handleMobileSheetClose}
          withCloseButton={false}
          padding={0}
          breakpoints={[0.9, 1]}
          initialBreakpoint={0.9}
          expandToScroll
          styles={sheetModalStyles}
        >
          {mobileFocusItem && (
            <div className={styles.mobileSheet}>
              <ReviewFocusPanel
                item={mobileFocusItem}
                layout={"mobile"}
                preferredPlatformIds={feed.viewer?.preferredPlatformIds}
                showOtherReviews={false}
                isOwnProfile={isOwnProfile}
                onLinkClick={handleMobileLinkClick}
              />
            </div>
          )}
        </Modal>
      )}

      {itemLayout === "mobile" && (
        <ReviewCommentsSheet
          opened={commentsReview != null}
          onClose={() => setCommentsReview(null)}
          reviewId={commentsReview?.id ?? ""}
          review={commentsReview}
          context={"profile"}
        />
      )}

      <Modal
        opened={editingGameId != null}
        onClose={() => setEditingGameId(null)}
        title={t("reviews.feed.focus.reviewModalTitle")}
        size={"xl"}
      >
        {editingGameId != null && (
          <Suspense fallback={<CenteredLoading />}>
            <GameInfoReviewEditorView
              gameId={editingGameId}
              onSaved={() => setEditingGameId(null)}
            />
          </Suspense>
        )}
      </Modal>
    </div>
  );
}

export { ProfileReviewListView };
