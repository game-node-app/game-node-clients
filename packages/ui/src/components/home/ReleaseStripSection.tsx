import classes from "./ReleaseCalendar.module.css";
import type { PropsWithChildren } from "react";
import { Button, Skeleton } from "@mantine/core";
import { IconCalendar } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";

// games listed per day column before collapsing into "+N"
export const GAMES_PER_DAY = 3;
// the strip scrolls sideways; render the widest case (12) and let the scroller clip the rest
const VISIBLE_DAYS = 12;

interface Props extends PropsWithChildren {
  calendarShown?: boolean;
  /** Without it (section still loading) the calendar button is disabled. */
  onToggleCalendar?: () => void;
}

/** Heading, calendar button and scroller around the day columns, loaded or not. */
const ReleaseStripSection = ({
  calendarShown = false,
  onToggleCalendar,
  children,
}: Props) => {
  const { t } = useTranslation();
  const title = t("game.collectionTypes.upcoming");

  return (
    <section className={classes.strip} aria-label={title}>
      <div className={classes.stripHeader}>
        <h2 className={classes.stripTitle}>{title}</h2>
        <Button
          variant={"default"}
          size={"xs"}
          leftSection={<IconCalendar size={16} aria-hidden />}
          aria-expanded={calendarShown}
          disabled={!onToggleCalendar}
          onClick={onToggleCalendar}
        >
          {t(
            calendarShown
              ? "game.releaseCalendar.hideCalendar"
              : "game.releaseCalendar.showCalendar",
          )}
        </Button>
      </div>
      <div className={classes.stripDays}>{children}</div>
    </section>
  );
};

/** Day columns built from the real column's classes, so they share its height. */
const ReleaseStripDaySkeletons = () =>
  Array.from({ length: VISIBLE_DAYS }, (_, day) => (
    <div key={day} className={classes.stripDay} aria-hidden="true">
      <div className={classes.stripDayHead}>
        <Skeleton className={classes.stripDayDot} />
      </div>
      {Array.from({ length: GAMES_PER_DAY }, (_, game) => (
        <div key={game} className={classes.stripGame}>
          <Skeleton className={classes.stripGameCover} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton height={12} />
            <Skeleton height={10} width="60%" />
          </div>
        </div>
      ))}
      <Skeleton className={classes.stripMore} w="fit-content">
        +{GAMES_PER_DAY}
      </Skeleton>
    </div>
  ));

/** Stands in for `ReleaseStrip` without loading its chunk. */
const ReleaseStripSkeleton = () => (
  <ReleaseStripSection>
    <ReleaseStripDaySkeletons />
  </ReleaseStripSection>
);

export { ReleaseStripDaySkeletons, ReleaseStripSection, ReleaseStripSkeleton };
