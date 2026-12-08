import { PropsWithChildren } from "react";
import { Tabs, TabsProps } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useGameAchievementsCount } from "#@/components/game/achievement/hooks/useGameAchievementsCount";
import { useReviewsScore } from "#@/components/review/hooks/useReviewsScore";
import { cn } from "#@/util";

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

const TAB_BASE_CLASS =
  "shrink-0 px-0 py-2.5 text-[14px] font-semibold whitespace-nowrap text-dimmed-2 hover:bg-transparent hover:text-foreground data-[active]:text-foreground";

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
          "flex-nowrap overflow-x-auto ps-4 lg:ps-2",
          "gap-5 lg:gap-6",
          "[--tab-border-color:var(--gn-line)]",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        ),
        tab: TAB_BASE_CLASS,
        tabLabel: "text-inherit",
        panel: "min-w-0",
        ...others.classNames,
      }}
    >
      <Tabs.List>
        {tabs.map((tab) => (
          <Tabs.Tab key={tab.value} value={tab.value}>
            {tab.label}
            {tab.count != undefined && tab.count > 0 && (
              <span className="ms-1.5 text-[12px] font-normal text-dimmed-2">
                {tab.count}
              </span>
            )}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {children}
    </Tabs>
  );
};

export { GameInfoTabs };
