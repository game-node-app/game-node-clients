import { Button } from "@mantine/core";
import { IconPhoto } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getCaptureImageUrl } from "#@/components/captures/util/captureConstants";
import { UserFollowActions } from "#@/components/follow/input/UserFollowActions";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { Link } from "#@/util";
import { SidebarCard } from "./SidebarCard";
import type { FeedPageCriteria } from "../hooks/useFeed";
import { useFeedHighlights } from "../hooks/useFeedHighlights";

export interface FeedRightRailProps {
  criteria: FeedPageCriteria;
}

/**
 * Right rail of the web feed: featured games and recent authors. The server
 * picks them, so they do not change while the feed loads more pages.
 */
export function FeedRightRail({ criteria }: FeedRightRailProps) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const { data } = useFeedHighlights(criteria);
  const games = data?.games ?? [];
  const authors = data?.authors ?? [];

  return (
    <div className={"flex flex-col gap-4"} data-slot="feed-right-rail">
      {games.length > 0 && (
        <SidebarCard title={t("captures.feed.sidebarGames")}>
          {games.map(({ game, itemsCount }) => {
            const cover = getCaptureImageUrl(game.coverUrl);
            return (
              <li key={game.id}>
                <Link
                  href={`/game/${game.id}`}
                  className={
                    "focus-visible:ring-focus flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
                  }
                >
                  <span
                    className={
                      "border-line bg-paper-3 grid h-12 w-9 shrink-0 place-items-center overflow-hidden rounded-md border"
                    }
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={""}
                        loading={"lazy"}
                        decoding={"async"}
                        className={"h-full w-full object-cover"}
                      />
                    ) : (
                      <IconPhoto
                        size={14}
                        className={"text-muted"}
                        aria-hidden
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
                      {itemsCount === 1
                        ? t("captures.feed.sidebarPostsOne")
                        : t("captures.feed.sidebarPostsMany", {
                            count: itemsCount,
                          })}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </SidebarCard>
      )}

      {authors.length > 0 && (
        <SidebarCard title={t("captures.feed.sidebarAuthors")}>
          {authors.map(({ author, gameName }) => (
            <li key={author.userId} className={"flex items-center gap-3"}>
              <Link
                href={`/profile/${author.userId}`}
                className={
                  "focus-visible:ring-focus flex min-w-0 flex-1 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2"
                }
              >
                <UserAvatar
                  userId={author.userId}
                  size={40}
                  radius={"xl"}
                  src={getCaptureImageUrl(author.avatarUrl)}
                  name={author.username}
                />
                <span className={"min-w-0 flex-1"}>
                  <span
                    className={
                      "text-foreground block truncate text-sm font-semibold"
                    }
                  >
                    {author.username}
                  </span>
                  {gameName && (
                    <span className={"text-muted block truncate text-xs"}>
                      {gameName}
                    </span>
                  )}
                </span>
              </Link>
              {viewerId === author.userId ? null : viewerId ? (
                <UserFollowActions
                  targetUserId={author.userId}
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
      )}
    </div>
  );
}
