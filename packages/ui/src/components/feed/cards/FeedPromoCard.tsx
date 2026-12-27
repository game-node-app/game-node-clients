import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@mantine/core";
import {
  IconCards,
  IconCheck,
  IconDeviceGamepad2,
  IconDownload,
  IconKey,
  IconLetterCase,
  IconListDetails,
  IconPalette,
  IconPhoto,
  IconSparkles,
  IconTrophy,
} from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import { DailyPuzzleDto, DailyService } from "@repo/wrapper/server";
import { useQuery } from "@tanstack/react-query";
import { AchievementBadge } from "#@/components/achievement/AchievementBadge";
import { useAchievementProgress } from "#@/components/achievement/hooks/useAchievementProgress";
import { useAchievementsV2 } from "#@/components/achievement/hooks/useAchievementsV2";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useAvailableConnections } from "#@/components/connections/hooks/useAvailableConnections";
import { useCardBackdrop } from "#@/components/daily/cards/useCardBackdrop";
import { useDailyCards } from "#@/components/daily/cards/useDailyCards";
import { DailyCardsTeaser } from "#@/components/daily/teasers/DailyCardsTeaser";
import { DailyWordSearchTeaser } from "#@/components/daily/teasers/DailyWordSearchTeaser";
import { useDailyTodayResults } from "#@/components/daily/hooks/useDailyTodayResults";
import { useGame } from "#@/components/game/hooks/useGame";
import { useGames } from "#@/components/game/hooks/useGames";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { DEFAULT_SEARCH_TRENDING_GAMES_DTO } from "#@/components/game/trending/TrendingGamesList";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { ImporterSourceIcon } from "#@/components/importer/view/ImporterSourceIcon";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { getRecapBackdropImages } from "#@/components/wrapped/card/recapBackdropImages";
import { useRecapSummary } from "#@/components/wrapped/hooks/useRecapSummary";
import { getRecapFigures } from "#@/components/wrapped/util/recapFigures";
import { cn, Link } from "#@/util";

export type FeedPromoFeature =
  | "cards"
  | "word-search"
  | "wrapped"
  | "daily"
  | "importer"
  | "feats";

const FEATURES: FeedPromoFeature[] = [
  "cards",
  "word-search",
  "wrapped",
  "daily",
  "importer",
  "feats",
];

/** Feed items before the first promo. */
const FIRST_PROMO_AFTER = 3;
/** Each gap between promos is this many items longer than the one before. */
const PROMO_GAP_STEP = 6;

/**
 * The promos in a new random order on every page load. Shuffled after mounting,
 * so the server and the first client render agree.
 */
export function useFeedPromoOrder() {
  const [order, setOrder] = useState(FEATURES);
  useEffect(() => {
    setOrder(
      FEATURES.map((feature) => ({ feature, key: Math.random() }))
        .sort((a, b) => a.key - b.key)
        .map(({ feature }) => feature),
    );
  }, []);
  return order;
}

/**
 * The promo to show under the feed item at `index`, if that slot has one.
 * They thin out as the reader scrolls: after items 3, 9, 21, 39, 63…
 */
export function getFeedPromoFeature(
  index: number,
  signedIn: boolean,
  order: FeedPromoFeature[] = FEATURES,
): FeedPromoFeature | null {
  // Achievements live on the viewer's own profile.
  const features = signedIn
    ? order
    : order.filter((feature) => feature !== "feats");
  let position = FIRST_PROMO_AFTER;
  let slot = 0;
  while (position < index + 1) {
    slot += 1;
    position += slot * PROMO_GAP_STEP;
  }
  return position === index + 1 ? features[slot % features.length]! : null;
}

interface PromoShellProps {
  feature: FeedPromoFeature;
  icon: ReactNode;
  eyebrow: string;
  className?: string;
  /** The promo's own art in place of a trending game's; `null` for none. */
  art?: string | null;
  children: ReactNode;
}

/**
 * A random official image of a trending game, the same one for as long as the card is mounted.
 * Never taken from today's daily puzzles, which it would spoil.
 */
function usePromoBackdrop() {
  const [[gameSeed, imageSeed]] = useState(() => [
    Math.random(),
    Math.random(),
  ]);
  const ids = (
    useTrendingGames(DEFAULT_SEARCH_TRENDING_GAMES_DTO).data?.items ?? []
  ).flatMap((item) =>
    typeof item.sourceId === "number" ? [item.sourceId] : [],
  );
  const game = useGame(ids[Math.floor(gameSeed! * ids.length)], {
    relations: { artworks: true, screenshots: true },
  }).data;
  const images = getRecapBackdropImages(game ?? undefined);

  return images[Math.floor(imageSeed! * images.length)]?.thumb;
}

/** Frame shared by the promos; each feature draws its own content. */
function PromoShell({
  feature,
  icon,
  eyebrow,
  className,
  art,
  children,
}: PromoShellProps) {
  const trending = usePromoBackdrop();
  const backdrop = art === undefined ? trending : art;

  return (
    <aside
      className={cn(
        "border-line bg-paper-2 relative isolate my-2 flex flex-col gap-3 overflow-hidden border p-4",
        className,
      )}
      data-slot={"feed-promo"}
      data-feature={feature}
    >
      {backdrop && (
        <span
          aria-hidden
          data-slot={"feed-promo-backdrop"}
          className={"pointer-events-none absolute inset-0 -z-10"}
        >
          <img
            src={backdrop}
            alt={""}
            loading={"lazy"}
            className={"h-full w-full object-cover"}
          />
          {/* The card's own surface over the art, so theme text stays readable. */}
          <span className={"bg-paper-2/70 absolute inset-0"} />
        </span>
      )}
      <span
        className={
          "inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--gn-brand-light-text)]"
        }
      >
        {icon}
        {eyebrow}
      </span>
      {children}
    </aside>
  );
}

function PromoAction({
  href,
  variant,
  children,
}: {
  href: string;
  variant?: "filled" | "light" | "default";
  children: ReactNode;
}) {
  return (
    <Link href={href} className={"block no-underline"}>
      <Button component={"span"} variant={variant} radius={"xl"} fullWidth>
        {children}
      </Button>
    </Link>
  );
}

const TITLE_CLASS = "text-foreground m-0 text-lg font-bold leading-snug";
const TEXT_CLASS = "text-muted m-0 text-sm";

/** The viewer's last 30 days as a big number and their three top games. */
function WrappedPromo() {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const summary = useRecapSummary("month").data;
  const topIds = summary?.topGames.slice(0, 3).map((top) => top.gameId) ?? [];
  const games = useGames(
    {
      gameIds: topIds.length > 0 ? topIds : undefined,
      relations: { cover: true },
    },
    false,
  ).data;
  const figures = summary ? getRecapFigures(summary) : undefined;
  const hasActivity = figures?.hasActivity ?? false;
  // Keep the ranking order, which the games request does not guarantee.
  const ranked = topIds.flatMap(
    (id) => games?.find((game) => game.id === id) ?? [],
  );

  return (
    <PromoShell
      feature={"wrapped"}
      icon={<IconSparkles size={14} aria-hidden />}
      eyebrow={t("feed.promo.wrapped.eyebrow")}
    >
      {hasActivity ? (
        <p className={"text-muted m-0 text-base font-semibold"}>
          <span
            className={
              "text-foreground block text-5xl font-black leading-none tabular-nums"
            }
          >
            {figures!.hours.toLocaleString(language)}h
          </span>
          {t("feed.promo.wrapped.played")}
        </p>
      ) : (
        <>
          <p className={TITLE_CLASS}>{t("feed.promo.wrapped.title")}</p>
          <p className={TEXT_CLASS}>{t("feed.promo.wrapped.description")}</p>
        </>
      )}
      {hasActivity && ranked.length > 0 && (
        <ol className={"m-0 grid list-none grid-cols-3 gap-2 p-0"}>
          {ranked.map((game, index) => (
            <li key={game.id} className={"relative min-w-0"}>
              <img
                src={getSizedImageUrl(game.cover?.url, ImageSize.COVER_BIG)}
                alt={game.name}
                loading={"lazy"}
                className={
                  "bg-paper-3 aspect-[3/4] w-full rounded-lg object-cover"
                }
              />
              <span
                className={
                  "bg-media-scrim/75 text-media media-ink absolute bottom-1.5 left-1.5 rounded-full px-2 text-lg font-black"
                }
              >
                {index + 1}
              </span>
            </li>
          ))}
        </ol>
      )}
      <PromoAction href={"/wrapped?period=month"}>
        {t("feed.promo.wrapped.action")}
      </PromoAction>
    </PromoShell>
  );
}

const DAILY_MODE_ICONS = {
  [DailyPuzzleDto.mode.COVER]: IconPhoto,
  [DailyPuzzleDto.mode.ARTWORK]: IconPalette,
  [DailyPuzzleDto.mode.KEYWORDS]: IconKey,
  [DailyPuzzleDto.mode.SPECS]: IconListDetails,
  [DailyPuzzleDto.mode.WORD_SEARCH]: IconLetterCase,
};

/** Followed players who already have a counted result today. */
function useFollowedDailyPlayers() {
  const userId = useUserId();
  const query = useQuery({
    queryKey: ["daily", "ranking", "promo", userId],
    queryFn: () =>
      DailyService.dailyControllerFindRankingV1(
        "today",
        undefined,
        "following",
        0,
        20,
      ),
    enabled: !!userId,
  });
  const rows = query.data?.data ?? [];
  const others = rows.filter((row) => row.userId !== userId);
  // The total counts the viewer too once they have played.
  const total =
    (query.data?.totalPlayers ?? 0) - (rows.length - others.length);
  return { players: others, total };
}

/** Today's four puzzles, with the followed players who already played. */
function DailyPromo() {
  const { t } = useTranslation();
  const { entries } = useDailyTodayResults();
  const { players, total } = useFollowedDailyPlayers();
  const finished = entries.filter(
    (entry) => entry.result && entry.result.status !== "in_progress",
  );
  const allDone = entries.length > 0 && finished.length === entries.length;
  const [first, second] = players;

  return (
    <PromoShell
      feature={"daily"}
      icon={<IconDeviceGamepad2 size={14} aria-hidden />}
      eyebrow={t("feed.promo.daily.eyebrow")}
    >
      <p className={TITLE_CLASS}>{t("feed.promo.daily.title")}</p>
      {entries.length > 0 && (
        <ul className={"m-0 grid list-none grid-cols-4 gap-2 p-0"}>
          {entries.map(({ puzzle, result }) => {
            const done = !!result && result.status !== "in_progress";
            const Icon = done ? IconCheck : DAILY_MODE_ICONS[puzzle.mode];
            return (
              <li key={puzzle.id} className={"min-w-0"}>
                <Link
                  href={`/daily/${puzzle.mode}`}
                  className={cn(
                    "border-line focus-visible:ring-focus flex flex-col items-center gap-1.5 rounded-lg border px-1 py-3 no-underline focus-visible:outline-none focus-visible:ring-2",
                    done
                      ? "bg-brand-tint text-[var(--gn-brand-light-text)]"
                      : "bg-paper-3 text-foreground",
                  )}
                >
                  <Icon size={24} aria-hidden />
                  <span className={"w-full truncate text-center text-xs"}>
                    {t(`daily.modes.${puzzle.mode}.name`)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {first ? (
        <div className={"flex items-center gap-2"}>
          <div className={"flex -space-x-2"}>
            {players.slice(0, 3).map((player) => (
              <UserAvatar
                key={player.userId}
                userId={player.userId}
                size={28}
                radius={"xl"}
                className={"ring-paper-2 ring-2"}
              />
            ))}
          </div>
          <p className={TEXT_CLASS}>
            {total > 2 && second
              ? t("feed.promo.daily.playedMany", {
                  first: first.username,
                  second: second.username,
                  extra: total - 2,
                })
              : second
                ? t("feed.promo.daily.playedTwo", {
                    first: first.username,
                    second: second.username,
                  })
                : t("feed.promo.daily.playedOne", { name: first.username })}
          </p>
        </div>
      ) : (
        <p className={TEXT_CLASS}>{t("feed.promo.daily.description")}</p>
      )}
      <PromoAction href={allDone ? "/daily/ranking" : "/daily"}>
        {allDone
          ? t("feed.promo.daily.ranking")
          : t("feed.promo.daily.action")}
      </PromoAction>
    </PromoShell>
  );
}

/** The platforms a library can come from, as a row of marks. */
function ImporterPromo() {
  const { t } = useTranslation();
  const sources = (useAvailableConnections().data ?? []).filter(
    (connection) => connection.isImporterViable,
  );

  return (
    <PromoShell
      feature={"importer"}
      icon={<IconDownload size={14} aria-hidden />}
      eyebrow={t("feed.promo.importer.eyebrow")}
      className={"items-center border-dashed text-center"}
    >
      {sources.length > 0 && (
        <ul
          className={"m-0 flex list-none flex-wrap justify-center gap-2 p-0"}
        >
          {sources.map((source) => (
            <li
              key={source.type}
              title={source.name}
              className={
                "bg-paper-3 text-foreground grid size-12 place-items-center rounded-full"
              }
            >
              <ImporterSourceIcon source={source.type} size={24} />
              <span className={"sr-only"}>{source.name}</span>
            </li>
          ))}
        </ul>
      )}
      <p className={TITLE_CLASS}>{t("feed.promo.importer.title")}</p>
      <p className={TEXT_CLASS}>{t("feed.promo.importer.description")}</p>
      <div className={"w-full"}>
        <PromoAction href={"/importer"} variant={"default"}>
          {t("feed.promo.importer.action")}
        </PromoAction>
      </div>
    </PromoShell>
  );
}

const BADGE_SLOTS = 5;

/** The viewer's badges, completed with locked ones still to earn. */
function FeatsPromo() {
  const { t } = useTranslation();
  const userId = useUserId();
  const catalog = useAchievementsV2(userId).data ?? [];
  const progress = useAchievementProgress(userId).data ?? [];
  const tierOf = (id: string) =>
    progress.find((item) => item.achievementId === id)?.tier ?? 0;
  const visible = catalog.filter(
    (achievement) => !achievement.isHidden || tierOf(achievement.id) > 0,
  );
  const unlocked = visible.filter((achievement) => tierOf(achievement.id) > 0);
  // Keep at least one locked badge on show, as the next goal.
  const shown = [
    ...unlocked.slice(0, BADGE_SLOTS - 1),
    ...visible.filter((achievement) => tierOf(achievement.id) === 0),
  ].slice(0, BADGE_SLOTS);

  return (
    <PromoShell
      feature={"feats"}
      icon={<IconTrophy size={14} aria-hidden />}
      eyebrow={t("feed.promo.feats.eyebrow")}
    >
      <p className={TITLE_CLASS}>
        {unlocked.length > 0
          ? t("feed.promo.feats.progress", {
              unlocked: unlocked.length,
              total: visible.length,
            })
          : t("feed.promo.feats.title")}
      </p>
      {unlocked.length > 0 && (
        <div
          className={"bg-paper-3 h-2 overflow-hidden rounded-full"}
          aria-hidden
        >
          <div
            className={"bg-brand h-full rounded-full"}
            style={{ width: `${(unlocked.length / visible.length) * 100}%` }}
          />
        </div>
      )}
      {shown.length > 0 && (
        <div className={"flex justify-between gap-2"}>
          {shown.map((achievement) => (
            <AchievementBadge
              key={achievement.id}
              icon={achievement.icon}
              tier={tierOf(achievement.id)}
              size={52}
            />
          ))}
        </div>
      )}
      <PromoAction href={`/feats/${userId}`} variant={"light"}>
        {t("feed.promo.feats.action")}
      </PromoAction>
    </PromoShell>
  );
}

/** Today's card question and hand; the slot stays empty without the game. */
function CardsPromo() {
  const { t } = useTranslation();
  const { data } = useDailyCards();
  const art = useCardBackdrop(data?.prompt.gameId);
  if (!data) return null;

  return (
    <PromoShell
      feature={"cards"}
      // The prompt's franchise or nothing: an unrelated game would mislead.
      art={art ?? null}
      icon={<IconCards size={14} aria-hidden />}
      eyebrow={t("daily.cards.title")}
    >
      <DailyCardsTeaser />
    </PromoShell>
  );
}

function WordSearchPromo() {
  const { t } = useTranslation();
  const { entries } = useDailyTodayResults();
  if (!entries.some(({ puzzle }) => puzzle.mode === "word-search")) return null;

  return (
    <PromoShell
      feature={"word-search"}
      icon={<IconLetterCase size={14} aria-hidden />}
      eyebrow={t("daily.modes.word-search.name")}
    >
      <DailyWordSearchTeaser />
    </PromoShell>
  );
}

const PROMOS: Record<FeedPromoFeature, () => ReactNode> = {
  cards: CardsPromo,
  "word-search": WordSearchPromo,
  wrapped: WrappedPromo,
  daily: DailyPromo,
  importer: ImporterPromo,
  feats: FeatsPromo,
};

/** A feature advertisement placed between feed items. */
export function FeedPromoCard({ feature }: { feature: FeedPromoFeature }) {
  const Promo = PROMOS[feature];
  return <Promo />;
}
