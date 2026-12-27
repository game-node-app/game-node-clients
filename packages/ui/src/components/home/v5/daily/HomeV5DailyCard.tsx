import { useEffect, useState } from "react";
import { Skeleton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { IconCheck, IconClock, IconFlame, IconX } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useAuthPath } from "#@/context";
import { useShareText } from "#@/context/UIProvider";
import { useDailyLocalResults } from "#@/components/daily/hooks/useDailyLocalResults";
import { useDailyResults } from "#@/components/daily/hooks/useDailyResults";
import { useDailyTodayResults } from "#@/components/daily/hooks/useDailyTodayResults";
import { useDailyRanking } from "#@/components/daily/ranking/useDailyRanking";
import { useDailyRemaining } from "#@/components/daily/ranking/useDailyRemaining";
import { DailyHowToPlayModal } from "#@/components/daily/view/DailyHowToPlayModal";
import { computeDailyPlayStreak } from "#@/components/daily/util/computeDailyStats";
import {
  DAILY_MODE_ICONS,
  type DailyMode,
} from "#@/components/daily/util/dailyModes";
import {
  buildDailyShareText,
  DAILY_SHARE_URL,
} from "#@/components/daily/util/buildDailyShareText";
import { dailyLocalResults } from "#@/components/daily/util/toDailyLocalResult";
import { formatDailyTime } from "#@/components/daily/util/wordSearchTime";
import { cn } from "#@/util/cn";
import { createErrorNotification } from "#@/util/createErrorNotification";
import { Link } from "#@/util/link";
import {
  buildDailyCardModel,
  formatDailyCardRemaining,
  type DailyCardModeTile,
  type DailyCardState,
} from "./dailyCardModel";

const NOW_TICK_MS = 30_000;

/** Same 30s tick as the countdown, kept local to evaluate the 3h risk window. */
function useCardNow() {
  const [now, setNow] = useState<number>();

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- first render must match SSR, then ticks with the countdown
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), NOW_TICK_MS);
    return () => clearInterval(interval);
  }, []);

  return now;
}

export interface HomeV5DailyCardProps {
  layout: "web" | "mobile";
}

const MODE_TILE_LABEL: Record<
  DailyMode,
  | "home.v5.daily.modes.cover"
  | "home.v5.daily.modes.artwork"
  | "home.v5.daily.modes.keywords"
  | "home.v5.daily.modes.specs"
  | "home.v5.daily.modes.word-search"
> = {
  cover: "home.v5.daily.modes.cover",
  artwork: "home.v5.daily.modes.artwork",
  keywords: "home.v5.daily.modes.keywords",
  specs: "home.v5.daily.modes.specs",
  "word-search": "home.v5.daily.modes.word-search",
};

const VISITOR_WON_LABEL: Record<
  DailyMode,
  | "home.v5.daily.visitor.won.cover"
  | "home.v5.daily.visitor.won.artwork"
  | "home.v5.daily.visitor.won.keywords"
  | "home.v5.daily.visitor.won.specs"
  | "home.v5.daily.visitor.won.word-search"
> = {
  cover: "home.v5.daily.visitor.won.cover",
  artwork: "home.v5.daily.visitor.won.artwork",
  keywords: "home.v5.daily.visitor.won.keywords",
  specs: "home.v5.daily.visitor.won.specs",
  "word-search": "home.v5.daily.visitor.won.word-search",
};

const TIME_LABEL_KEY: Record<
  DailyCardState,
  "daily.weekly.endsIn" | "daily.nextPuzzleIn" | "home.v5.daily.time.endsSoon"
> = {
  aJogar: "daily.weekly.endsIn",
  emAndamento: "daily.weekly.endsIn",
  sequenciaEmRisco: "home.v5.daily.time.endsSoon",
  concluido: "daily.nextPuzzleIn",
  visitanteJogou: "daily.weekly.endsIn",
};

const HomeV5DailyCard = ({ layout }: HomeV5DailyCardProps) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const signedIn = !!userId;
  const authPath = useAuthPath();
  const shareText = useShareText();
  const [howToPlayOpened, howToPlay] = useDisclosure(false);

  const { todayQuery, entries } = useDailyTodayResults();
  const resultsQuery = useDailyResults();
  const [local] = useDailyLocalResults();
  const rankingQuery = useDailyRanking({ period: "week", limit: 3 });
  const remainingTime = useDailyRemaining(todayQuery.data?.nextResetAt);
  const now = useCardNow();

  const widthClass = layout === "web" ? "w-full lg:w-[336px]" : "w-full";

  if (todayQuery.isLoading || (signedIn && resultsQuery.isLoading)) {
    return <Skeleton height={372} radius={12} className={widthClass} />;
  }

  if (todayQuery.isError || (signedIn && resultsQuery.isError)) {
    return null;
  }

  const today = todayQuery.data?.date;
  const streak = computeDailyPlayStreak(
    signedIn ? (resultsQuery.data?.data ?? []) : dailyLocalResults(local),
    today ?? "",
  );
  const nextResetAt = todayQuery.data?.nextResetAt;
  const remainingMs =
    nextResetAt && now != undefined ? Date.parse(nextResetAt) - now : undefined;

  const model = buildDailyCardModel({
    signedIn,
    entries: entries.map(({ puzzle, result }) => ({
      mode: puzzle.mode,
      maxAttempts: puzzle.maxAttempts,
      result,
    })),
    streak,
    remainingMs,
  });
  if (!model || entries.length === 0) return null;

  const number = entries[0]?.puzzle.number;
  const showStreak = model.streak >= 1;
  const streakLabel =
    model.streak === 1
      ? t("home.v5.daily.streak.one")
      : t("home.v5.daily.streak.other", { count: model.streak });

  const subtitle = (() => {
    switch (model.state) {
      case "emAndamento":
        return t(
          model.missingCount === 1
            ? "home.v5.daily.subtitle.missingOne"
            : "home.v5.daily.subtitle.missing",
          { count: model.missingCount },
        );
      case "concluido":
        return t("home.v5.daily.subtitle.concluded", {
          next: model.streak + 1,
        });
      case "visitanteJogou":
        return model.lastFinished?.won
          ? t(VISITOR_WON_LABEL[model.lastFinished.mode])
          : t("home.v5.daily.visitor.lost");
      case "sequenciaEmRisco":
      case "aJogar":
        return t("home.v5.daily.subtitle.aJogar");
    }
  })();

  const tileStatusLabel = (tile: DailyCardModeTile) => {
    const { status } = tile;
    switch (status.kind) {
      case "attempts":
        // Word search: a win's attempts are its seconds.
        if (tile.mode === "word-search" && tile.result?.status === "won")
          return formatDailyTime(status.attempts);
        return t("home.v5.daily.modeProgress", {
          attempts: status.attempts,
          max: status.maxAttempts,
        });
      case "now":
        return t("home.v5.daily.status.now");
      case "toPlay":
        return t("daily.stepper.toPlay");
      case "lives":
        if (tile.mode === "word-search")
          return t("daily.hub.levels");
        return status.maxAttempts === 1
          ? t("home.v5.daily.status.livesOne", {
              count: status.maxAttempts,
            })
          : t("home.v5.daily.status.lives", {
              count: status.maxAttempts,
            });
    }
  };

  const authHref = `${authPath}?redirectTo=${encodeURIComponent("/home")}`;
  const currentMode = model.currentMode ?? "cover";
  const cta = (() => {
    switch (model.state) {
      case "concluido":
        return {
          kind: "button" as const,
          label: t("home.v5.daily.cta.share"),
          neutral: true,
        };
      case "visitanteJogou":
        return {
          kind: "link" as const,
          href: authHref,
          label: t("home.v5.daily.cta.saveStreak"),
          neutral: false,
        };
      case "emAndamento":
        return {
          kind: "link" as const,
          href: `/daily/${currentMode}`,
          label: t("home.v5.daily.cta.continue", {
            mode: t(`daily.modes.${currentMode}.name`),
          }),
          neutral: false,
        };
      case "sequenciaEmRisco":
        return {
          kind: "link" as const,
          href: `/daily/${currentMode}`,
          label: t("home.v5.daily.cta.playNow"),
          neutral: false,
        };
      case "aJogar":
        return {
          kind: "link" as const,
          href: "/daily",
          label: t("home.v5.daily.cta.play"),
          neutral: false,
        };
    }
  })();

  const ctaClass = cn(
    "flex h-[44px] w-full items-center justify-center rounded-lg border-0 px-4 text-[14px] font-semibold leading-[1.4] whitespace-nowrap no-underline",
    cta.neutral
      ? "cursor-pointer bg-foreground/[0.12] text-foreground"
      : "cursor-pointer bg-brand-5 text-on-brand",
  );

  const timeLabel = formatDailyCardRemaining(remainingTime);
  const doneCount = model.modes.filter(
    (tile) =>
      tile.presentation === "solved" || tile.presentation === "failed",
  ).length;
  const footerLinkClass =
    "whitespace-nowrap text-[12px] font-medium leading-[1.4] text-foreground no-underline";

  const shareResult = async () => {
    const shareEntries = entries.map(({ puzzle, result }) => {
      const attempts = result?.attempts ?? 0;
      const solved = result?.status === "won";
      const timed = puzzle.mode === "word-search";
      return {
        modeLabel: t(`daily.modes.${puzzle.mode}.name`),
        number: puzzle.number,
        maxAttempts: puzzle.maxAttempts,
        results: Array.from({ length: timed ? 0 : attempts }, () =>
          solved ? "correct" : "wrong",
        ),
        seconds: timed && solved ? attempts : undefined,
      };
    });
    const text = buildDailyShareText(shareEntries, DAILY_SHARE_URL);
    try {
      return await shareText(text);
    } catch {
      // Sharing isn't available here; fall back to the clipboard.
    }
    try {
      await navigator.clipboard.writeText(text);
      notifications.show({ message: t("daily.share.copied") });
    } catch (error) {
      createErrorNotification(error as Error);
    }
  };

  const viewerPosition = rankingQuery.data?.viewer?.position;

  const footerRight = (() => {
    switch (model.state) {
      case "aJogar":
        return (
          <button
            type="button"
            onClick={howToPlay.open}
            className={cn(
              footerLinkClass,
              "cursor-pointer border-0 bg-transparent p-0",
            )}
          >
            {t("home.v5.daily.footer.howToPlay")}
          </button>
        );
      case "emAndamento":
      case "sequenciaEmRisco":
        return (
          <Link href={"/daily/ranking"} className={footerLinkClass}>
            {t("home.v5.daily.footer.ranking")}
          </Link>
        );
      case "concluido":
        return (
          <Link href={"/daily/ranking"} className={footerLinkClass}>
            {viewerPosition != undefined
              ? t("home.v5.daily.footer.weekPosition", {
                  position: viewerPosition,
                })
              : t("home.v5.daily.footer.ranking")}
          </Link>
        );
      case "visitanteJogou":
        if (model.nextUnfinishedMode) {
          return (
            <Link
              href={`/daily/${model.nextUnfinishedMode}`}
              className={footerLinkClass}
            >
              {t("home.v5.daily.footer.playNext", {
                mode: t(`daily.modes.${model.nextUnfinishedMode}.name`),
              })}
            </Link>
          );
        }
        return (
          <Link href={"/daily/ranking"} className={footerLinkClass}>
            {t("home.v5.daily.footer.ranking")}
          </Link>
        );
    }
  })();

  return (
    <>
      <div
        className={cn(
          "flex flex-col items-start gap-[14px] rounded-xl border border-solid border-line bg-paper-1 p-[18px]",
          widthClass,
        )}
      >
        <div className="flex w-full items-center justify-between gap-2 overflow-hidden">
          <div className="flex items-center gap-2 overflow-hidden leading-[1.4] whitespace-nowrap">
            <p className="shrink-0 text-[16px] font-semibold text-foreground">
              {t("home.v5.daily.title")}
            </p>
            {number != undefined && (
              <p className="shrink-0 text-[13px] text-subtle">#{number}</p>
            )}
          </div>
          {showStreak && (
            <div className="flex shrink-0 items-center gap-1">
              <IconFlame
                size={18}
                className="shrink-0 text-brand-5"
                aria-hidden
              />
              <p className="text-[14px] font-semibold leading-[1.4] whitespace-nowrap text-foreground">
                {streakLabel}
              </p>
            </div>
          )}
        </div>

        {model.state === "sequenciaEmRisco" ? (
          <div className="flex w-full items-center gap-2 rounded-lg bg-nav-accent-subtle px-3 py-2.5">
            <IconClock
              size={16}
              className="shrink-0 text-brand-1"
              aria-hidden
            />
            <p className="min-w-0 flex-1 text-[13px] font-medium leading-[1.4] text-brand-1">
              {t(
                model.streak === 1
                  ? "home.v5.daily.risk.warningOne"
                  : "home.v5.daily.risk.warning",
                { count: model.streak },
              )}
            </p>
          </div>
        ) : (
          <p className="w-full text-[13px] leading-[1.4] text-subtle">
            {subtitle}
          </p>
        )}

        <div className="flex w-full flex-col gap-1.5">
          <div className="flex w-full gap-1" aria-hidden>
            {model.modes.map((tile) => (
              <span
                key={tile.mode}
                className={cn(
                  "h-1 flex-1 rounded-full",
                  tile.presentation === "solved"
                    ? "bg-status-success-text"
                    : tile.presentation === "failed"
                      ? "bg-foreground/[0.4]"
                      : "bg-foreground/[0.12]",
                )}
              />
            ))}
          </div>
          <p className="text-[12px] leading-[1.4] text-subtle">
            {t("home.v5.daily.progress", {
              done: doneCount,
              total: model.modes.length,
            })}
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 [&>*:last-child:nth-child(odd)]:col-span-2">
          {model.modes.map((tile) => {
            const ModeIcon = DAILY_MODE_ICONS[tile.mode];
            const isSolved = tile.presentation === "solved";
            const isFailed = tile.presentation === "failed";
            const isCurrent = tile.presentation === "current";
            const TileIcon = isSolved
              ? IconCheck
              : isFailed
                ? IconX
                : ModeIcon;
            return (
              <Link
                key={tile.mode}
                href={`/daily/${tile.mode}`}
                className={cn(
                  "flex min-h-[56px] min-w-0 items-center gap-2.5 rounded-lg border border-solid p-2 no-underline transition-colors hover:bg-foreground/[0.08] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-solid",
                  isSolved
                    ? "border-transparent bg-status-success-text/[0.14]"
                    : isCurrent
                      ? "border-brand-5 bg-paper-8"
                      : "border-line bg-paper-8",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-md",
                    isSolved
                      ? "bg-status-success-text/[0.14] text-status-success-text"
                      : isCurrent
                        ? "bg-brand-5 text-on-brand"
                        : "bg-foreground/[0.08] text-foreground",
                  )}
                >
                  <TileIcon size={20} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[13px] font-semibold leading-[1.4] text-foreground">
                    {t(MODE_TILE_LABEL[tile.mode])}
                  </span>
                  <span
                    className={cn(
                      "truncate text-[12px] leading-[1.4]",
                      isSolved ? "text-status-success-text" : "text-subtle",
                    )}
                  >
                    {tileStatusLabel(tile)}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>

        {cta.kind === "button" ? (
          <button
            type="button"
            onClick={() => void shareResult()}
            className={ctaClass}
          >
            {cta.label}
          </button>
        ) : (
          <Link
            href={cta.href}
            absolute={cta.href === authHref}
            className={ctaClass}
          >
            {cta.label}
          </Link>
        )}

        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-[6px]">
            <IconClock size={14} className="shrink-0 text-subtle" aria-hidden />
            <p className="whitespace-nowrap text-[12px] leading-[1.4] text-subtle">
              {timeLabel
                ? t(TIME_LABEL_KEY[model.state], { time: timeLabel })
                : ""}
            </p>
          </div>
          {footerRight}
        </div>
      </div>
      <DailyHowToPlayModal opened={howToPlayOpened} onClose={howToPlay.close} />
    </>
  );
};

export { HomeV5DailyCard };
