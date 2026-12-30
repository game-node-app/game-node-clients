import { Skeleton, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { Game } from "@repo/wrapper/server";
import { useLatestActivities } from "#@/components/activity/hooks/useLatestActivities";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useGames } from "#@/components/game/hooks/useGames";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import {
  formatHomeV5ActivityAction,
  getHomeV5ActivityTime,
  groupHomeV5Activities,
  HomeV5ActivityRow,
} from "#@/components/home/v5/rails/activityModel";
import { Link } from "#@/util";

/** Fills one row on wide screens, two on tablets and phones. */
const CARDS = 6;
/** Activities without a game, or repeated ones, are dropped from the grid. */
const FETCH_LIMIT = 40;

const GRID = "grid grid-cols-3 gap-x-3 gap-y-5 lg:grid-cols-6";

const ActivityCard = ({
  row,
  game,
}: {
  row: HomeV5ActivityRow;
  game: Game;
}) => {
  const { t } = useTranslation();
  const time = getHomeV5ActivityTime(row.createdAt);
  const cover = getSafeSizedImageUrl(
    getCoverUrl(game),
    ImageSize.COVER_BIG_2X,
  );

  return (
    <li className={"flex min-w-0 flex-col items-center text-center"}>
      <Link
        href={row.gameHref ?? `/game/${game.id}`}
        aria-label={game.name}
        className={
          "block w-full rounded-lg focus-visible:outline-2 focus-visible:outline-focus"
        }
      >
        <img
          src={cover ?? "/img/game_placeholder.jpeg"}
          alt={""}
          loading={"lazy"}
          decoding={"async"}
          className={
            "aspect-[3/4] w-full rounded-lg object-cover transition-transform motion-safe:hover:-translate-y-1"
          }
        />
      </Link>
      <Link
        href={`/profile/${row.profileUserId}`}
        className={
          "relative -mt-5 flex w-full min-w-0 flex-col items-center gap-1 rounded-md no-underline focus-visible:outline-2 focus-visible:outline-focus"
        }
      >
        <UserAvatar
          userId={row.profileUserId}
          size={40}
          radius={"xl"}
          name={row.username}
          className={"ring-2 ring-body"}
        />
        <span
          className={"w-full truncate text-sm font-semibold text-foreground"}
        >
          {row.username}
        </span>
      </Link>
      <span className={"line-clamp-2 text-xs text-muted"}>
        {formatHomeV5ActivityAction(row, t)}
      </span>
      {time && (
        <span className={"text-xs text-muted"}>
          {time.kind === "now"
            ? t("home.v5.rails.activity.time.now")
            : t(`home.v5.rails.activity.time.${time.kind}`, {
                count: time.count,
              })}
        </span>
      )}
    </li>
  );
};

/** The latest moves of the community, told by the covers of the games. */
const ExplorePlayingNow = () => {
  const { t } = useTranslation();
  const activitiesQuery = useLatestActivities(undefined, 0, FETCH_LIMIT);

  // one card per person, so a single busy player does not take the whole grid
  const seen = new Set<string>();
  const rows = groupHomeV5Activities(
    activitiesQuery.data?.data ?? [],
    FETCH_LIMIT,
  )
    .filter((row) => {
      if (row.gameId == undefined || seen.has(row.profileUserId)) return false;
      seen.add(row.profileUserId);
      return true;
    })
    .slice(0, CARDS);
  const gameIds = rows.flatMap((row) => row.gameId ?? []);
  const gamesQuery = useGames({
    gameIds: gameIds.length > 0 ? gameIds : undefined,
    relations: { cover: true },
  });

  const isLoading =
    activitiesQuery.isLoading || (rows.length > 0 && gamesQuery.isLoading);
  const cards = rows.flatMap((row) => {
    const game = gamesQuery.data?.find((game) => game.id === row.gameId);
    return game
      ? [
          <ActivityCard
            key={row.id}
            row={{ ...row, gameName: row.gameName ?? game.name }}
            game={game}
          />,
        ]
      : [];
  });

  if (!isLoading && cards.length === 0) return null;

  return (
    <section className={"flex w-full min-w-0 flex-col gap-3"}>
      <Text fw={700} size={"xl"}>
        {t("explore.community.playingNow")}
      </Text>
      {isLoading ? (
        <div className={GRID}>
          {Array.from({ length: CARDS }, (_, index) => (
            <Skeleton key={index} className={"aspect-[3/4]"} h={"auto"} />
          ))}
        </div>
      ) : (
        <ul className={`m-0 list-none p-0 ${GRID}`}>{cards}</ul>
      )}
    </section>
  );
};

export { ExplorePlayingNow };
