import {
  useCallback,
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button, Collapse, Tabs } from "@mantine/core";
import {
  IconAlertTriangle,
  IconBookmark,
  IconCheck,
  IconPhoto,
  IconUsers,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { CaptureFeedCard } from "#@/components/captures/feed/CaptureFeedCard";
import { CaptureViewerModal } from "#@/components/captures/viewer/CaptureViewerModal";
import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { useAppExperience } from "#@/theme/AppThemeProvider";
import { cn } from "#@/util";
import { Link } from "#@/util";
import {
  FeedPromoCard,
  getFeedPromoFeature,
  useFeedPromoOrder,
} from "../cards/FeedPromoCard";
import { PostFeedCard } from "../cards/PostFeedCard";
import { FeedComposerProvider } from "../composer/FeedComposerProvider";
import { useFeedComposer } from "../composer/FeedComposerContext";
import { FeedQuickBar } from "../composer/FeedQuickBar";
import { SimpleInfiniteLoader } from "../SimpleInfiniteLoader";
import { useFeed, type FeedPageCriteria } from "../hooks/useFeed";
import { useFeedFetchStartedAt } from "../hooks/useFeedFetchStartedAt";
import {
  ActivityReleasesRail,
  ActivityReviewsRail,
} from "#@/components/activity/diary/ActivityExtraRails";
import { HomeV5DailyCard } from "#@/components/home/v5/daily/HomeV5DailyCard";
import { HomeV5Blog } from "#@/components/home/v5/rails/HomeV5Blog";
import { FeedLeftRail } from "../rails/FeedLeftRail";
import { SideCardsToggle } from "../rails/SideCardsToggle";
import { useFollowingRail } from "../rails/useFollowingRail";
import { SIDE_CARDS_TRANSITION, useSideCards } from "../rails/useSideCards";
import { FeedRightRail } from "../rails/FeedRightRail";
import { FeedSkeleton } from "./FeedSkeleton";

export interface FeedPageViewProps {
  layout: "web" | "mobile";
  /** Post shown first, from a shared link or a notification. */
  postId?: string;
}

const FEED_PREFETCH_MARGIN = "0px 0px 100% 0px";

/** The home widgets have a fixed rail width, so they are stretched. */
const EXTRAS_CLASS = "flex flex-col gap-4 pt-4 *:!w-full *:shrink-0";

interface ViewerRequest {
  captures: CaptureResponseDto[];
  initialIndex: number;
  contextTitle?: string;
}

function FeedEndState() {
  const { t } = useTranslation();
  return (
    <div
      data-slot="feed-end"
      className={"flex flex-col items-center gap-1 py-8 text-center"}
    >
      <span
        className={
          "bg-paper-3 text-muted mb-1 grid size-10 place-items-center rounded-full"
        }
      >
        <IconCheck size={20} aria-hidden />
      </span>
      <p className={"text-foreground m-0 text-sm font-semibold"}>
        {t("feed.states.endTitle")}
      </p>
    </div>
  );
}

function FeedPageContent({
  layout,
  postId,
}: {
  layout: "web" | "mobile";
  postId?: string;
}) {
  const { t } = useTranslation();
  const session = authClient.useSession();
  const sessionPending = Boolean(session?.isPending);
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const { openPost, publishCount } = useFeedComposer();
  const isConsole = useAppExperience() === "console";
  const promoOrder = useFeedPromoOrder();
  // Reduced, the columns keep only the profile, captures, games and authors.
  const sideCards = useSideCards("gn-feed-extra-cards-hidden");
  const leftRailRef = useFollowingRail(24, { belowHeader: isConsole });
  const rightRailRef = useFollowingRail(64, { belowHeader: isConsole });
  const extrasDuration = sideCards.animate ? SIDE_CARDS_TRANSITION.duration : 0;
  const [selectedCriteria, setSelectedCriteria] =
    useState<FeedPageCriteria>("all");
  const criteria: FeedPageCriteria =
    selectedCriteria === "following" && (viewerId || sessionPending)
      ? "following"
      : "all";
  const feed = useFeed(criteria, { postId });
  const [viewer, setViewer] = useState<ViewerRequest | null>(null);
  const targetedRef = useRef<HTMLDivElement | null>(null);
  const targetedKeyRef = useRef<string | null>(null);
  const feedTopRef = useRef<HTMLDivElement | null>(null);
  const lastPublishCountRef = useRef(publishCount);

  const openViewer = useCallback(
    (
      captures: CaptureResponseDto[],
      initialIndex: number,
      contextTitle?: string,
    ) => {
      setViewer({ captures, initialIndex, contextTitle });
    },
    [],
  );

  const items = useMemo(
    () => feed.data?.pages.flatMap((page) => page.data) ?? [],
    [feed.data],
  );

  const { refetch } = feed;

  const fetchStartedAtRef = useFeedFetchStartedAt();

  const targetedPresent =
    !!postId &&
    items.some((item) => item.type === "post" && item.post?.id === postId);

  useEffect(() => {
    if (!postId || !targetedPresent) return;
    if (targetedKeyRef.current === postId) return;
    const element = targetedRef.current;
    if (!element) return;
    targetedKeyRef.current = postId;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView?.({
      block: "start",
      behavior: reduceMotion ? "auto" : "smooth",
    });
    element.focus?.({ preventScroll: true });
  }, [postId, targetedPresent, items]);

  useEffect(() => {
    if (sessionPending || selectedCriteria !== "following" || viewerId) {
      return;
    }
    setSelectedCriteria("all");
    void redirectToAuth();
  }, [sessionPending, selectedCriteria, viewerId, redirectToAuth]);

  useEffect(() => {
    if (publishCount === lastPublishCountRef.current) return;
    lastPublishCountRef.current = publishCount;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    feedTopRef.current?.scrollIntoView?.({
      block: "start",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [publishCount]);

  const handleCriteriaChange = (value: string | null) => {
    if (value === "following") {
      if (sessionPending) {
        setSelectedCriteria("following");
        return;
      }
      if (!viewerId) {
        void redirectToAuth();
        return;
      }
      setSelectedCriteria("following");
      return;
    }
    setSelectedCriteria("all");
  };

  // The query stays disabled until the session resolves: that is still loading,
  // not an empty feed.
  const showSkeleton = feed.isLoading || (sessionPending && items.length === 0);
  const showEndState =
    items.length > 0 &&
    !feed.hasNextPage &&
    !feed.isFetchingNextPage &&
    !feed.isFetchNextPageError;

  // The painted console header takes real space: pull the right rail up to sit
  // the same 16px below it as in the headerless layout, and stick there. The
  // left rail stays in flow, under the page heading above it.
  const consoleRail = isConsole && "xl:-mt-6";
  const listGap = layout === "web" ? "gap-2" : "gap-3";
  const sidePadding = layout === "mobile" ? "px-3" : undefined;

  return (
    <div
      ref={feedTopRef}
      className={cn(
        "flex w-full min-w-0",
        layout === "web"
          ? "justify-center gap-10"
          : // Edge to edge inside the web shell; the app has no shell padding.
            "mx-[calc(-1*var(--app-shell-padding,0px))] w-[calc(100%+2*var(--app-shell-padding,0px))] flex-col",
      )}
      data-slot="feed-page"
      data-layout={layout}
    >
      {layout === "web" && (
        <aside
          className={cn(
            "hidden w-72 shrink-0 lg:block",
            sideCards.animate &&
              "transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
            // Visitors have nothing here once the extras are hidden.
            !viewerId && sideCards.hidden && "invisible -me-10 w-0 opacity-0",
          )}
        >
          <div ref={leftRailRef} className={"sticky top-6 w-72"}>
            {viewerId && <FeedLeftRail onOpenViewer={openViewer} />}
            <Collapse
              expanded={!sideCards.hidden}
              transitionDuration={extrasDuration}
              transitionTimingFunction={SIDE_CARDS_TRANSITION.easing}
            >
              <div className={EXTRAS_CLASS} data-rail-extras>
                <HomeV5DailyCard layout={"web"} />
                <ActivityReleasesRail />
                <HomeV5Blog layout={"web"} />
              </div>
            </Collapse>
          </div>
        </aside>
      )}

      <div
        className={cn(
          "min-w-0 w-full",
          // Same lift as the captures feed: the page adds 24px above the view
          // and the tabs slot into the topbar. The console topbar is painted
          // and would hide the tabs, so there they stop flush under it.
          // Flat behind the posts, so the shell's cover art stays on the gutters.
          // The extra width is that padding; the posts keep their 630px.
          layout === "web" &&
            "bg-body max-w-[630px] flex-1 max-xl:mt-[calc(-1*var(--app-shell-padding,0px))] md:max-w-[662px] md:px-4",
          layout === "web" &&
            !isConsole &&
            "xl:mt-[calc(-1*var(--app-shell-header-offset,0px)-var(--app-shell-padding,0px)-24px)]",
          layout === "web" &&
            isConsole &&
            "xl:mt-[calc(-1*var(--app-shell-padding,0px)-24px)]",
          // The pinned composer sticks right below the tabs.
          layout === "web" &&
            !isConsole &&
            "xl:[--feed-tabs-height:calc(3.5rem+var(--app-shell-padding,0px))]",
          layout === "web" &&
            isConsole &&
            "xl:[--feed-tabs-height:calc(var(--app-shell-header-offset,0px)+3.5rem)]",
        )}
      >
        <header
          className={cn(
            "border-line bg-body sticky top-[var(--app-shell-header-offset,0px)] z-[90] flex h-14 items-stretch border-b",
            !isConsole && "xl:top-0 xl:z-[101]",
            sidePadding,
            layout === "web" &&
              !isConsole &&
              "xl:h-[calc(3.5rem+var(--app-shell-padding,0px))] xl:pt-[var(--app-shell-padding,0px)]",
          )}
          data-slot="feed-tabs"
        >
          <Tabs
            value={criteria}
            onChange={handleCriteriaChange}
            className={"min-w-0 flex-1"}
            classNames={{
              list: "h-full border-0 before:hidden",
              tab: "h-full border-b-2 border-transparent px-3 text-base font-semibold text-muted hover:bg-transparent data-[active]:border-brand data-[active]:text-foreground",
            }}
          >
            <Tabs.List grow>
              <Tabs.Tab value={"all"}>{t("feed.tabs.all")}</Tabs.Tab>
              <Tabs.Tab value={"following"}>
                {t("feed.tabs.following")}
              </Tabs.Tab>
            </Tabs.List>
          </Tabs>
          {layout === "web" && (
            <SideCardsToggle
              hidden={sideCards.hidden}
              label={t(
                sideCards.hidden
                  ? "feed.rail.showExtras"
                  : "feed.rail.hideExtras",
              )}
              onClick={sideCards.toggle}
              className={"hidden self-center lg:flex"}
            />
          )}
          <Link
            href={"/captures/saved"}
            aria-label={t("feed.tabs.saved")}
            title={t("feed.tabs.saved")}
            className={
              "text-muted hover:text-foreground focus-visible:ring-focus flex h-12 w-12 shrink-0 items-center justify-center self-center rounded-full focus-visible:outline-none focus-visible:ring-2"
            }
          >
            <IconBookmark size={20} aria-hidden />
          </Link>
        </header>

        <div
          className={cn(
            "flex flex-col gap-4 pt-4",
            layout === "mobile"
              ? "gap-3 pb-[calc(88px+env(safe-area-inset-bottom,0px))]"
              : "pb-4",
          )}
        >
          <FeedQuickBar layout={layout} pinned className={sidePadding} />

          {showSkeleton ? (
            <FeedSkeleton />
          ) : feed.isError && items.length === 0 ? (
            <ListEmptyState
              icon={<IconAlertTriangle size={28} stroke={1.5} aria-hidden />}
              title={t("feed.states.errorTitle")}
              action={
                <Button
                  variant={"default"}
                  size={"sm"}
                  onClick={() => void refetch()}
                >
                  {t("feed.states.retry")}
                </Button>
              }
            />
          ) : items.length === 0 ? (
            criteria === "following" ? (
              <ListEmptyState
                icon={<IconUsers size={28} stroke={1.5} aria-hidden />}
                title={t("feed.states.followingTitle")}
                action={
                  <Button
                    variant={"default"}
                    size={"sm"}
                    onClick={() => setSelectedCriteria("all")}
                  >
                    {t("feed.states.followingAction")}
                  </Button>
                }
              />
            ) : (
              <ListEmptyState
                icon={<IconPhoto size={28} stroke={1.5} aria-hidden />}
                title={t("feed.states.emptyTitle")}
                action={
                  <Button
                    color={"brand"}
                    size={"sm"}
                    onClick={() => openPost()}
                  >
                    {t("feed.states.create")}
                  </Button>
                }
              />
            )
          ) : (
            <div className={cn("flex flex-col", listGap)}>
              {items.map((item, index) => {
                const promo = getFeedPromoFeature(
                  index,
                  !!viewerId,
                  promoOrder,
                );
                const isTargeted =
                  !!postId && item.type === "post" && item.post?.id === postId;
                return (
                  <Fragment key={item.id}>
                    <div
                      ref={isTargeted ? targetedRef : undefined}
                      data-feed-type={item.type}
                      data-feed-item-id={item.id}
                      data-feed-post-id={
                        item.type === "post" ? item.post?.id : undefined
                      }
                      data-targeted={isTargeted ? "true" : undefined}
                      tabIndex={isTargeted ? -1 : undefined}
                      className={cn(
                        "scroll-mt-24 min-w-0 outline-none",
                        isTargeted && "rounded-xl ring-2 ring-brand/40",
                      )}
                    >
                      {item.type === "post" && item.post ? (
                        <PostFeedCard
                          post={item.post}
                          layout={layout}
                          onOpenViewer={openViewer}
                          feedFetchStartedAtRef={fetchStartedAtRef}
                        />
                      ) : item.captureGroup ? (
                        <CaptureFeedCard
                          group={item.captureGroup}
                          layout={layout}
                          onOpenViewer={openViewer}
                        />
                      ) : null}
                    </div>
                    {promo && <FeedPromoCard feature={promo} />}
                  </Fragment>
                );
              })}
            </div>
          )}

          {items.length > 0 && feed.isFetchNextPageError ? (
            <div className={"flex justify-center py-2"}>
              <Button
                variant={"default"}
                size={"sm"}
                loading={feed.isFetchingNextPage}
                onClick={() => void feed.fetchNextPage()}
              >
                {t("feed.states.retry")}
              </Button>
            </div>
          ) : items.length > 0 &&
            (feed.hasNextPage || feed.isFetchingNextPage) ? (
            <SimpleInfiniteLoader
              rootMargin={FEED_PREFETCH_MARGIN}
              hasNextPage={Boolean(feed.hasNextPage)}
              isFetching={feed.isFetchingNextPage}
              fetchNextPage={async () => {
                if (feed.isFetchingNextPage) return;
                await feed.fetchNextPage();
              }}
            />
          ) : null}

          {showEndState && <FeedEndState />}
        </div>
      </div>

      {layout === "web" && (
        <aside className={cn("hidden w-72 shrink-0 xl:block", consoleRail)}>
          <div ref={rightRailRef} className={"sticky top-16"}>
            <FeedRightRail criteria={criteria} />
            <Collapse
              expanded={!sideCards.hidden}
              transitionDuration={extrasDuration}
              transitionTimingFunction={SIDE_CARDS_TRANSITION.easing}
            >
              <div className={EXTRAS_CLASS} data-rail-extras>
                <ActivityReviewsRail />
              </div>
            </Collapse>
          </div>
        </aside>
      )}

      <CaptureViewerModal
        opened={!!viewer}
        onClose={() => setViewer(null)}
        captures={viewer?.captures ?? []}
        initialIndex={viewer?.initialIndex}
        contextTitle={viewer?.contextTitle}
      />
    </div>
  );
}

export function FeedPageView({ layout, postId }: FeedPageViewProps) {
  return (
    <FeedComposerProvider layout={layout}>
      <FeedPageContent layout={layout} postId={postId} />
    </FeedComposerProvider>
  );
}
