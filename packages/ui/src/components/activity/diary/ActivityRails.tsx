import { useInfiniteActivities } from "#@/components/activity/hooks/useInfiniteActivities";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { SidebarCard } from "#@/components/feed/rails/SidebarCard";
import { UserFollowActions } from "#@/components/follow/input/UserFollowActions";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { Link } from "#@/util";
import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { ActivityResponseDto as Activity } from "@repo/wrapper/server";
import { useMemo } from "react";

const MAX_ITEMS = 5;
/** Same page size as `ActivityFeed`, so both read one cached query. */
export const ACTIVITY_PAGE_SIZE = 10;

interface Props {
  criteria: "all" | "following";
}

function useLoadedActivities(criteria: Props["criteria"]): Activity[] {
  const { data } = useInfiniteActivities({
    criteria,
    limit: ACTIVITY_PAGE_SIZE,
  });
  return useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );
}

/** Games that show up the most in the loaded activity. */
export function ActivityGamesRail({ criteria }: Props) {
  const { t } = useTranslation();
  const activities = useLoadedActivities(criteria);

  const games = useMemo(() => {
    const byId = new Map<
      number,
      { game: NonNullable<Activity["game"]>; players: Set<string> }
    >();
    for (const activity of activities) {
      if (!activity.game) continue;
      const entry = byId.get(activity.game.id) ?? {
        game: activity.game,
        players: new Set<string>(),
      };
      entry.players.add(activity.profileUserId);
      byId.set(activity.game.id, entry);
    }
    return [...byId.values()]
      .toSorted((a, b) => b.players.size - a.players.size)
      .slice(0, MAX_ITEMS);
  }, [activities]);

  if (games.length === 0) return null;

  return (
    <SidebarCard title={t("activity.diary.railGames")}>
      {games.map(({ game, players }) => (
        <li key={game.id}>
          <Link
            href={`/game/${game.id}`}
            className={"flex items-center gap-3 rounded-md"}
          >
            <span
              className={
                "bg-paper-3 h-12 w-9 shrink-0 overflow-hidden rounded-md"
              }
            >
              {getCoverUrl(game) && (
                <img
                  src={getSizedImageUrl(
                    getCoverUrl(game),
                    ImageSize.COVER_SMALL_2X,
                  )}
                  alt={""}
                  loading={"lazy"}
                  decoding={"async"}
                  className={"h-full w-full object-cover"}
                />
              )}
            </span>
            <span className={"min-w-0 flex-1"}>
              <span
                className={
                  "text-foreground block truncate text-sm font-semibold"
                }
              >
                {game.name}
              </span>
              <span className={"text-muted block text-xs"}>
                {t("activity.diary.railPlayers", { count: players.size })}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </SidebarCard>
  );
}

/** Latest people in the loaded activity, with a follow shortcut. */
export function ActivityPeopleRail({ criteria }: Props) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const activities = useLoadedActivities(criteria);

  const people = useMemo(() => {
    const byId = new Map<string, Activity>();
    for (const activity of activities) {
      if (
        activity.profileUserId !== viewerId &&
        !byId.has(activity.profileUserId)
      ) {
        byId.set(activity.profileUserId, activity);
      }
    }
    return [...byId.values()].slice(0, MAX_ITEMS);
  }, [activities, viewerId]);

  if (people.length === 0) return null;

  return (
    <SidebarCard title={t("activity.diary.railPeople")}>
      {people.map(({ profileUserId, profile, game }) => (
        <li key={profileUserId} className={"flex items-center gap-3"}>
          <Link
            href={`/profile/${profileUserId}`}
            className={"flex min-w-0 flex-1 items-center gap-3 rounded-md"}
          >
            <UserAvatar
              userId={profileUserId}
              profile={profile}
              size={40}
              radius={"xl"}
            />
            <span className={"min-w-0 flex-1"}>
              <span
                className={
                  "text-foreground block truncate text-sm font-semibold"
                }
              >
                {profile?.username}
              </span>
              {game && (
                <span className={"text-muted block truncate text-xs"}>
                  {game.name}
                </span>
              )}
            </span>
          </Link>
          {viewerId ? (
            <UserFollowActions
              targetUserId={profileUserId}
              size={"compact-xs"}
              radius={"xl"}
            />
          ) : (
            <Button
              variant={"default"}
              size={"compact-xs"}
              radius={"xl"}
              onClick={() => void redirectToAuth()}
            >
              {t("profile.overview.follow")}
            </Button>
          )}
        </li>
      ))}
    </SidebarCard>
  );
}
