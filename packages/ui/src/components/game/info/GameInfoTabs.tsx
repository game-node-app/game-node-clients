import { PropsWithChildren, useEffect, useRef } from "react";
import { Tabs, TabsProps } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useGameAchievementsCount } from "#@/components/game/achievement/hooks/useGameAchievementsCount";
import { useReviewsScore } from "#@/components/review/hooks/useReviewsScore";
import { cn } from "#@/util";
import styles from "./GameInfoTabs.module.css";

export enum GameInfoTabValue {
  overview = "overview",
  reviews = "reviews",
  captures = "captures",
  discussion = "discussion",
  achievements = "achievements",
}

interface Props extends PropsWithChildren<Omit<TabsProps, "onChange">> {
  currentTab: GameInfoTabValue;
  onChange: (tab: GameInfoTabValue) => void;
  /** Game used to read the review and achievement counts of the labels. */
  gameId?: number;
  /**
   * Captures count shown next to its label. Wired by the captures screen once
   * it can count them; omitted until then.
   */
  capturesCount?: number;
}

/** Gap kept between a scrolled-in tab and the edge of the tab strip. */
const TAB_SCROLL_MARGIN = 16;

const TAB_BASE_CLASS =
  "h-9 shrink-0 px-0 py-2.5 text-[14px] font-semibold whitespace-nowrap text-muted hover:bg-transparent hover:text-foreground data-[active]:text-foreground";

/**
 * Underline tab bar of the game page: overview, reviews, captures, discussion
 * and achievements, each with an optional dimmed count. Scrolls horizontally
 * on mobile.
 */
const GameInfoTabs = ({
  currentTab,
  onChange,
  children,
  gameId,
  capturesCount,
  ...others
}: Props) => {
  const { t } = useTranslation();
  const reviewsCount = useReviewsScore(gameId).data?.distribution?.total;
  const achievementsCount = useGameAchievementsCount(gameId).data;
  const listRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const indicator = indicatorRef.current;
    const active = list?.querySelector<HTMLElement>("[data-active]");
    if (!list || !indicator || !active) return;
    const place = () => {
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    place();
    const frame = requestAnimationFrame(() => {
      indicator.dataset.animated = "";
    });
    // Late counts and web fonts change the tab widths.
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    observer?.observe(active);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [currentTab, reviewsCount, capturesCount, achievementsCount]);

  // On narrow screens the strip overflows: keep the active tab in view (deep
  // links to the last tabs, or a tap on a half-visible one). Only the strip
  // scrolls; `scrollIntoView` would also move the page.
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>("[data-active]");
    if (!list || !active) return;
    const listRect = list.getBoundingClientRect();
    const tabRect = active.getBoundingClientRect();
    let delta = 0;
    if (tabRect.right + TAB_SCROLL_MARGIN > listRect.right) {
      delta = tabRect.right + TAB_SCROLL_MARGIN - listRect.right;
    } else if (tabRect.left - TAB_SCROLL_MARGIN < listRect.left) {
      delta = tabRect.left - TAB_SCROLL_MARGIN - listRect.left;
    }
    if (delta !== 0) {
      // Optional call: jsdom (tests) has no Element.scrollBy.
      list.scrollBy?.({
        left: delta,
        behavior: hasScrolledRef.current ? "smooth" : "auto",
      });
    }
    hasScrolledRef.current = true;
    // The counts load later and widen their tabs, so re-check when they land.
  }, [currentTab, reviewsCount, capturesCount, achievementsCount]);

  const tabs: {
    value: GameInfoTabValue;
    label: string;
    count?: number;
  }[] = [
    {
      value: GameInfoTabValue.overview,
      label: t("game.tabs.overview"),
    },
    {
      value: GameInfoTabValue.reviews,
      label: t("game.tabs.reviews"),
      count: reviewsCount,
    },
    {
      value: GameInfoTabValue.captures,
      label: t("game.tabs.captures"),
      count: capturesCount,
    },
    {
      value: GameInfoTabValue.discussion,
      label: t("game.tabs.discussion"),
    },
    {
      value: GameInfoTabValue.achievements,
      label: t("game.tabs.achievements"),
      count: achievementsCount,
    },
  ];

  return (
    <Tabs
      value={currentTab}
      variant={"default"}
      onChange={(v) => {
        onChange(v as GameInfoTabValue);
      }}
      radius={0}
      {...others}
      classNames={{
        root: "w-full min-w-0",
        list: cn(
          styles.list,
          "flex-nowrap overflow-x-auto ms-4 lg:ms-0",
          "gap-5 lg:gap-6",
          "[--tab-border-color:var(--gn-line)]",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        ),
        tab: cn(styles.tab, TAB_BASE_CLASS),
        tabLabel: "text-inherit",
        panel: cn(styles.panel, "min-w-0"),
        ...others.classNames,
      }}
    >
      <Tabs.List ref={listRef}>
        {tabs.map((tab) => (
          <Tabs.Tab key={tab.value} value={tab.value}>
            {tab.label}
            {tab.count != undefined && tab.count > 0 && (
              <span className="ms-1.5 text-[12px] font-normal text-muted">
                {tab.count}
              </span>
            )}
          </Tabs.Tab>
        ))}
        <span ref={indicatorRef} className={styles.indicator} aria-hidden />
      </Tabs.List>
      {children}
    </Tabs>
  );
};

export { GameInfoTabs };
