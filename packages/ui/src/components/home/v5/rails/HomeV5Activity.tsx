import { useEffect, useRef, type ReactNode } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "@repo/locales";
import { useLatestActivities } from "#@/components/activity/hooks/useLatestActivities";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { cn, Link } from "#@/util";
import {
  useV5WideTier,
  V5SectionHeader,
  V5_WIDE_LIMITS,
  type V5Layout,
} from "../shared";

/** First-visit screens title the rail "Comunidade agora" like the visitor ones. */
const FIRST_VISIT_MAX_GAMES = 5;
import {
  formatHomeV5ActivityAction,
  getHomeV5ActivityTime,
  groupHomeV5Activities,
  HOME_V5_ACTIVITY_ROWS_LIMIT,
  type HomeV5ActivityRow,
} from "./activityModel";

export interface HomeV5ActivityProps {
  layout: V5Layout;
  /**
   * Grow to the height left in the parent column, showing as many whole rows
   * as fit, so the side column ends level with the main one.
   */
  fill?: boolean;
}

function formatRelativeTime(
  row: HomeV5ActivityRow,
  t: TFunction,
): string | undefined {
  const relative = getHomeV5ActivityTime(row.createdAt);
  if (!relative) return undefined;
  switch (relative.kind) {
    case "now":
      return t("home.v5.rails.activity.time.now");
    case "minutes":
      return t("home.v5.rails.activity.time.minutes", {
        count: relative.count,
      });
    case "hours":
      return t("home.v5.rails.activity.time.hours", {
        count: relative.count,
      });
    case "days":
      return t("home.v5.rails.activity.time.days", {
        count: relative.count,
      });
  }
}

/**
 * Row list. With `fill` (from `lg`, where the side column sits beside the main
 * one; below it the list keeps the usual four rows) the rows wrap into a
 * second or later, clipped column when they run out of height, so a row is
 * never cut in half; the clipped ones are also hidden from keyboard and
 * screen readers.
 */
function ActivityRows({
  fill,
  children,
}: {
  fill: boolean;
  children: ReactNode;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!fill || !list) return;
    const update = () => {
      const rows = [...list.children] as HTMLElement[];
      for (const row of rows) {
        const clipped = row.offsetLeft > rows[0].offsetLeft;
        row.style.visibility = clipped ? "hidden" : "";
      }
    };
    const observer = new ResizeObserver(update);
    observer.observe(list);
    for (const row of list.children) observer.observe(row);
    return () => observer.disconnect();
  }, [fill, children]);

  return (
    <div
      ref={listRef}
      className={cn(
        "flex w-full flex-col gap-[14px]",
        fill &&
          "lg:min-h-[232px] lg:shrink-0 lg:grow lg:basis-0 lg:flex-wrap lg:content-start lg:overflow-hidden max-lg:[&>*:nth-child(n+5)]:hidden",
      )}
    >
      {children}
    </div>
  );
}

/**
 * "Atividade" (signed in) / "Comunidade agora" (visitors and first visit):
 * recent public activities with consecutive same-person, same-type, same-game
 * events collapsed into one row. Hidden when empty or failing.
 */
export function HomeV5Activity({ layout, fill = false }: HomeV5ActivityProps) {
  const { t } = useTranslation();
  const wideTier = useV5WideTier();
  const userId = useUserId();
  const fillWide = fill && layout === "web";
  const limits = fillWide ? V5_WIDE_LIMITS[wideTier] : null;
  const fetchLimit = limits?.activityFetch ?? V5_WIDE_LIMITS.base.activityFetch;
  const rowLimit = limits?.activityRows ?? HOME_V5_ACTIVITY_ROWS_LIMIT;
  const activitiesQuery = useLatestActivities(undefined, 0, fetchLimit);
  const librarySummary = useLibrarySummary({
    ownerId: userId,
    enabled: !!userId,
  });

  if (activitiesQuery.isLoading || activitiesQuery.isError) return null;

  const rows = groupHomeV5Activities(
    activitiesQuery.data?.data ?? [],
    rowLimit,
  );
  if (rows.length === 0) return null;

  const firstVisit =
    !!userId &&
    librarySummary.data != undefined &&
    librarySummary.data.total < FIRST_VISIT_MAX_GAMES;
  const title =
    userId && !firstVisit
      ? t("home.v5.rails.activity.titleSignedIn")
      : t("home.v5.rails.activity.titleCommunity");

  return (
    <section
      aria-label={title}
      data-slot="home-v5-activity"
      className={cn(
        "flex flex-col items-start gap-[14px] overflow-hidden",
        fill && "grow",
        layout === "web" ? "w-full lg:w-[336px]" : "w-full",
      )}
    >
      <div aria-hidden className="h-px w-full shrink-0 bg-line" />
      <V5SectionHeader
        title={title}
        layout={layout}
        size="rail"
        actions={[
          {
            label: t("home.v5.rails.activity.seeAll"),
            href: "/activity",
          },
        ]}
      />
      <ActivityRows fill={fill}>
        {rows.map((row) => {
          const action = formatHomeV5ActivityAction(row, t);
          const text = [row.username, action].filter(Boolean).join(" ");
          const time = formatRelativeTime(row, t);
          const href = row.gameHref ?? `/profile/${row.profileUserId}`;

          return (
            <Link
              key={row.id}
              href={href}
              data-slot="home-v5-activity-row"
              className={
                "flex w-full min-w-0 items-center gap-[10px] overflow-hidden no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              }
            >
              <UserAvatar
                userId={row.profileUserId}
                profile={row.profile}
                name={row.username}
                color="initials"
                variant="filled"
                size={24}
                radius="xl"
                className={"shrink-0"}
              />
              <div
                className={
                  "flex min-w-0 flex-1 flex-col items-start gap-px leading-[1.42]"
                }
              >
                <p
                  className={
                    "m-0 min-w-0 text-[13px] text-foreground [overflow-wrap:anywhere]"
                  }
                >
                  {text}
                </p>
                {time != undefined && (
                  <p
                    className={"m-0 whitespace-nowrap text-[12px] text-subtle"}
                  >
                    {time}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </ActivityRows>
    </section>
  );
}
