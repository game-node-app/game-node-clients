import classes from "./ReleaseCalendar.module.css";
import { useMemo, useState } from "react";
import { Collapse } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { IconBookmark } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useI18nContext, useTranslation } from "@repo/locales";
import { Game } from "@repo/wrapper/server";
import { Link } from "#@/util";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import {
  ReleaseCalendar,
  DAY_KEY,
  STRIP_DAYS,
  useUpcomingReleasesByDay,
} from "./ReleaseCalendar";
import {
  GAMES_PER_DAY,
  ReleaseStripDaySkeletons,
  ReleaseStripSection,
} from "./ReleaseStripSection";

const StripGame = ({ game }: { game: Game }) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const { data: entry } = useOwnCollectionEntryForGameId(
    game.id,
    userId != undefined,
  );
  const platforms = game.platforms
    ?.map((platform) => platform.abbreviation)
    .filter(Boolean)
    .join(" · ");

  return (
    <Link href={`/game/${game.id}`} className={classes.stripGame}>
      <img
        className={classes.stripGameCover}
        src={
          getSizedImageUrl(getCoverUrl(game), ImageSize.COVER_SMALL) ??
          "/img/game_placeholder.jpeg"
        }
        alt={""}
        loading={"lazy"}
      />
      <span className={classes.stripGameInfo}>
        <span className={classes.stripGameName}>{game.name}</span>
        {platforms && (
          <span className={classes.stripGamePlatforms}>{platforms}</span>
        )}
        {entry && (
          <span className={classes.stripGameBadge}>
            <IconBookmark size={12} aria-hidden />
            {t("game.releaseCalendar.inLibrary")}
          </span>
        )}
      </span>
    </Link>
  );
};

/** The next 30 days of releases, with the month calendar available on demand. */
const ReleaseStrip = () => {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const [showCalendar, setShowCalendar] = useState(false);
  const reduceMotion = useReducedMotion();
  const { query, releasesByDay } = useUpcomingReleasesByDay();

  const weekdayFormat = useMemo(
    () => new Intl.DateTimeFormat(language, { weekday: "short" }),
    [language],
  );

  if (query.isError || query.data?.days.length === 0) return null;

  const today = dayjs();
  const todayKey = today.format(DAY_KEY);
  // every day of the week shows, even without releases, so the timeline stays continuous
  const days = Array.from({ length: STRIP_DAYS }, (_, i) =>
    today.add(i, "day").format(DAY_KEY),
  );

  return (
    <>
      <ReleaseStripSection
        calendarShown={showCalendar}
        onToggleCalendar={() => setShowCalendar((shown) => !shown)}
      >
        {query.isLoading && <ReleaseStripDaySkeletons />}
        {!query.isLoading &&
          days.map((key) => {
            const day = dayjs(key);
            const { games = [], count = 0 } = releasesByDay.get(key) ?? {};
            const extra = count - GAMES_PER_DAY;
            const isToday = key === todayKey;
            return (
              <div
                key={key}
                className={classes.stripDay}
                data-today={isToday || undefined}
                data-empty={count === 0 || undefined}
              >
                <time className={classes.stripDayHead} dateTime={key}>
                  <span className={classes.stripDayDot}>{day.date()}</span>
                  <span className={classes.stripDayLabel}>
                    {isToday
                      ? t("game.releaseCalendar.today")
                      : weekdayFormat.format(day.toDate())}
                  </span>
                </time>
                {count === 0 && (
                  <span className={classes.stripDayEmpty}>
                    {t("game.releaseCalendar.noReleases")}
                  </span>
                )}
                {games.slice(0, GAMES_PER_DAY).map((game) => (
                  <StripGame key={game.id} game={game} />
                ))}
                {extra > 0 && (
                  <button
                    type={"button"}
                    className={classes.stripMore}
                    onClick={() => setShowCalendar(true)}
                  >
                    {t("game.releaseCalendar.more", { count: extra })}
                  </button>
                )}
              </div>
            );
          })}
      </ReleaseStripSection>
      {/* slides down (height + fade) and back up when hidden */}
      <Collapse
        w={"100%"}
        expanded={showCalendar}
        transitionDuration={reduceMotion ? 0 : 400}
      >
        <ReleaseCalendar />
      </Collapse>
    </>
  );
};

export { ReleaseStrip };
