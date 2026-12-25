import { useLatestActivities } from "#@/components/activity/hooks/useLatestActivities";
import { SidebarCard } from "#@/components/feed/rails/SidebarCard";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { GameRating } from "#@/components/general/input/GameRating";
import {
  DAY_KEY,
  useUpcomingReleasesByDay,
} from "#@/components/home/ReleaseCalendar";
import { Link } from "#@/util";
import { useI18nContext, useTranslation } from "@repo/locales";
import { ActivityResponseDto as Activity, Game } from "@repo/wrapper/server";
import dayjs from "dayjs";

const MAX_RELEASES = 5;
const MAX_REVIEWS = 3;

function RailCover({ game }: { game: Game }) {
  const url = getCoverUrl(game);
  return (
    <span className={"bg-paper-3 h-12 w-9 shrink-0 overflow-hidden rounded-md"}>
      {url && (
        <img
          src={getSizedImageUrl(url, ImageSize.COVER_SMALL_2X)}
          alt={""}
          loading={"lazy"}
          decoding={"async"}
          className={"h-full w-full object-cover"}
        />
      )}
    </span>
  );
}

/** The next games to come out. Hidden without releases or on failure. */
export function ActivityReleasesRail() {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const { gamesByDay } = useUpcomingReleasesByDay();

  const today = dayjs().format(DAY_KEY);
  const releases = [...gamesByDay.entries()]
    .filter(([day]) => day >= today)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .flatMap(([day, games]) => games.map((game) => ({ day, game })))
    .slice(0, MAX_RELEASES);

  if (releases.length === 0) return null;

  const formatter = new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "short",
  });

  return (
    <SidebarCard title={t("activity.diary.railReleases")}>
      {releases.map(({ day, game }) => (
        <li key={game.id}>
          <Link
            href={`/game/${game.id}`}
            className={"flex items-center gap-3 rounded-md"}
          >
            <RailCover game={game} />
            <span className={"min-w-0 flex-1"}>
              <span
                className={
                  "text-foreground block truncate text-sm font-semibold"
                }
              >
                {game.name}
              </span>
              <span className={"text-muted block text-xs"}>
                {day === today
                  ? t("activity.diary.today")
                  : formatter.format(dayjs(day).toDate())}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </SidebarCard>
  );
}

/** Latest reviews of the community. Hidden when there are none. */
export function ActivityReviewsRail() {
  const { t } = useTranslation();
  const query = useLatestActivities(
    undefined,
    0,
    MAX_REVIEWS,
    Activity.type.REVIEW,
  );
  const reviews = (query.data?.data ?? []).filter(
    (activity) => activity.review != null && activity.game != null,
  );

  if (reviews.length === 0) return null;

  return (
    <SidebarCard title={t("activity.diary.railReviews")}>
      {reviews.map(({ id, game, review, profile, profileUserId }) => (
        <li key={id}>
          <Link
            href={`/game/${game!.id}?tab=reviews`}
            className={"flex items-center gap-3 rounded-md"}
          >
            <RailCover game={game!} />
            <span className={"flex min-w-0 flex-1 flex-col gap-0.5"}>
              <span
                className={"text-foreground truncate text-sm font-semibold"}
              >
                {game!.name}
              </span>
              <GameRating size={"xs"} value={review!.rating} />
              <span className={"text-muted flex items-center gap-1 text-xs"}>
                <UserAvatar
                  userId={profileUserId}
                  profile={profile}
                  size={16}
                  radius={"xl"}
                />
                <span className={"truncate"}>{profile?.username}</span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </SidebarCard>
  );
}
