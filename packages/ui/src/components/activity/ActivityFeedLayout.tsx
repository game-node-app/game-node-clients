import {
  ActivityReleasesRail,
  ActivityReviewsRail,
} from "#@/components/activity/diary/ActivityExtraRails";
import {
  ActivityGamesRail,
  ActivityPeopleRail,
} from "#@/components/activity/diary/ActivityRails";
import { SideCardsToggle } from "#@/components/feed/rails/SideCardsToggle";
import { useFollowingRail } from "#@/components/feed/rails/useFollowingRail";
import { useSideCards } from "#@/components/feed/rails/useSideCards";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { HomeV5DailyCard } from "#@/components/home/v5/daily/HomeV5DailyCard";
import { HomeV5Blog } from "#@/components/home/v5/rails/HomeV5Blog";
import { useAppExperience } from "#@/theme/AppThemeProvider";
import { cn } from "#@/util";
import { Tabs } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { PropsWithChildren } from "react";

export type ActivityFeedTabValue = "following" | "all";

/**
 * The home widgets have a fixed rail width, so they are stretched to the side
 * column's.
 */
const RAIL_CLASS = "sticky flex flex-col gap-4 *:!w-full *:shrink-0";

interface Props extends PropsWithChildren {
  currentTab: ActivityFeedTabValue;
  onChange: (value: ActivityFeedTabValue) => void;
  /**
   * `web` uses the columns of the Explore page: side rails around the feed and
   * tabs pinned to the topbar.
   * @default "mobile"
   */
  layout?: "web" | "mobile";
}

const ActivityFeedLayout = ({
  children,
  currentTab,
  onChange,
  layout = "mobile",
}: Props) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const isConsole = useAppExperience() === "console";
  const isWeb = layout === "web";
  const leftRailRef = useFollowingRail(24);
  const rightRailRef = useFollowingRail(64);
  const {
    hidden: railsHidden,
    animate,
    toggle: toggleRails,
  } = useSideCards("gn-activity-rails-hidden");
  // The reduced view keeps only the right column. Collapsing the left slot,
  // with its flex gap, re-centers what stays; `invisible` takes the hidden
  // cards out of the tab order.
  const leftSlotClass = cn(
    "w-72 shrink-0",
    animate &&
      "transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
    railsHidden && "invisible -me-10 w-0 -translate-x-8 opacity-0",
  );
  const toggleLabel = t(
    railsHidden
      ? "activity.diary.showRails"
      : "activity.diary.hideRails",
  );

  return (
    <div
      className={cn(
        "flex w-full min-w-0 justify-center gap-10",
        isWeb && "mx-auto max-w-[1400px] overflow-x-clip pb-10 xl:pt-6",
      )}
    >
      {isWeb && (
        <aside className={cn("hidden xl:block", leftSlotClass)}>
          <div ref={leftRailRef} className={cn(RAIL_CLASS, "top-6 w-72")}>
            <ActivityGamesRail criteria={currentTab} />
            <HomeV5DailyCard layout={"web"} />
            <ActivityReleasesRail />
          </div>
        </aside>
      )}

      <div
        className={cn(
          "w-full min-w-0 flex-1",
          isWeb ? "max-w-[630px]" : "max-w-2xl",
          // Same lift as the Explore feed; the console topbar is painted and
          // would hide the tabs, so it stays off there at xl.
          isWeb && "max-xl:mt-[calc(-1*var(--app-shell-padding,0px))]",
          isWeb &&
            !isConsole &&
            "xl:mt-[calc(-1*var(--app-shell-header-offset,0px)-var(--app-shell-padding,0px)-24px)]",
        )}
      >
        <header
          className={cn(
            "border-line flex h-14 items-stretch border-b",
            isWeb &&
              "bg-body sticky top-[var(--app-shell-header-offset,0px)] z-[90] xl:top-0 xl:z-[101]",
            isWeb && !isConsole && "xl:h-[calc(3.5rem+var(--app-shell-padding,0px))] xl:pt-[var(--app-shell-padding,0px)]",
          )}
        >
          <Tabs
            value={currentTab}
            className={"min-w-0 flex-1"}
            classNames={{
              list: "h-full border-0 before:hidden",
              tab: "h-full border-b-2 border-transparent px-3 text-base font-semibold text-muted hover:bg-transparent data-[active]:border-brand data-[active]:text-foreground",
            }}
          >
            <Tabs.List grow>
              <Tabs.Tab value={"all"} onClick={() => onChange("all")}>
                {t("activity.tabs.all")}
              </Tabs.Tab>
              <Tabs.Tab
                value={"following"}
                disabled={userId == undefined}
                onClick={() => onChange("following")}
              >
                {t("activity.tabs.following")}
              </Tabs.Tab>
            </Tabs.List>
          </Tabs>
          {isWeb && (
            <SideCardsToggle
              hidden={railsHidden}
              label={toggleLabel}
              onClick={toggleRails}
              // The left column only exists from xl.
              className={"hidden self-center xl:flex"}
            />
          )}
        </header>
        <div className={"pt-4"}>{children}</div>
      </div>

      {isWeb && (
        <aside className={"hidden w-72 shrink-0 lg:block"}>
          <div ref={rightRailRef} className={cn(RAIL_CLASS, "top-16 w-72")}>
            <ActivityPeopleRail criteria={currentTab} />
            <HomeV5Blog layout={"web"} />
            <ActivityReviewsRail />
          </div>
        </aside>
      )}
    </div>
  );
};

export { ActivityFeedLayout };
