import type { ReactNode } from "react";
import { useTranslation } from "@repo/locales";
import {
  IconCheck,
  IconFlame,
  IconHeart,
  IconHeartFilled,
  IconX,
} from "@tabler/icons-react";
import { useDailyLocalResults } from "#@/components/daily/hooks/useDailyLocalResults";
import { useDailyPlay } from "#@/components/daily/hooks/useDailyPlay";
import { useDailyToday } from "#@/components/daily/hooks/useDailyToday";
import { dailyLocalResults } from "#@/components/daily/util/toDailyLocalResult";
import type { DailyMode } from "#@/components/daily/util/dailyModes";
import { useGames } from "#@/components/game/hooks/useGames";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { cn } from "#@/util";
import { getDailyImageUrl } from "#@/util/getServerStoredImages";
import { HomeV5DailyGuess } from "./HomeV5DailyGuess";
import {
  buildStreakWeek,
  resolveVisitorDailyState,
  visitorToday,
} from "./visitorDailyState";
import { useSignUpHref } from "./useSignUpHref";
import { V5HeroAction } from "./V5HeroAction";

export type HomeV5Layout = "web" | "mobile";

interface Props {
  layout: HomeV5Layout;
}

const Cover = ({
  src,
  layout,
}: {
  src: string | undefined;
  layout: HomeV5Layout;
}) => (
  <div
    className={cn(
      "relative shrink-0 overflow-hidden rounded-lg bg-paper-3",
      layout === "mobile" ? "h-[144px] w-[108px]" : "h-[288px] w-[216px]",
    )}
  >
    {src && (
      <img
        src={src}
        alt={""}
        className={"absolute inset-0 size-full object-cover"}
      />
    )}
  </div>
);

const Card = ({
  layout,
  state,
  children,
}: {
  layout: HomeV5Layout;
  state: "playing" | "won" | "lost";
  children: ReactNode;
}) => (
  <div
    data-v5-daily-playable
    data-state={state}
    className={cn(
      "flex w-full border border-line bg-paper-1",
      layout === "mobile"
        ? "flex-col gap-4 rounded-2xl p-4"
        : "items-center gap-6 rounded-xl p-5 lg:max-w-[640px]",
    )}
  >
    {children}
  </div>
);

const CardSkeleton = ({ layout }: { layout: HomeV5Layout }) => (
  <div
    data-v5-daily-playable
    data-state={"loading"}
    aria-busy={"true"}
    className={cn(
      "flex w-full animate-pulse border border-line bg-paper-1",
      layout === "mobile"
        ? "flex-col gap-4 rounded-2xl p-4"
        : "items-center gap-6 rounded-xl p-5 lg:max-w-[640px]",
    )}
  >
    <div
      className={cn(
        "shrink-0 rounded-lg bg-paper-3",
        layout === "mobile" ? "h-[144px] w-[108px]" : "h-[288px] w-[216px]",
      )}
    />
    <div className={"flex min-w-0 flex-1 flex-col gap-3"}>
      <div className={"h-4 w-28 rounded-sm bg-paper-3"} />
      <div className={"h-7 w-48 rounded-sm bg-paper-3"} />
      <div className={"h-4 w-full rounded-sm bg-paper-3"} />
      <div className={"h-11 w-full rounded-lg bg-paper-3"} />
    </div>
  </div>
);

/**
 * "Home v4 / Daily jogável (visitante)": the guest plays today's Cover puzzle
 * right in the hero, without an account (progress lives on the device through
 * `useDailyPlay`). Once any puzzle of the day is finished it shows the result
 * of the latest one, with the day streak and the way back into the sign-up.
 */
export function HomeV5DailyPlayable({ layout }: Props) {
  const { t } = useTranslation();
  const signUpHref = useSignUpHref();
  const todayQuery = useDailyToday();
  const [local] = useDailyLocalResults();
  const results = dailyLocalResults(local);
  const today = todayQuery.data?.date ?? visitorToday();
  const state = resolveVisitorDailyState(results, today);
  const puzzles = todayQuery.data?.puzzles ?? [];
  const coverPuzzle = puzzles.find((puzzle) => puzzle.mode === "cover");
  const isResult = state.outcome !== "idle";

  // Only one of the two plays is requested at a time.
  const play = useDailyPlay(isResult ? undefined : coverPuzzle?.id);
  const resultPlay = useDailyPlay(
    isResult ? state.lastFinished?.puzzleId : undefined,
  );
  // The answer of a finished Daily may be a mode other than Cover: its meta
  // line (year · genres) comes from the game itself.
  const answerId = resultPlay.data?.answer?.id;
  const answerGames = useGames(
    { gameIds: answerId ? [answerId] : [], relations: { genres: true } },
    false,
    "off",
  );

  if (todayQuery.isError) return null;
  if (todayQuery.isLoading || !todayQuery.data) {
    return <CardSkeleton layout={layout} />;
  }

  const mobile = layout === "mobile";

  if (isResult) {
    const result = resultPlay.data;
    if (!result) return <CardSkeleton layout={layout} />;

    const answer = result.answer;
    const details = answerGames.data?.[0];
    const genres = details?.genres?.map((genre) => genre.name) ?? [];
    const meta = [answer?.year, genres[0], genres[1]]
      .filter(Boolean)
      .join(" · ");
    const tokens = result.hints.imageTokens;
    const coverSrc =
      (answer?.coverUrl
        ? getSafeSizedImageUrl(answer.coverUrl, ImageSize.COVER_BIG_2X)
        : undefined) ??
      (tokens.length > 0
        ? getDailyImageUrl(tokens[tokens.length - 1])
        : undefined);
    const won = result.status === "won";
    const week = buildStreakWeek(today);
    const day = Math.max(state.day, 1);

    // Next mode not finished today, after this one (wrapping around).
    const finishedIds = new Set(
      results
        .filter(
          ({ date, status }) => date === today && status !== "in_progress",
        )
        .map(({ puzzleId }) => puzzleId),
    );
    const currentIndex = puzzles.findIndex(
      (puzzle) => puzzle.mode === state.lastFinished?.mode,
    );
    const ordered = [
      ...puzzles.slice(currentIndex + 1),
      ...puzzles.slice(0, Math.max(currentIndex, 0)),
    ];
    const nextPuzzle = ordered.find((puzzle) => !finishedIds.has(puzzle.id));
    const modeName = (mode: DailyMode) => t(`daily.modes.${mode}.name`);

    const resultBlock = (
      <div
        className={cn(
          "flex min-w-0 flex-col items-start",
          mobile ? "flex-1 gap-1.5" : "w-full gap-2",
        )}
      >
        <div className={"flex items-center gap-1.5"}>
          {won ? (
            <IconCheck
              size={16}
              className={"shrink-0 text-status-success-text"}
              aria-hidden
            />
          ) : (
            <IconX size={16} className={"shrink-0 text-muted"} aria-hidden />
          )}
          <span
            className={cn(
              "text-[13px] font-semibold leading-[1.4]",
              won ? "text-status-success-text" : "text-muted",
            )}
          >
            {won
              ? t("daily.result.wonOf", {
                  attempts: result.attempts,
                  max: result.maxAttempts,
                })
              : t("home.v5.visitor.daily.lost")}
          </span>
        </div>
        <h3
          className={cn(
            "m-0 w-full font-bold leading-[1.2] text-foreground",
            mobile ? "text-[21px]" : "text-[26px]",
          )}
        >
          {answer?.name}
        </h3>
        {meta && (
          <p
            className={cn(
              "m-0 w-full leading-[1.4] text-muted",
              mobile ? "text-[13px]" : "text-[14px]",
            )}
          >
            {meta}
          </p>
        )}
      </div>
    );

    const sequence = (
      <div className={"flex w-full flex-col items-start gap-2.5"}>
        <span
          className={"text-[14px] font-semibold leading-[1.4] text-foreground"}
        >
          {t("home.v5.visitor.daily.streakDay", { count: day })}
        </span>
        <ol
          aria-label={t("home.v5.visitor.daily.weekLabel")}
          className={cn(
            "m-0 flex list-none items-center p-0",
            mobile ? "gap-2" : "gap-2.5",
          )}
        >
          {week.map(({ key, weekday, isToday }) => (
            <li
              key={key}
              className={cn(
                "flex size-[30px] items-center justify-center rounded-full",
                isToday
                  ? "bg-brand text-brand-filled-text"
                  : "border border-line bg-paper-8 text-[12px] font-medium leading-[1.4] text-muted",
              )}
            >
              {isToday ? (
                <IconFlame size={16} aria-hidden />
              ) : (
                t(`home.v5.visitor.daily.weekday.${weekday}`)
              )}
            </li>
          ))}
        </ol>
      </div>
    );

    const save = (
      <V5HeroAction
        variant={"primary"}
        href={signUpHref}
        absolute
        fullWidth={mobile}
        className={mobile ? undefined : "min-w-0 flex-1"}
      >
        {t("home.v5.visitor.daily.saveStreak")}
      </V5HeroAction>
    );

    const next = nextPuzzle && (
      <V5HeroAction
        variant={"neutral"}
        href={`/daily/${nextPuzzle.mode}`}
        fullWidth={mobile}
      >
        {t("home.v5.visitor.daily.next", { mode: modeName(nextPuzzle.mode) })}
      </V5HeroAction>
    );

    return (
      <Card layout={layout} state={won ? "won" : "lost"}>
        {mobile ? (
          <>
            <div className={"flex w-full items-center gap-4"}>
              <Cover src={coverSrc} layout={layout} />
              {resultBlock}
            </div>
            {sequence}
            {save}
            {next}
            <p
              className={
                "m-0 w-full text-center text-[12px] leading-[1.4] text-muted"
              }
            >
              {t("home.v5.visitor.daily.resultFootnote")}
            </p>
          </>
        ) : (
          <>
            <Cover src={coverSrc} layout={layout} />
            <div className={"flex min-w-0 flex-1 flex-col items-start gap-4"}>
              {resultBlock}
              {sequence}
              <div className={"flex w-full items-center gap-2.5"}>
                {save}
                {next}
              </div>
              <p className={"m-0 w-full text-[12px] leading-[1.4] text-muted"}>
                {t("home.v5.visitor.daily.resultFootnote")}
              </p>
            </div>
          </>
        )}
      </Card>
    );
  }

  // Playing state.
  const playData = play.data;
  if (!playData) return <CardSkeleton layout={layout} />;

  const tokens = playData.hints.imageTokens;
  const coverSrc =
    tokens.length > 0 ? getDailyImageUrl(tokens[tokens.length - 1]) : undefined;
  const remaining = Math.max(playData.maxAttempts - playData.attempts, 0);
  const guessedIds = playData.feedback.map((feedback) => feedback.gameId);

  const questionBlock = (
    <div
      className={cn(
        "flex min-w-0 flex-col items-start",
        mobile ? "flex-1 gap-1.5" : "w-full gap-2",
      )}
    >
      <span className={"text-[13px] font-medium leading-[1.4] text-muted"}>
        {t("home.v5.visitor.daily.eyebrow", {
          number: playData.number,
          mode: t(`daily.modes.${playData.mode}.name`),
        })}
      </span>
      <h3
        className={cn(
          "m-0 w-full font-bold leading-[1.2] text-foreground",
          mobile ? "text-[21px]" : "text-[26px]",
        )}
      >
        {t("home.v5.visitor.daily.question")}
      </h3>
      <p
        className={cn(
          "m-0 w-full leading-[1.4] text-muted",
          mobile ? "text-[13px]" : "text-[14px]",
        )}
      >
        {t("home.v5.visitor.daily.hint")}
      </p>
      <div className={"flex flex-wrap items-center gap-1"}>
        <span className={"flex items-center gap-1"} aria-hidden>
          {Array.from({ length: playData.maxAttempts }, (_, index) =>
            index < remaining ? (
              <IconHeartFilled
                key={index}
                size={16}
                className={"text-brand-5"}
              />
            ) : (
              <IconHeart key={index} size={16} className={"text-muted"} />
            ),
          )}
        </span>
        <span
          className={
            "text-[13px] font-medium leading-[1.4] whitespace-nowrap text-foreground"
          }
        >
          {t(
            remaining === 1
              ? "home.v5.visitor.daily.livesOne"
              : "home.v5.visitor.daily.lives",
            { count: remaining },
          )}
        </span>
      </div>
    </div>
  );

  const guess = (
    <HomeV5DailyGuess
      guessedIds={guessedIds}
      onGuess={play.guess}
      submitting={play.isSubmitting}
    />
  );

  const footnote = (
    <p
      className={"m-0 w-full text-center text-[12px] leading-[1.4] text-muted"}
    >
      {t("home.v5.visitor.daily.playingFootnote")}
    </p>
  );

  return (
    <Card layout={layout} state={"playing"}>
      {mobile ? (
        <>
          <div className={"flex w-full items-center gap-4"}>
            <Cover src={coverSrc} layout={layout} />
            {questionBlock}
          </div>
          <div className={"flex w-full flex-col gap-4"}>
            {guess}
            {footnote}
          </div>
        </>
      ) : (
        <>
          <Cover src={coverSrc} layout={layout} />
          <div className={"flex min-w-0 flex-1 flex-col items-start gap-4"}>
            {questionBlock}
            <div className={"w-full"}>{guess}</div>
            {footnote}
          </div>
        </>
      )}
    </Card>
  );
}
