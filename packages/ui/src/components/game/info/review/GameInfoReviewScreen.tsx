import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useMediaQuery } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { IconFilter } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useUrlState } from "#@/components/general/hooks/useUrlState";
import { ContextualReviewItem } from "#@/components/review/feed/ContextualReviewItem";
import { ReviewCommentsSheet } from "#@/components/review/feed/ReviewCommentsSheet";
import { ReviewFeedCursorFooter } from "#@/components/review/feed/ReviewFeedCursorFooter";
import { ReviewFeedState } from "#@/components/review/feed/ReviewFeedState";
import { ReviewListToolbar } from "#@/components/review/feed/ReviewListToolbar";
import {
  formatFeedRating,
  formatFeedScore,
  getFeedLocale,
} from "#@/components/review/feed/feedModel";
import {
  useGameReviewsFeed,
  type GameReviewsFeedSort,
} from "#@/components/review/feed/useGameReviewsFeed";
import { ReviewListItemModal } from "#@/components/review/modal/ReviewListItemModal";
import { cn, useRouter } from "#@/util";
import styles from "./GameReviews.module.css";
import { GameAuthorRail } from "./GameAuthorRail";
import { GameAuthorSheet } from "./GameAuthorSheet";
import { GameOwnReviewBlock } from "./GameOwnReviewBlock";
import { GameRatingFilter } from "./GameRatingFilter";
import { GameReviewsFilterSheet } from "./GameReviewsFilterSheet";

export interface GameInfoReviewScreenProps {
  gameId: number;
  /** `?reviewId=` deep link, forwarded to the community list. */
  targetReviewId?: string;
  /** `mobile` forces the compact layout regardless of the viewport. */
  layout?: "web" | "mobile";
  gameName?: string;
}

interface GameReviewsUrlState {
  reviewSort: GameReviewsFeedSort;
  reviewRating?: number;
  reviewWithContent?: boolean;
}

const DEFAULT_REVIEW_URL_STATE: GameReviewsUrlState = {
  reviewSort: "trending",
  reviewRating: undefined,
  reviewWithContent: undefined,
};

const COMPACT_QUERY = "(max-width: 1279px)";

function parseSort(value: unknown): GameReviewsFeedSort {
  return value === "recent" || value === "rating" || value === "trending"
    ? value
    : "trending";
}

function parseRating(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isInteger(value)) return undefined;
  return value >= 1 && value <= 5 ? value : undefined;
}

export function GameInfoReviewScreen({
  gameId,
  targetReviewId,
  layout = "web",
  gameName,
}: GameInfoReviewScreenProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const router = useRouter();
  const userId = useUserId();
  const narrow = useMediaQuery(COMPACT_QUERY, false);
  const isCompact = layout === "mobile" || narrow;
  const feedLayout: "web" | "mobile" = isCompact ? "mobile" : "web";

  const [urlState, setUrlState] = useUrlState<GameReviewsUrlState>(
    DEFAULT_REVIEW_URL_STATE,
  );
  const sort = parseSort(urlState.reviewSort);
  const rating = parseRating(urlState.reviewRating);
  const withContent = urlState.reviewWithContent === true;
  const activeFilterCount = (rating != null ? 1 : 0) + (withContent ? 1 : 0);

  const feed = useGameReviewsFeed({
    gameId,
    sort,
    rating,
    withContent,
  });
  const {
    items,
    score,
    ownReview,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    refetch,
  } = feed;

  const distribution = score?.distribution ?? null;
  const median = score?.median ?? null;
  const totalReviews = score?.distribution.total ?? items.length;

  const [focusedReviewId, setFocusedReviewId] = useState<string | undefined>(
    undefined,
  );
  const [authorSheetItem, setAuthorSheetItem] =
    useState<ReviewFeedItemDto | null>(null);
  const [commentsItem, setCommentsItem] = useState<ReviewFeedItemDto | null>(
    null,
  );
  const [filterSheetOpened, setFilterSheetOpened] = useState(false);
  const [pendingMobileHref, setPendingMobileHref] = useState<string | null>(
    null,
  );
  const feedColumnRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const itemsKey = items.map((item) => item.id).join("|");

  useEffect(() => {
    if (items.length === 0) return;
    if (focusedReviewId && items.some((item) => item.id === focusedReviewId)) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- focus follows the current feed list
    setFocusedReviewId(items[0].id);
  }, [focusedReviewId, items, itemsKey]);

  const focusedItem =
    items.find((item) => item.id === focusedReviewId) ?? items[0] ?? null;

  const handleFocused = useCallback((item: ReviewFeedItemDto) => {
    setFocusedReviewId(item.id);
  }, []);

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
        const targetLine =
          typeof window === "undefined" ? 0 : window.innerHeight * 0.33;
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
  }, [itemsKey, sort, rating, withContent, feedLayout]);

  // Infinite-scroll sentinel (trending has no next page).
  useEffect(() => {
    if (sort === "trending" || !hasNextPage) return;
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
  }, [fetchNextPage, hasNextPage, sort, itemsKey]);

  const setSort = (next: GameReviewsFeedSort) => {
    setUrlState({ reviewSort: next });
  };

  const toggleRating = (next: number) => {
    setUrlState({ reviewRating: rating === next ? undefined : next });
  };

  const clearFilters = () => {
    setUrlState({ reviewRating: undefined, reviewWithContent: undefined });
  };

  const setWithContent = (checked: boolean) => {
    setUrlState({ reviewWithContent: checked ? true : undefined });
  };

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
      setAuthorSheetItem(null);
    },
    [],
  );

  const handleAuthorSheetClose = useCallback(() => {
    setAuthorSheetItem(null);
    if (!pendingMobileHref) return;
    const href = pendingMobileHref;
    setPendingMobileHref(null);
    void router.push(href);
  }, [pendingMobileHref, router]);

  if (!gameId) return null;

  const filterSummaryText = (() => {
    if (rating != null && withContent) {
      return t("reviews.game.ratingsFilter.activeSummaryStarAndText", {
        rating: formatFeedRating(rating, language),
      });
    }
    if (withContent) {
      return t("reviews.game.ratingsFilter.activeSummaryWithText");
    }
    if (rating != null) {
      const count =
        distribution?.[String(rating) as "1" | "2" | "3" | "4" | "5"] ?? 0;
      if (rating === 1) {
        return t("reviews.game.ratingsFilter.activeSummaryStarOne", {
          count,
        });
      }
      return t("reviews.game.ratingsFilter.activeSummaryStar", {
        count,
        rating: formatFeedRating(rating, language),
      });
    }
    return "";
  })();

  const renderList = () => {
    if (isLoading) {
      return (
        <div data-slot="game-reviews-skeleton">
          {[0, 1, 2].map((index) => (
            <ReviewFeedCursorFooter
              key={index}
              layout={feedLayout}
              anchor="person"
              isLoading
            />
          ))}
        </div>
      );
    }

    if (isError) {
      return (
        <ReviewFeedState
          title={t("reviews.feed.empty.errorTitle")}
          body={t("reviews.feed.empty.errorBody")}
          action={{
            label: t("reviews.feed.empty.errorAction"),
            variant: "neutral",
            onClick: () => void refetch(),
          }}
        />
      );
    }

    if (items.length === 0) {
      if (activeFilterCount > 0) {
        const ratingText =
          rating != null ? formatFeedRating(rating, language) : "";
        const title =
          rating != null && withContent
            ? t("reviews.game.states.filterEmptyBothTitle", {
                rating: ratingText,
              })
            : rating != null
              ? t("reviews.game.states.filterEmptyRatingTitle", {
                  rating: ratingText,
                })
              : t("reviews.game.states.filterEmptyTextTitle");
        return (
          <ReviewFeedState
            title={title}
            body={t("reviews.game.states.filterEmptyBody")}
            action={{
              label: t("reviews.game.states.clearFilter"),
              variant: "neutral",
              onClick: clearFilters,
            }}
          />
        );
      }
      return (
        <ReviewFeedState
          title={t("reviews.game.states.emptyTitle")}
          body={t("reviews.game.states.emptyBody")}
        />
      );
    }

    return (
      <>
        {items.map((item) => (
          <div key={item.id} className={styles.feedBlock}>
            <ContextualReviewItem
              item={item}
              context="game"
              layout={feedLayout}
              onFocused={handleFocused}
              onOpenAuthorSheet={isCompact ? setAuthorSheetItem : undefined}
              onOpenCommentsSheet={isCompact ? setCommentsItem : undefined}
            />
          </div>
        ))}
        {sort !== "trending" && (
          <div
            ref={loadMoreRef}
            aria-hidden
            className={styles.loadMoreSentinel}
          />
        )}
        <ReviewFeedCursorFooter
          layout={feedLayout}
          anchor="person"
          context="game"
          isLoading={isFetchingNextPage}
          isError={isFetchNextPageError}
          onRetry={() => void fetchNextPage()}
          endOfList={!hasNextPage && !isFetchingNextPage && items.length > 0}
          count={
            activeFilterCount > 0
              ? withContent
                ? items.length
                : (distribution?.[
                    String(rating) as "1" | "2" | "3" | "4" | "5"
                  ] ?? items.length)
              : totalReviews || items.length
          }
        />
      </>
    );
  };

  const resolvedGameName = gameName ?? items[0]?.game.name ?? "";
  const hasAuthorOtherReviews =
    (focusedItem?.focus?.otherReviews?.length ?? 0) > 0;

  const tabs: Array<{ value: GameReviewsFeedSort; label: string }> = [
    { value: "trending", label: t("reviews.game.tabs.trending") },
    { value: "recent", label: t("reviews.game.tabs.recent") },
    { value: "rating", label: t("reviews.game.tabs.rating") },
  ];

  return (
    <div
      className={styles.screen}
      data-layout={feedLayout}
      data-slot="game-reviews"
    >
      <ReviewListItemModal reviewId={targetReviewId} />

      <header className={styles.header}>
        <h2 className={styles.title} data-slot="game-reviews-title">
          {t("reviews.game.title")}
        </h2>
        {isCompact ? (
          <p className={styles.summaryMobile} data-slot="game-reviews-summary">
            {totalReviews > 0 && median != null
              ? t("reviews.game.summaryMobile", {
                  count: totalReviews,
                  median: formatFeedScore(median, locale) ?? "",
                })
              : t("reviews.game.summaryMobileNoMedian", {
                  count: totalReviews,
                })}
          </p>
        ) : (
          totalReviews > 0 && (
            <p
              className={styles.summaryDesktop}
              data-slot="game-reviews-summary"
            >
              {t("reviews.game.summary", { count: totalReviews })}
            </p>
          )
        )}
      </header>

      {isCompact && userId && (
        <div className={styles.mobileOwnWrap}>
          <GameOwnReviewBlock
            gameId={gameId}
            gameName={resolvedGameName}
            ownReview={ownReview ?? null}
            layout={feedLayout}
            onOpenCommentsSheet={setCommentsItem}
          />
        </div>
      )}

      <div className={styles.toolbarWrap} data-slot="game-reviews-toolbar-wrap">
        <ReviewListToolbar
          layout={feedLayout}
          tabs={tabs}
          activeTab={sort}
          onTabChange={setSort}
          tabsLabel={t("reviews.game.tabs.label")}
          right={
            isCompact ? (
              <button
                type="button"
                className={cn(
                  styles.filterButton,
                  activeFilterCount > 0 && styles.filterButtonActive,
                )}
                data-slot="game-reviews-filter-button"
                data-active={activeFilterCount > 0 || undefined}
                onClick={() => setFilterSheetOpened(true)}
              >
                <IconFilter size={16} aria-hidden />
                <span>
                  {activeFilterCount > 0
                    ? t("reviews.game.ratingsFilter.filterButtonActive", {
                        count: activeFilterCount,
                      })
                    : t("reviews.game.ratingsFilter.filterButton")}
                </span>
              </button>
            ) : (
              <button
                type="button"
                role="switch"
                className={styles.switchButton}
                data-slot="game-reviews-with-content-switch"
                data-checked={withContent}
                aria-checked={withContent}
                aria-label={t("reviews.game.ratingsFilter.onlyWithTextTitle")}
                onClick={() => setWithContent(!withContent)}
              >
                <span className={styles.switchTrack} aria-hidden>
                  <span className={styles.switchKnob} />
                </span>
                <span>{t("reviews.game.ratingsFilter.onlyWithTextTitle")}</span>
              </button>
            )
          }
        />
      </div>

      {isCompact && (rating != null || withContent) && (
        <div
          className={styles.filterSummaryRow}
          data-slot="game-reviews-filter-summary"
        >
          <p className={styles.filterSummaryText}>{filterSummaryText}</p>
          <button
            type="button"
            className={styles.clearFilterButton}
            data-slot="game-reviews-clear-filters"
            onClick={clearFilters}
          >
            {t("reviews.game.ratingsFilter.clear")}
          </button>
        </div>
      )}

      <div className={styles.body} data-layout={feedLayout}>
        <div
          ref={feedColumnRef}
          className={styles.mainColumn}
          data-slot="game-reviews-list"
        >
          {renderList()}
        </div>

        {!isCompact && (
          <aside className={styles.sideColumn} data-slot="game-reviews-side">
            <GameRatingFilter
              layout="web"
              distribution={distribution}
              total={totalReviews}
              median={median}
              activeRating={rating ?? null}
              onToggleRating={toggleRating}
              onClear={clearFilters}
            />

            {userId && (
              <>
                <div
                  className={styles.hairline}
                  data-slot="game-reviews-own-hairline"
                  aria-hidden
                />
                <GameOwnReviewBlock
                  gameId={gameId}
                  gameName={resolvedGameName}
                  ownReview={ownReview ?? null}
                  layout="web"
                />
              </>
            )}

            {hasAuthorOtherReviews && focusedItem && (
              <>
                <div
                  className={styles.hairline}
                  data-slot="game-reviews-author-hairline"
                  aria-hidden
                />
                <GameAuthorRail item={focusedItem} layout="web" />
              </>
            )}
          </aside>
        )}
      </div>

      {isCompact && (
        <>
          <GameAuthorSheet
            item={authorSheetItem}
            onClose={handleAuthorSheetClose}
            onLinkClick={handleMobileLinkClick}
          />
          <ReviewCommentsSheet
            opened={commentsItem != null}
            onClose={() => setCommentsItem(null)}
            reviewId={commentsItem?.id ?? ""}
            review={commentsItem}
            context="game"
          />
          <GameReviewsFilterSheet
            opened={filterSheetOpened}
            onClose={() => setFilterSheetOpened(false)}
            distribution={distribution}
            total={totalReviews}
            rating={rating ?? null}
            withContent={withContent}
            onApply={(next) => {
              setUrlState({
                reviewRating: next.rating,
                reviewWithContent: next.withContent ? true : undefined,
              });
            }}
            onClear={clearFilters}
          />
        </>
      )}
    </div>
  );
}
