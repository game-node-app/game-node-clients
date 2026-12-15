import type { TFunction } from "i18next";
import { useTranslation } from "@repo/locales";
import { useLatestActivities } from "#@/components/activity/hooks/useLatestActivities";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { cn, Link } from "#@/util";
import { V5SectionHeader, type V5Layout } from "../shared";

/** First-visit screens title the rail "Comunidade agora" like the visitor ones. */
const FIRST_VISIT_MAX_GAMES = 5;
import {
  formatHomeV5ActivityAction,
  getHomeV5ActivityTime,
  groupHomeV5Activities,
  HOME_V5_ACTIVITY_FETCH_LIMIT,
  HOME_V5_ACTIVITY_ROWS_LIMIT,
  type HomeV5ActivityRow,
} from "./activityModel";

export interface HomeV5ActivityProps {
  layout: V5Layout;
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
 * "Atividade" (signed in) / "Comunidade agora" (visitors and first visit):
 * recent public activities with consecutive same-person, same-type, same-game
 * events collapsed into one row. Hidden when empty or failing.
 */
export function HomeV5Activity({ layout }: HomeV5ActivityProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const activitiesQuery = useLatestActivities(
    undefined,
    0,
    HOME_V5_ACTIVITY_FETCH_LIMIT,
  );
  const librarySummary = useLibrarySummary({
    ownerId: userId,
    enabled: !!userId,
  });

  if (activitiesQuery.isLoading || activitiesQuery.isError) return null;

  const rows = groupHomeV5Activities(
    activitiesQuery.data?.data ?? [],
    HOME_V5_ACTIVITY_ROWS_LIMIT,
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
        layout === "web" ? "w-[336px] max-w-full" : "w-full",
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
                <p className={"m-0 whitespace-nowrap text-[12px] text-subtle"}>
                  {time}
                </p>
              )}
            </div>
          </Link>
        );
      })}
    </section>
  );
}
