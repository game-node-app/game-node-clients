import { useActivityHighlights } from "#@/components/activity/hooks/useActivityHighlights";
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

interface Props {
  criteria: "all" | "following";
}

/** Games with the most people in the recent activity. */
export function ActivityGamesRail({ criteria }: Props) {
  const { t } = useTranslation();
  const { data } = useActivityHighlights(criteria);
  const games = data?.games ?? [];

  if (games.length === 0) return null;

  return (
    <SidebarCard title={t("activity.diary.railGames")}>
      {games.map(({ game, playersCount }) => (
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
                {t("activity.diary.railPlayers", { count: playersCount })}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </SidebarCard>
  );
}

/** Latest people in the recent activity, with a follow shortcut. */
export function ActivityPeopleRail({ criteria }: Props) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const { data } = useActivityHighlights(criteria);
  const people = data?.people ?? [];

  if (people.length === 0) return null;

  return (
    <SidebarCard title={t("activity.diary.railPeople")}>
      {people.map(({ profile, game }) => (
        <li key={profile.userId} className={"flex items-center gap-3"}>
          <Link
            href={`/profile/${profile.userId}`}
            className={"flex min-w-0 flex-1 items-center gap-3 rounded-md"}
          >
            <UserAvatar
              userId={profile.userId}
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
                {profile.username}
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
              targetUserId={profile.userId}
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
