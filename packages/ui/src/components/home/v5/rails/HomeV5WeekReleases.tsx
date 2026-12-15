import { useTranslation } from "@repo/locales";
import { useUpcomingReleasesByDay } from "#@/components/home/ReleaseCalendar";
import { cn, Link } from "#@/util";
import { V5SectionHeader, type V5Layout } from "../shared";
import {
  formatHomeV5ReleaseMonth,
  formatHomeV5ReleasePlatforms,
  getHomeV5ReleaseDay,
  getHomeV5WeekReleases,
  HOME_V5_RELEASES_LIMIT,
} from "./releasesModel";

export interface HomeV5WeekReleasesProps {
  layout: V5Layout;
}

/**
 * "Lançamentos da semana": up to three games releasing in the current week,
 * ordered by date. Hidden when the week has no releases or the query fails.
 */
export function HomeV5WeekReleases({ layout }: HomeV5WeekReleasesProps) {
  const { t, i18n } = useTranslation();
  const { query, gamesByDay } = useUpcomingReleasesByDay();

  if (query.isLoading || query.isError) return null;

  const releases = getHomeV5WeekReleases(gamesByDay, {
    limit: HOME_V5_RELEASES_LIMIT,
  });
  if (releases.length === 0) return null;

  return (
    <section
      aria-label={t("home.v5.rails.releases.title")}
      data-slot="home-v5-week-releases"
      className={cn(
        "flex flex-col items-start gap-[14px] overflow-hidden",
        layout === "web" ? "w-[336px] max-w-full" : "w-full",
      )}
    >
      <div aria-hidden className="h-px w-full shrink-0 bg-line" />
      <V5SectionHeader
        title={t("home.v5.rails.releases.title")}
        layout={layout}
        size="rail"
        actions={[
          {
            label: t("home.v5.rails.releases.calendar"),
            href: "/explore",
          },
        ]}
      />
      {releases.map(({ dateKey, game }) => {
        const platforms = formatHomeV5ReleasePlatforms(game);
        const month = formatHomeV5ReleaseMonth(dateKey, i18n.language);
        return (
          <Link
            key={`${dateKey}-${game.id}`}
            href={`/game/${game.id}`}
            data-slot="home-v5-week-release-row"
            className={
              "flex w-full min-w-0 items-center gap-3 overflow-hidden no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            }
          >
            <time
              dateTime={dateKey}
              className={
                "flex size-10 shrink-0 flex-col items-center justify-center overflow-hidden rounded-md bg-paper-8 leading-[1.1]"
              }
            >
              <span className={"text-[15px] font-semibold text-foreground"}>
                {getHomeV5ReleaseDay(dateKey)}
              </span>
              <span className={"text-[12px] font-normal text-subtle"}>
                {month}
              </span>
            </time>
            <div
              className={
                "flex min-w-0 flex-1 flex-col items-start gap-px leading-[1.4]"
              }
            >
              <p
                className={
                  "m-0 min-w-0 text-[13px] font-medium text-foreground [overflow-wrap:anywhere]"
                }
              >
                {game.name}
              </p>
              {platforms && (
                <p
                  className={
                    "m-0 min-w-0 text-[12px] font-normal text-subtle [overflow-wrap:anywhere]"
                  }
                >
                  {platforms}
                </p>
              )}
            </div>
          </Link>
        );
      })}
    </section>
  );
}
