import { useMemo, useState } from "react";
import { ActionIcon, Skeleton, Text } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useI18nContext, useTranslation } from "@repo/locales";
import { Game } from "@repo/wrapper/server";
import { Link } from "#@/util";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import {
  DAY_KEY,
  getCalendarDays,
  useReleaseDayGame,
  useUpcomingReleasesByDay,
} from "#@/components/home/ReleaseCalendar";
import classes from "./ConsoleReleaseCalendar.module.css";

// re-exported so the console calendar test and future packs share one grouping implementation
export { DAY_KEY, getCalendarDays, useUpcomingReleasesByDay };

/** The selected day's release in the side panel: cover, name, platforms and summary. */
const AgendaGame = ({ game }: { game: Game }) => {
  const platforms = game.platforms
    ?.map((platform) => platform.abbreviation)
    .filter(Boolean);
  const cover =
    getSizedImageUrl(getCoverUrl(game), ImageSize.COVER_BIG) ??
    "/img/game_placeholder.jpeg";
  return (
    <Link href={`/game/${game.id}`} className={classes.agendaGame}>
      {/* the cover, blurred, tints the whole panel behind the card */}
      <img
        className={classes.agendaBackdrop}
        src={cover}
        alt={""}
        aria-hidden
      />
      <img src={cover} alt={""} loading={"lazy"} />
      <span className={classes.agendaGameInfo}>
        <span className={classes.agendaGameName}>{game.name}</span>
        {platforms && platforms.length > 0 && (
          <span className={classes.agendaGamePlatforms}>
            {platforms.map((platform) => (
              <span key={platform}>{platform}</span>
            ))}
          </span>
        )}
        {game.summary && (
          <span className={classes.agendaGameSummary}>{game.summary}</span>
        )}
      </span>
    </Link>
  );
};

/** This month as a compact grid (release count per day) beside the selected day's releases. */
const ConsoleReleaseCalendar = () => {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const today = dayjs();
  const month = today.startOf("month");
  // the clicked day, whose games fill the agenda panel
  const [selectedKey, setSelectedKey] = useState<string>();
  const [index, setIndex] = useState(0);
  const { query, releasesByDay } = useUpcomingReleasesByDay();

  const [weekdayFormat, dayFormat] = useMemo(
    () => [
      new Intl.DateTimeFormat(language, { weekday: "short" }),
      new Intl.DateTimeFormat(language, {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
    ],
    [language],
  );

  const days = getCalendarDays(month);
  const title = t("game.releaseCalendar.title");
  // until a day is clicked: the month's first upcoming day with releases
  const selected =
    selectedKey ??
    days
      .find(
        (day) =>
          day.isSame(month, "month") &&
          !day.isBefore(today, "day") &&
          releasesByDay.has(day.format(DAY_KEY)),
      )
      ?.format(DAY_KEY);
  const selectedDay = selected ? releasesByDay.get(selected) : undefined;
  const selectedCount = selectedDay?.count ?? 0;
  // the day's games are shown one at a time, wrapping around
  const gameIndex = selectedCount ? index % selectedCount : 0;
  const { game: selectedGame, isPending: isGamePending } = useReleaseDayGame(
    selectedDay,
    gameIndex,
  );
  const step = (direction: number) =>
    setIndex((gameIndex + direction + selectedCount) % selectedCount);

  if (query.isError || query.data?.days.length === 0) return null;

  return (
    <section className={classes.calendar} aria-label={title}>
      <Text component="h2" className={classes.calendarTitle}>
        {title}
      </Text>
      <div className={classes.calendarLayout}>
        <div className={classes.calendarGrid}>
          {days.slice(0, 7).map((day) => (
            <span key={day.day()} className={classes.calendarWeekday}>
              {weekdayFormat.format(day.toDate())}
            </span>
          ))}
          {days.map((day) => {
            const key = day.format(DAY_KEY);
            const count = releasesByDay.get(key)?.count ?? 0;
            return (
              <div
                key={key}
                className={classes.calendarDay}
                data-outside={!day.isSame(month, "month") || undefined}
                data-past={day.isBefore(today, "day") || undefined}
                data-today={day.isSame(today, "day") || undefined}
                data-selected={key === selected || undefined}
              >
                {/* the whole cell selects the day */}
                <button
                  type={"button"}
                  className={classes.calendarSelect}
                  disabled={count === 0}
                  aria-pressed={key === selected}
                  aria-label={`${dayFormat.format(day.toDate())}, ${t("game.releaseCalendar.gamesCount", { count })}`}
                  onClick={() => {
                    setSelectedKey(key);
                    setIndex(0);
                  }}
                >
                  <time className={classes.calendarDate} dateTime={key}>
                    {day.date()}
                  </time>
                  {count > 0 && (
                    <span className={classes.calendarCount} aria-hidden>
                      {count}
                    </span>
                  )}
                </button>
                {query.isLoading && day.isSame(today, "day") && (
                  <Skeleton h={16} w={24} />
                )}
              </div>
            );
          })}
        </div>
        {selected && selectedCount > 0 && (
          <div className={classes.calendarAgenda} aria-live={"polite"}>
            <div className={classes.calendarAgendaPanel}>
              <div className={classes.calendarAgendaHeader}>
                <Text className={classes.calendarAgendaTitle}>
                  {dayFormat.format(dayjs(selected).toDate())}
                  <span>
                    {t("game.releaseCalendar.gamesCount", {
                      count: selectedCount,
                    })}
                  </span>
                </Text>
                {selectedCount > 1 && (
                  <div className={classes.calendarAgendaNav}>
                    <ActionIcon
                      variant={"default"}
                      size={"lg"}
                      aria-label={t("game.releaseCalendar.previousGame")}
                      onClick={() => step(-1)}
                    >
                      <IconChevronLeft size={18} />
                    </ActionIcon>
                    <span>
                      {gameIndex + 1} / {selectedCount}
                    </span>
                    <ActionIcon
                      variant={"default"}
                      size={"lg"}
                      aria-label={t("game.releaseCalendar.nextGame")}
                      onClick={() => step(1)}
                    >
                      <IconChevronRight size={18} />
                    </ActionIcon>
                  </div>
                )}
              </div>
              {/* keyed so each game fades in instead of swapping in place */}
              {selectedGame && (
                <AgendaGame key={selectedGame.id} game={selectedGame} />
              )}
              {!selectedGame && isGamePending && <Skeleton flex={1} />}
              {!selectedGame && !isGamePending && (
                <Text c="dimmed">{t("game.releaseCalendar.loadFailed")}</Text>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export { ConsoleReleaseCalendar };
