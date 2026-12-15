import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useTranslation } from "@repo/locales";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useUrlState } from "#@/components/general/hooks/useUrlState";
import { useAuthPath } from "#@/context";
import { cn, Link, Modal, useRouter } from "#@/util";
import styles from "./ReviewFeed.module.css";
import {
  formatFeedNumber,
  formatFeedRating,
  getFeedLocale,
  getReviewFeedIndexEntries,
  getReviewFeedIndexItems,
  groupReviewFeedBlocks,
  isGroupedScoreOnlyBlock,
  REVIEW_FEED_RATINGS,
  type ReviewFeedTab,
} from "./feedModel";
import { ReviewFeedToolbar } from "./ReviewFeedToolbar";
import { ReviewFeedIndex } from "./ReviewFeedIndex";
import { ReviewFeedItem, ReviewScoreOnlyGroup } from "./ReviewFeedItem";
import { ReviewFocusPanel } from "./ReviewFocusPanel";
import { RatingRuler, RatingRulerSkeleton } from "./RatingRuler";
import { ReviewFeedState, ReviewFeedSkeleton } from "./ReviewFeedState";
import { useReviewFeed } from "./useReviewFeed";
import { useSettledGameArt } from "./useSettledGameArt";

interface ReviewFeedUrlState {
  tab: ReviewFeedTab;
  rating?: number;
  withContent?: boolean;
}

export interface ReviewFeedViewProps {
  layout: "web" | "mobile";
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function parseRating(value: unknown): number | undefined {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return undefined;
  return REVIEW_FEED_RATINGS.includes(numeric as never) ? numeric : undefined;
}

function parseTab(value: unknown, signedIn: boolean): ReviewFeedTab {
  if (value === "trending") return "trending";
  if (value === "following" && signedIn) return "following";
  return "recent";
}

export function ReviewFeedView({ layout }: ReviewFeedViewProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const userId = useUserId();
  const signedIn = !!userId;
  const router = useRouter();
  const authPath = useAuthPath();

  const [urlState, setUrlState] = useUrlState<ReviewFeedUrlState>({
    tab: "recent",
    rating: undefined,
    withContent: undefined,
  });

  const tab = parseTab(urlState.tab, signedIn);
  const activeRating = parseRating(urlState.rating);
  const withContent = urlState.withContent === true;
  const hasActiveFilters = activeRating != null || withContent;

  const setTab = useCallback(
    (nextTab: ReviewFeedTab) => {
      setUrlState({ tab: nextTab });
    },
    [setUrlState],
  );
  const toggleRating = useCallback(
    (rating: number) => {
      setUrlState({
        rating: activeRating === rating ? undefined : rating,
      });
    },
    [activeRating, setUrlState],
  );
  const clearFilters = useCallback(() => {
    setUrlState({ rating: undefined, withContent: undefined });
  }, [setUrlState]);
  const setWithContent = useCallback(
    (checked: boolean) => {
      setUrlState({ withContent: checked ? true : undefined });
    },
    [setUrlState],
  );

  const feed = useReviewFeed({
    criteria:
      tab === "following"
        ? "following"
        : tab === "trending"
          ? "trending"
          : "all",
    rating: activeRating,
    withContent,
    targetLocale: locale === "pt-BR" ? "pt-BR" : "en",
  });

  const items = feed.items;
  const summary = feed.summary;
  const viewerPreferredPlatformIds = feed.viewer?.preferredPlatformIds ?? [];
  const isLoading = feed.isLoading;
  const summaryLoading = isLoading && !summary;
  const isError = feed.isError;
  const hasNextPage = tab === "trending" ? false : feed.hasNextPage;
  const isFetchingNextPage =
    tab === "trending" ? false : feed.isFetchingNextPage;
  const fetchNextPage = feed.fetchNextPage;
  const refetch = useCallback(() => {
    void feed.refetch();
  }, [feed]);

  const rangeDays = summary?.rangeDays ?? 7;
  const summaryText = summaryLoading
    ? "\u00a0"
    : t(
        layout === "web"
          ? rangeDays === 30
            ? "reviews.feed.hero.summaryMonth"
            : "reviews.feed.hero.summaryWeek"
          : rangeDays === 30
            ? "reviews.feed.hero.summaryMonthMobile"
            : "reviews.feed.hero.summaryWeekMobile",
        {
          count: formatFeedNumber(summary?.total ?? 0, locale),
        },
      );

  const writeReviewHref = userId
    ? `/library/${userId}`
    : `${authPath}?redirectTo=${encodeURIComponent(router.asPath ?? "/reviews")}`;
  const findPeopleHref =
    layout === "mobile" ? "/search?type=users" : "/explore";

  const [focusedReviewId, setFocusedReviewId] = useState<string | undefined>(
    undefined,
  );
  const [pendingScrollReviewId, setPendingScrollReviewId] = useState<
    string | null
  >(null);
  const [mobilePanelItem, setMobilePanelItem] =
    useState<ReviewFeedItemDto | null>(null);
  const [pendingMobileHref, setPendingMobileHref] = useState<string | null>(
    null,
  );
  const feedColumnRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const toolbarSentinelRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  const itemIdsKey = items.map((item) => item.id).join("|");

  useEffect(() => {
    const toolbar = toolbarRef.current;
    if (!toolbar) return;
    const getStickyTop = () => {
      const topbar =
        layout === "mobile"
          ? document.querySelector<HTMLElement>(
              '[data-slot="review-feed-mobile-topbar"]',
            )
          : null;
      const shellHeader =
        layout === "web"
          ? document.querySelector<HTMLElement>(".mantine-AppShell-header")
          : null;
      const compactWeb =
        layout === "web" && window.matchMedia("(max-width: 767.98px)").matches;
      return layout === "mobile"
        ? (topbar?.getBoundingClientRect().bottom ?? 60)
        : compactWeb
          ? 0
          : (shellHeader?.getBoundingClientRect().bottom ?? 0);
    };
    const check = () => {
      const rect = toolbar.getBoundingClientRect();
      setScrolled(rect.top <= getStickyTop() + 1);
    };
    check();
    const raf = window.requestAnimationFrame(check);
    window.addEventListener("scroll", check, { passive: true });
    document.addEventListener("scroll", check, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", check);
    // IonContent scrolls inside a shadow root, where scroll events do not reach
    // document listeners; an observer on the toolbar's top edge works for both
    // window scroll (web) and IonContent (mobile Capacitor app).
    let observer: IntersectionObserver | undefined;
    const sentinel = toolbarSentinelRef.current;
    if (sentinel && typeof IntersectionObserver !== "undefined") {
      const rootMargin = `-${Math.max(0, Math.round(getStickyTop()))}px 0px 0px 0px`;
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (entry) setScrolled(!entry.isIntersecting);
        },
        { rootMargin, threshold: 0 },
      );
      observer.observe(sentinel);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", check);
      document.removeEventListener("scroll", check, { capture: true });
      window.removeEventListener("resize", check);
      observer?.disconnect();
    };
  }, [layout, itemIdsKey]);

  // Keep focus on an item that still exists after a tab/filter change.
  useEffect(() => {
    if (items.length === 0) return;
    if (focusedReviewId && items.some((item) => item.id === focusedReviewId)) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- focus must follow the new feed list
    setFocusedReviewId(items[0].id);
  }, [focusedReviewId, itemIdsKey, items]);

  const focusedItem =
    items.find((item) => item.id === focusedReviewId) ?? items[0];
  const effectiveFocusedId = focusedItem?.id;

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
  }, [itemIdsKey, tab, activeRating, withContent, layout]);

  // Infinite scroll sentinel.
  useEffect(() => {
    if (tab === "trending" || !hasNextPage) return;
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
  }, [fetchNextPage, hasNextPage, tab, itemIdsKey]);

  const scrollToReviewElement = useCallback((reviewId: string) => {
    const root = feedColumnRef.current;
    const match = root?.querySelector<HTMLElement>(
      `[data-review-id="${reviewId}"]`,
    );
    if (!match) return false;
    match.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
    return true;
  }, []);

  // A ruler cover whose review is not in the current feed filters the feed to
  // that rating and comes back here once the matching item renders.
  useEffect(() => {
    if (!pendingScrollReviewId) return;
    const found = scrollToReviewElement(pendingScrollReviewId);
    if (found) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- scroll target rendered after a filter change
      setFocusedReviewId(pendingScrollReviewId);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- scroll target rendered after a filter change
      setPendingScrollReviewId(null);
    }
  }, [itemIdsKey, pendingScrollReviewId, scrollToReviewElement]);

  const handleRulerCoverClick = useCallback(
    (reviewId: string, rating: number) => {
      if (scrollToReviewElement(reviewId)) {
        setFocusedReviewId(reviewId);
        return;
      }
      setPendingScrollReviewId(reviewId);
      if (activeRating !== rating) {
        setUrlState({ rating });
      }
    },
    [activeRating, scrollToReviewElement, setUrlState],
  );

  const handleIndexSelect = useCallback(
    (item: ReviewFeedItemDto) => {
      setFocusedReviewId(item.id);
      scrollToReviewElement(item.id);
    },
    [scrollToReviewElement],
  );

  // Close the mobile sheet first and navigate after IonModal finishes
  // dismissing; navigating while the old page still owns the open sheet leaves
  // it mounted (and visible again on back).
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
      setMobilePanelItem(null);
    },
    [],
  );

  const handleMobileSheetClose = useCallback(() => {
    setMobilePanelItem(null);
    if (!pendingMobileHref) return;
    const href = pendingMobileHref;
    setPendingMobileHref(null);
    void router.push(href);
  }, [pendingMobileHref, router]);

  const indexEntries = useMemo(
    () => getReviewFeedIndexEntries(items, locale, t),
    [items, locale, t],
  );

  // J/K move focus to the next/previous written review on the web feed.
  useEffect(() => {
    if (layout !== "web") return;
    const handler = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable ||
          target.getAttribute("role") === "textbox" ||
          target.closest('[contenteditable="true"], [role="textbox"]') != null)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key !== "j" && key !== "k") return;
      const indexItems = getReviewFeedIndexItems(items);
      if (indexItems.length === 0) return;
      event.preventDefault();
      const currentIndex = indexItems.findIndex(
        (item) => item.id === effectiveFocusedId,
      );
      let nextIndex: number;
      if (currentIndex === -1) {
        nextIndex = key === "j" ? 0 : indexItems.length - 1;
      } else if (key === "j") {
        nextIndex = Math.min(indexItems.length - 1, currentIndex + 1);
      } else {
        nextIndex = Math.max(0, currentIndex - 1);
      }
      const nextItem = indexItems[nextIndex];
      if (!nextItem) return;
      setFocusedReviewId(nextItem.id);
      scrollToReviewElement(nextItem.id);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [effectiveFocusedId, items, layout, scrollToReviewElement]);

  const focusedArt = focusedItem?.focus.game.artUrl ?? undefined;
  const settledArt = useSettledGameArt(focusedItem?.gameId, focusedArt);

  const blocks = useMemo(() => groupReviewFeedBlocks(items), [items]);

  const renderFeedContent = () => {
    if (isLoading) {
      return <ReviewFeedSkeleton layout={layout} />;
    }
    if (isError) {
      return (
        <ReviewFeedState
          title={t("reviews.feed.empty.errorTitle")}
          body={t("reviews.feed.empty.errorBody")}
          action={{
            label: t("reviews.feed.empty.errorAction"),
            variant: "neutral",
            onClick: refetch,
          }}
        />
      );
    }
    if (items.length === 0) {
      if (hasActiveFilters) {
        const filterTitle =
          activeRating != null
            ? t(
                rangeDays === 30
                  ? "reviews.feed.empty.filterTitleMonth"
                  : "reviews.feed.empty.filterTitleWeek",
                { rating: formatFeedRating(activeRating, language) },
              )
            : t(
                rangeDays === 30
                  ? "reviews.feed.empty.filterContentTitleMonth"
                  : "reviews.feed.empty.filterContentTitleWeek",
              );
        return (
          <ReviewFeedState
            title={filterTitle}
            body={t("reviews.feed.empty.filterBody")}
            action={{
              label: t("reviews.feed.empty.filterAction"),
              variant: "neutral",
              onClick: clearFilters,
            }}
          />
        );
      }
      if (tab === "following") {
        return (
          <ReviewFeedState
            title={t("reviews.feed.empty.followingTitle")}
            body={t("reviews.feed.empty.followingBody")}
            action={{
              label: t("reviews.feed.empty.followingAction"),
              href: findPeopleHref,
              variant: "primary",
            }}
          />
        );
      }
      return (
        <ReviewFeedState
          title={t("reviews.feed.empty.feedTitle")}
          body={t("reviews.feed.empty.feedBody")}
          action={{
            label: t("reviews.feed.empty.feedAction"),
            href: writeReviewHref,
            variant: "primary",
          }}
        />
      );
    }

    return (
      <>
        {blocks.map((block, index) => {
          if (block.kind === "review") {
            return (
              <div key={block.item.id} className={styles.feedBlock}>
                <ReviewFeedItem
                  item={block.item}
                  layout={layout}
                  onOpenFocus={
                    layout === "mobile" ? setMobilePanelItem : undefined
                  }
                />
              </div>
            );
          }
          if (!isGroupedScoreOnlyBlock(block)) {
            const item = block.items[0];
            return (
              <div key={item.id} className={styles.feedBlock}>
                <ReviewFeedItem
                  item={item}
                  layout={layout}
                  onOpenFocus={
                    layout === "mobile" ? setMobilePanelItem : undefined
                  }
                />
              </div>
            );
          }
          return (
            <div
              key={`group-${block.items[0].id}-${index}`}
              className={styles.feedBlock}
            >
              <ReviewScoreOnlyGroup
                items={block.items}
                layout={layout}
                onOpenFocus={
                  layout === "mobile" ? setMobilePanelItem : undefined
                }
              />
            </div>
          );
        })}
        {tab !== "trending" && (
          <div ref={loadMoreRef} aria-hidden className={"h-px w-full"} />
        )}
        {isFetchingNextPage && (
          <p className={styles.stateBody} role={"status"}>
            {t("reviews.feed.loadingMore")}
          </p>
        )}
        {!hasNextPage && !isFetchingNextPage && (
          <ReviewFeedState
            className={styles.statesEnd}
            title={t("reviews.feed.empty.endTitle")}
            body={t("reviews.feed.empty.endBody")}
            action={{
              label: t("reviews.feed.empty.endAction"),
              href: writeReviewHref,
              variant: "primary",
            }}
          />
        )}
      </>
    );
  };

  return (
    <div className={styles.page} data-layout={layout} data-slot={"review-feed"}>
      <div className={styles.pageInner}>
        <div className={styles.topArea}>
          <div className={styles.heroMedia} aria-hidden>
            {settledArt.base && (
              <img
                src={settledArt.base}
                alt={""}
                className={styles.heroBackdrop}
              />
            )}
            {settledArt.current && (
              <img
                key={settledArt.current}
                src={settledArt.current}
                alt={""}
                fetchPriority={"high"}
                className={cn(
                  styles.heroBackdrop,
                  settledArt.hasChanged && styles.heroBackdropAnimated,
                )}
              />
            )}
            <div className={styles.heroScrim} />
            <div className={styles.heroVignette} />
          </div>
          <header className={styles.hero} data-layout={layout}>
            <div className={styles.heroContent}>
              {layout === "web" ? (
                <div className={styles.heroTitleRow}>
                  <div className={styles.heroTitles}>
                    <h1 className={styles.heroTitle}>
                      {t("reviews.feed.title")}
                    </h1>
                    <p className={styles.heroSummary}>{summaryText}</p>
                  </div>
                  <Link href={writeReviewHref} className={styles.heroCta}>
                    {t("reviews.feed.hero.writeReview")}
                  </Link>
                </div>
              ) : (
                <p className={styles.heroSummary}>{summaryText}</p>
              )}
              {summaryLoading ? (
                <RatingRulerSkeleton layout={layout} />
              ) : (
                <RatingRuler
                  layout={layout}
                  summary={summary}
                  activeRating={activeRating}
                  onToggleRating={toggleRating}
                  onCoverClick={handleRulerCoverClick}
                />
              )}
            </div>
          </header>
        </div>

        <div
          ref={toolbarSentinelRef}
          aria-hidden
          data-slot={"review-feed-toolbar-sentinel"}
          className={"-mb-px h-px w-full"}
        />
        <ReviewFeedToolbar
          layout={layout}
          tab={tab}
          onTabChange={setTab}
          withContent={withContent}
          onWithContentChange={setWithContent}
          scrolled={scrolled}
          summary={summary}
          activeRating={activeRating}
          focusedRating={focusedItem?.rating}
          onToggleRating={toggleRating}
          isSignedIn={signedIn}
          toolbarRef={toolbarRef}
        />

        {activeRating != null && (
          <div className={styles.filterSummaryRow}>
            <p className={styles.filterSummaryText}>
              {t("reviews.feed.ruler.filterSummary", {
                rating: formatFeedRating(activeRating, language),
              })}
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

        <div className={styles.feedBody}>
          {layout === "web" && (
            <ReviewFeedIndex
              groups={indexEntries}
              focusedReviewId={effectiveFocusedId}
              onSelect={handleIndexSelect}
            />
          )}
          <div className={styles.feedColumn} ref={feedColumnRef}>
            {renderFeedContent()}
          </div>
          {layout === "web" && focusedItem && (
            <ReviewFocusPanel
              item={focusedItem}
              layout={"web"}
              preferredPlatformIds={viewerPreferredPlatformIds}
            />
          )}
        </div>
      </div>

      {layout === "mobile" && (
        <Modal
          opened={mobilePanelItem != null}
          onClose={handleMobileSheetClose}
          withCloseButton={false}
          padding={0}
          breakpoints={[0.9, 1]}
          initialBreakpoint={0.9}
          expandToScroll
          classNames={{
            content: styles.mobileSheetModal,
            body: cn("p-0", styles.mobileSheetContent),
          }}
        >
          {mobilePanelItem && (
            <div className={styles.mobileSheet}>
              <div className={styles.sheetHandle} aria-hidden />
              <ReviewFocusPanel
                item={mobilePanelItem}
                layout={"mobile"}
                preferredPlatformIds={viewerPreferredPlatformIds}
                onLinkClick={handleMobileLinkClick}
              />
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
