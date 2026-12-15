import { useAwardsResults } from "#@/components/awards/hooks/useAwardsResults";
import { useAwardsScoreboard } from "#@/components/awards/hooks/useAwardsScoreboard";
import { findGlobalGOTYCategory } from "#@/components/awards/util/goty";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import {
  formatNumber,
  formatPercentage,
  formatPlaytimeHours,
  formatUtcDate,
  useFormatLocale,
} from "#@/components/events/util/format";
import { getAwardsScreenHref } from "#@/components/events/util/seasonEvents";
import { useSeasonEvents } from "#@/components/events/hooks/useSeasonEvents";
import { useGames } from "#@/components/game/hooks/useGames";
import { useRecap } from "#@/components/recap/hooks/useRecap";
import { getRecapPlayedGamesCount } from "#@/components/recap/year/util/recapYear";
import { cn, Link } from "#@/util";
import { useTranslation } from "@repo/locales";
import type { Game } from "@repo/wrapper/server";
import type { ReactNode } from "react";
import {
  type AwardsArtPhase,
  AwardsEventArt,
  useAwardsEventArtGames,
} from "./AwardsEventArt";
import {
  EventCardBallotProgress,
  EventCardButton,
  EventCardContent,
  type EventCardContentProps,
  EventCardDeadline,
  EventCardShell,
} from "./EventCardParts";
import { EventPhaseTimeline } from "./EventPhaseTimeline";
import { RecapLiveArt } from "./RecapLiveArt";

/**
 * The five Home card variants of frame `5444:2410` (spec: Card do Awards por
 * fase / Card da Retrospectiva por fase). The Awards variants only exist in the
 * phases in which there is something to do; the Retrospectiva variants need an
 * entry, which the season rules already gate by session and created Recap.
 */
export type EventCardKind =
  | "awards-nominations"
  | "awards-voting"
  | "awards-results"
  | "recap-live"
  | "recap-closed";

/** Wide (one card), Half (two cards) and the mobile carousel card. */
export type EventCardLayout = "wide" | "half" | "mobile";

export interface EventCardProps {
  kind: EventCardKind;
  layout?: EventCardLayout;
}

const DAY_IN_MS = 86_400_000;

const AWARDS_ART_PHASE: Partial<Record<EventCardKind, AwardsArtPhase>> = {
  "awards-nominations": "nominations",
  "awards-voting": "voting",
  "awards-results": "results",
};

function isRecapKind(kind: EventCardKind): boolean {
  return kind === "recap-live" || kind === "recap-closed";
}

/**
 * One event card of the Home. It owns the data reads of its own variant so the
 * section only decides which cards exist and their layout:
 * - Awards voting reads nothing extra (the season hook already read the ballot
 *   and the categories);
 * - Awards results reads the public results and, with a session, the scoreboard;
 * - Retrospectiva reads the Recap only for the signed-in owner, after the
 *   status reported `isRecapCreated` (the season hook gates the entry).
 */
export function EventCard({ kind, layout = "wide" }: EventCardProps) {
  const { t } = useTranslation();
  const locale = useFormatLocale();
  const redirectToAuth = useRedirectToAuth();
  const season = useSeasonEvents();
  const isVisitor = !season.userId;
  const isRecap = isRecapKind(kind);
  const awardsEvent = season.awardsEvent;

  const resultsQuery = useAwardsResults(
    kind === "awards-results" ? awardsEvent?.id : undefined,
  );
  const scoreboardQuery = useAwardsScoreboard(
    kind === "awards-results" ? awardsEvent?.id : undefined,
    kind === "awards-results" ? season.userId : undefined,
  );
  const recapQuery = useRecap(
    isRecap && season.userId ? season.userId : undefined,
    isRecap && season.recapEntry ? season.recapEntry.year : undefined,
    { enabled: isRecap && !!season.userId && !!season.recapEntry },
  );

  const now = new Date();

  const deadlineLabel = (
    deadline: string | null | undefined,
  ): string | null => {
    if (!deadline) {
      return null;
    }

    const remaining = new Date(deadline).getTime() - now.getTime();
    if (!Number.isFinite(remaining) || remaining <= 0) {
      return null;
    }

    if (remaining <= DAY_IN_MS) {
      return t("events.card.awards.endsTomorrow");
    }

    return t("events.card.awards.endsInDays", {
      days: Math.ceil(remaining / DAY_IN_MS),
    });
  };

  const ballot = season.awardsBallot;
  const categories = season.awardsCategories ?? [];
  const gotyCategory = findGlobalGOTYCategory(categories);
  const gotyBallotCategory =
    gotyCategory && ballot
      ? (ballot.categories.find(
          (category) => category.id === gotyCategory.id,
        ) ?? null)
      : null;

  const categoriesTotal = ballot?.categoriesTotal || categories.length || 0;
  const categoriesVoted = ballot?.categoriesVoted ?? 0;
  const missingCategories = ballot
    ? Math.max(categoriesTotal - categoriesVoted, 0)
    : null;

  const results = resultsQuery.data;
  const gotyResult = results?.find((result) => result.category?.isGOTY) ?? null;
  const winner =
    gotyResult?.winners.find((candidate) => candidate.position === 1) ?? null;
  const scoreboard = scoreboardQuery.data ?? null;

  const recap = recapQuery.data;
  const topGame = recap?.topGames?.[0] ?? null;
  const recapYear = season.recapEntry?.year ?? season.recapYear;
  const recapHref =
    season.recapHref && recapYear
      ? season.recapHref
      : season.userId && recapYear
        ? `/recap/${recapYear}/${season.userId}`
        : "/wrapped";
  const storiesHref = `${recapHref}/stories`;

  const gotyVoteGameId = gotyBallotCategory?.voteGameId ?? null;
  const orderedResults = [...(results ?? [])].sort(
    (a, b) => (a.category?.order ?? 0) - (b.category?.order ?? 0),
  );
  const awardsArtPhase = AWARDS_ART_PHASE[kind] ?? "nominations";
  const awardsArtGames = useAwardsEventArtGames({
    phase: awardsArtPhase,
    layout,
    eventId: isRecap ? undefined : awardsEvent?.id,
    centerGameId:
      kind === "awards-voting"
        ? gotyVoteGameId
        : kind === "awards-results"
          ? (winner?.gameId ?? null)
          : null,
    // The ballot only exists with a session; the public GOTY suggestions keep
    // the voting art filled for visitors.
    candidateGameIds:
      kind === "awards-voting"
        ? [
            ...(gotyBallotCategory?.nominees.map((nominee) => nominee.gameId) ??
              []),
            ...(gotyCategory?.suggestions.map(
              (suggestion) => suggestion.gameId,
            ) ?? []),
          ]
        : kind === "awards-results"
          ? orderedResults.flatMap((result) =>
              [...result.winners]
                .sort((a, b) => a.position - b.position)
                .map((candidate) => candidate.gameId),
            )
          : [],
  });

  // Names of the Retrospectiva's top game (the description) and of the
  // winner when the results did not embed it.
  const namedGameIds = Array.from(
    new Set(
      [
        isRecap ? topGame?.gameId : undefined,
        kind === "awards-results" && !winner?.game ? winner?.gameId : undefined,
      ].filter((id): id is number => typeof id === "number"),
    ),
  );
  const gamesQuery = useGames(
    {
      gameIds: namedGameIds.length > 0 ? namedGameIds : undefined,
    },
    false,
    "off",
  );
  const gamesById = new Map<number, Game>(
    (gamesQuery.data ?? []).map((game) => [game.id, game]),
  );

  const hours = formatPlaytimeHours(recap?.totalPlaytimeSeconds, locale);
  const gamesCount = formatNumber(
    recap ? getRecapPlayedGamesCount(recap) : undefined,
    locale,
  );
  const finishedCount = formatNumber(recap?.totalFinishedGames, locale);
  const topGameShare = formatPercentage(topGame?.share, locale);
  const topGameName = topGame
    ? (gamesById.get(topGame.gameId)?.name ?? null)
    : null;

  const winnerName = winner
    ? (winner.game?.name ?? gamesById.get(winner.gameId)?.name ?? null)
    : null;

  const isHalf = layout === "half";
  const isMobile = layout === "mobile";
  const longDate = (value: string | Date | null | undefined) =>
    formatUtcDate(value, locale, { day: "numeric", month: "long" }) ?? "";

  const button = (
    label: ReactNode,
    options: {
      href?: string;
      onClick?: () => void;
      tone?: "primary" | "secondary";
    },
  ) => {
    const node = (
      <EventCardButton
        tone={options.tone}
        fullWidth={isMobile}
        onClick={options.onClick}
      >
        {label}
      </EventCardButton>
    );

    return options.href ? (
      <Link href={options.href} className={cn(isMobile && "block w-full")}>
        {node}
      </Link>
    ) : (
      node
    );
  };

  const renderCard = (
    content: EventCardContentProps,
    art: ReactNode,
    band: "brand" | "raised" = "brand",
  ) => (
    <EventCardShell kind={kind} layout={layout} art={art} band={band}>
      <EventCardContent {...content} />
    </EventCardShell>
  );

  const awardsEyebrow = (phase: AwardsArtPhase) => {
    const year = awardsEvent?.year;
    if (isHalf) {
      return t("events.card.awards.eyebrow", { year });
    }
    if (phase === "results") {
      return t("events.card.awards.eyebrowResults", { year });
    }
    if (phase === "voting") {
      return isMobile
        ? t("events.card.awards.eyebrowVoting", { year })
        : t("events.card.awards.eyebrowVotingOpen", { year });
    }
    return isMobile
      ? t("events.card.awards.eyebrowNominations", { year })
      : t("events.card.awards.eyebrowNominationsOpen", { year });
  };

  /** Awards art, anchored to the left edge of the 300 px mobile art frame. */
  const awardsArt = (phase: AwardsArtPhase, voted = false) => {
    const art = (
      <AwardsEventArt
        layout={layout}
        phase={phase}
        centerGame={awardsArtGames.centerGame}
        sideGames={awardsArtGames.sideGames}
        voted={voted}
      />
    );

    // The mobile `arte` frame of the card is 300×176, anchored to the band's
    // left edge (a single full-width card keeps the art at its designed size).
    return isMobile ? (
      <div className={"absolute left-0 top-0"}>{art}</div>
    ) : (
      art
    );
  };

  if (kind === "awards-nominations") {
    if (!awardsEvent) {
      return null;
    }

    const href =
      season.awardsEntry?.href ??
      getAwardsScreenHref(awardsEvent.year, awardsEvent.phase);
    const chip = deadlineLabel(awardsEvent.nominationEndDate);

    return renderCard(
      {
        layout,
        eyebrow: awardsEyebrow("nominations"),
        chip: chip ? <EventCardDeadline>{chip}</EventCardDeadline> : null,
        headline: t("events.card.awards.nominationsHeadline"),
        description: t("events.card.awards.nominationsDescription", {
          date: longDate(awardsEvent.votingStartDate),
        }),
        details: isMobile ? null : (
          <EventPhaseTimeline
            nominationStartDate={awardsEvent.nominationStartDate}
            nominationEndDate={awardsEvent.nominationEndDate}
            votingStartDate={awardsEvent.votingStartDate}
            votingEndDate={awardsEvent.votingEndDate}
            resultsDate={awardsEvent.resultsDate}
            active={"nominations"}
            inline={layout === "wide"}
          />
        ),
        primary: isVisitor
          ? button(t("events.card.awards.visitorNominationsAction"), {
              onClick: () => void redirectToAuth(),
            })
          : button(t("events.card.awards.nominationsPrimary"), { href }),
        secondary: isVisitor
          ? undefined
          : button(t("events.card.awards.nominationsSecondary"), {
              href,
              tone: "secondary",
            }),
        note: t("events.card.awards.participationReward"),
      },
      awardsArt("nominations"),
    );
  }

  if (kind === "awards-voting") {
    if (!awardsEvent) {
      return null;
    }

    const href =
      season.awardsEntry?.href ??
      getAwardsScreenHref(awardsEvent.year, awardsEvent.phase);
    const chip = deadlineLabel(awardsEvent.votingEndDate);
    const progressValue =
      categoriesTotal > 0
        ? Math.min(100, (categoriesVoted / categoriesTotal) * 100)
        : 0;
    // V5: an empty ballot starts with "Votar agora" (`w3-acontecendo`), a
    // started one keeps "Continuar votando".
    const isEmptyBallot = ballot != null && categoriesVoted === 0;
    const votingClosesAt = longDate(awardsEvent.votingEndDate) || null;

    return renderCard(
      {
        layout,
        eyebrow: awardsEyebrow("voting"),
        chip: chip ? <EventCardDeadline>{chip}</EventCardDeadline> : null,
        headline: isVisitor
          ? t("events.card.awards.visitorVotingHeadline")
          : missingCategories == null
            ? undefined
            : missingCategories === 1
              ? t("events.card.awards.votingHeadlineSingle")
              : t("events.card.awards.votingHeadline", {
                  count: missingCategories,
                }),
        description: isVisitor
          ? t("events.card.awards.visitorVotingDescription")
          : [
              gotyBallotCategory
                ? `${t("events.card.awards.votingGoty", {
                    played: gotyBallotCategory.playedNomineesCount,
                    total: gotyBallotCategory.nominees.length,
                  })}.`
                : null,
              // V5 copy: "…  A votação fecha em 20 de dezembro."
              votingClosesAt
                ? t("events.card.awards.votingClosing", {
                    date: votingClosesAt,
                  })
                : null,
            ]
              .filter(Boolean)
              .join(" ") || undefined,
        details:
          !isVisitor && ballot ? (
            <EventCardBallotProgress
              voted={categoriesVoted}
              total={categoriesTotal}
              value={progressValue}
            />
          ) : null,
        primary: isVisitor
          ? button(t("events.card.awards.visitorVotingAction"), {
              onClick: () => void redirectToAuth(),
            })
          : button(
              isEmptyBallot
                ? t("events.card.awards.votingStart")
                : t("events.card.awards.votingPrimary"),
              { href },
            ),
        secondary: isVisitor
          ? undefined
          : button(t("events.card.awards.votingSecondary"), {
              href,
              tone: "secondary",
            }),
        note: t("events.card.awards.participationReward"),
      },
      awardsArt("voting", gotyVoteGameId != null),
    );
  }

  if (kind === "awards-results") {
    if (!awardsEvent) {
      return null;
    }

    const href =
      season.awardsEntry?.href ??
      getAwardsScreenHref(awardsEvent.year, awardsEvent.phase);
    const votes = formatNumber(gotyResult?.totalVotesCount, locale);
    const categoriesCount = formatNumber(awardsEvent.categoriesCount, locale);
    const votesLine =
      votes && categoriesCount
        ? t("events.card.awards.resultsVotes", {
            votes,
            categories: categoriesCount,
          })
        : null;
    const scoreLine =
      !isVisitor && scoreboard
        ? `${t("events.card.awards.resultsScore", {
            hits: scoreboard.totals.hits,
            scorable: scoreboard.totals.scorable,
          })}.`
        : null;

    return renderCard(
      {
        layout,
        live: false,
        eyebrow: awardsEyebrow("results"),
        headline: winnerName
          ? t("events.card.awards.resultsWinner", { game: winnerName })
          : t("events.card.awards.resultsTitle", { year: awardsEvent.year }),
        description:
          [votesLine, scoreLine].filter(Boolean).join(" ") || undefined,
        primary: button(t("events.card.awards.resultsPrimary"), { href }),
        secondary: !isVisitor
          ? button(t("events.card.awards.resultsShare"), {
              href,
              tone: "secondary",
            })
          : undefined,
      },
      awardsArt("results"),
    );
  }

  if (!recapYear) {
    return null;
  }

  const recapEyebrow = t("events.card.recap.eyebrow", { year: recapYear });
  // V5 wide closed card (`s08-event-card-wide-recap-closed`): "Sua
  // Retrospectiva 2026" instead of the plain event name.
  const closedEyebrow = t("events.card.recap.closedEyebrow", {
    year: recapYear,
  });
  /** Full art frame (Wide/Half), or the 260×136 art inside the mobile band. */
  const recapArtFrame = (stats: ReactNode) =>
    isMobile ? (
      <div className={"absolute left-5 top-5 h-[136px] w-[260px]"}>{stats}</div>
    ) : (
      stats
    );
  const recapStats = (caption: string | null, live: boolean) =>
    recapArtFrame(
      <RecapLiveArt
        layout={layout}
        hours={hours}
        caption={caption}
        monthlyPlaytimeSeconds={recap?.calendar?.monthlyPlaytimeSeconds}
        year={live ? recapYear : null}
      />,
    );
  // V5 visitor teaser: "? h", the teaser caption and the faded decorative
  // strip, with no data read and nothing announced to screen readers.
  const visitorRecapStats = recapArtFrame(
    <RecapLiveArt
      layout={layout}
      hours={"?"}
      caption={t("events.card.recap.visitorStatsCaption")}
      monthlyPlaytimeSeconds={null}
      year={null}
      decorative
    />,
  );

  if (kind === "recap-live") {
    if (isVisitor) {
      return renderCard(
        {
          layout,
          eyebrow: recapEyebrow,
          headline: t("events.card.recap.visitorHeadline"),
          description: t("events.card.recap.visitorDescription"),
          primary: button(t("events.card.recap.visitorAction"), {
            onClick: () => void redirectToAuth(),
          }),
        },
        visitorRecapStats,
        "raised",
      );
    }

    const closesAt =
      season.recapWindow?.closesAt ??
      new Date(Date.UTC(recapYear, 11, 31)).toISOString();

    return renderCard(
      {
        layout,
        eyebrow: recapEyebrow,
        headline: t("events.card.recap.liveHeadline", { year: recapYear }),
        description:
          topGameName && topGameShare
            ? t("events.card.recap.liveDescription", {
                game: topGameName,
                share: topGameShare,
                date: longDate(closesAt),
              })
            : recap && recap.totalPlaytimeSeconds === 0
              ? t("events.card.recap.liveNoPlaytimeDescription", {
                  games: gamesCount,
                  finished: finishedCount,
                  date: longDate(closesAt),
                })
              : undefined,
        primary: button(t("events.card.recap.livePrimary"), {
          href: recapHref,
        }),
        secondary: !isHalf
          ? button(t("events.card.recap.liveShare"), {
              href: storiesHref,
              tone: "secondary",
            })
          : undefined,
      },
      recapStats(
        gamesCount
          ? t("events.card.recap.liveGames", { games: gamesCount })
          : null,
        true,
      ),
      "raised",
    );
  }

  return renderCard(
    {
      layout,
      live: false,
      eyebrow: closedEyebrow,
      headline: t("events.card.recap.closedHeadline", { year: recapYear }),
      description:
        hours && gamesCount && finishedCount
          ? t("events.card.recap.closedSummary", {
              hours,
              games: gamesCount,
              finished: finishedCount,
            })
          : undefined,
      primary: button(t("events.card.recap.closedPrimary"), {
        href: storiesHref,
      }),
      secondary: !isHalf
        ? button(t("events.card.recap.closedDownload"), {
            href: `${storiesHref}?story=5`,
            tone: "secondary",
          })
        : undefined,
    },
    recapStats(
      gamesCount
        ? t("events.card.recap.closedGames", {
            games: gamesCount,
            year: recapYear,
          })
        : null,
      false,
    ),
    "raised",
  );
}
