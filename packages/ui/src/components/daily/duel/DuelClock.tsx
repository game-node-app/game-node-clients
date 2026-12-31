import { useEffect, useRef, useState } from "react";
import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { formatDailyTime } from "#@/components/daily/util/wordSearchTime";

const remainingMs = (until: string | null, offset: number, now: number) =>
  until ? Date.parse(until) - (now + offset) : 0;

/**
 * Counts down whole seconds against the server clock, scheduling each tick on
 * the next second boundary so the parent view never re-renders for the clock.
 */
const useCountdownSeconds = (
  until: string | null,
  offset: number,
  onElapsed?: () => void,
) => {
  const [now, setNow] = useState(Date.now);
  const onElapsedRef = useRef(onElapsed);

  useEffect(() => {
    onElapsedRef.current = onElapsed;
  }, [onElapsed]);

  useEffect(() => {
    if (!until) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const schedule = () => {
      if (cancelled) return;
      const ms = remainingMs(until, offset, Date.now());
      if (ms <= 0) {
        onElapsedRef.current?.();
        return;
      }
      const delay = ms % 1000 || 1000;
      timer = setTimeout(() => {
        if (cancelled) return;
        const current = Date.now();
        setNow(current);
        if (remainingMs(until, offset, current) <= 0) {
          onElapsedRef.current?.();
        } else {
          schedule();
        }
      }, delay);
    };

    schedule();
    return () => {
      cancelled = true;
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [until, offset]);

  return Math.max(0, Math.ceil(remainingMs(until, offset, now) / 1000));
};

/** Self-contained match timer so ticking only updates this element. */
const DuelTimer = ({
  until,
  offset,
}: {
  until: string;
  offset: number;
}) => {
  const secondsLeft = useCountdownSeconds(until, offset);

  return (
    <Text fz={22} fw={900} lh={1} className={"tabular-nums"} role={"timer"}>
      {formatDailyTime(secondsLeft)}
    </Text>
  );
};

const DuelAwayCountdown = ({
  forfeitAt,
  offset,
  opponentName,
}: {
  forfeitAt: string;
  offset: number;
  opponentName: string;
}) => {
  const { t } = useTranslation();
  const awayIn = useCountdownSeconds(forfeitAt, offset);

  return (
    <Text fz={13} ta={"center"} className={"text-status-danger-text"}>
      {t("daily.duel.opponentAway", {
        name: opponentName,
        seconds: awayIn,
      })}
    </Text>
  );
};

/** Walkover warning; mounts a countdown timer only while the opponent is away. */
const DuelAwayNotice = ({
  forfeitAt,
  offset,
  opponentName,
}: {
  forfeitAt: string | null;
  offset: number;
  opponentName: string;
}) =>
  forfeitAt ? (
    <DuelAwayCountdown
      forfeitAt={forfeitAt}
      offset={offset}
      opponentName={opponentName}
    />
  ) : null;

export { useCountdownSeconds, DuelTimer, DuelAwayNotice };
