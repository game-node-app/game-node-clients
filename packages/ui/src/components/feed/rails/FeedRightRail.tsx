import { useMemo, type ReactNode } from "react";
import { Button } from "@mantine/core";
import { IconPhoto } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getCaptureImageUrl } from "#@/components/captures/util/captureConstants";
import { UserFollowActions } from "#@/components/follow/input/UserFollowActions";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { Link } from "#@/util";
import { useFeed, type FeedPageCriteria } from "../hooks/useFeed";

const MAX_ITEMS = 5;

function SidebarCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={"bg-paper-2 border-line rounded-xl border p-4"}>
      <h2 className={"text-foreground m-0 mb-3 text-base font-semibold"}>
        {title}
      </h2>
      <ul className={"m-0 flex list-none flex-col gap-3 p-0"}>{children}</ul>
    </section>
  );
}

export interface FeedRightRailProps {
  criteria: FeedPageCriteria;
  postId?: string | null;
}

/**
 * Right rail of the web feed: featured games and recent authors derived from
 * the same feed query the center column already renders (no extra request).
 * Games count both post items and capture groups of the loaded feed.
 */
export function FeedRightRail({ criteria, postId }: FeedRightRailProps) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const feed = useFeed(criteria, { postId });

  const { games, authors } = useMemo(() => {
    const items = feed.data?.pages.flatMap((page) => page.data) ?? [];
    const gameCount = new Map<
      number,
      { id: number; name: string; coverUrl?: string | null; count: number }
    >();
    const authorMap = new Map<
      string,
      {
        userId: string;
        username: string;
        avatarUrl?: string | null;
        gameName?: string;
      }
    >();

    for (const item of items) {
      const game =
        item.type === "post" ? item.post?.game : item.captureGroup?.game;
      const author =
        item.type === "post" ? item.post?.author : item.captureGroup?.author;

      if (game) {
        const current = gameCount.get(game.id);
        gameCount.set(game.id, {
          id: game.id,
          name: game.name,
          coverUrl: game.coverUrl,
          count: (current?.count ?? 0) + 1,
        });
      }
      if (author && !authorMap.has(author.userId)) {
        authorMap.set(author.userId, {
          userId: author.userId,
          username: author.username,
          avatarUrl: author.avatarUrl,
          gameName: game?.name,
        });
      }
    }

    return {
      games: [...gameCount.values()].slice(0, MAX_ITEMS),
      authors: [...authorMap.values()].slice(0, MAX_ITEMS),
    };
  }, [feed.data]);

  return (
    <div className={"flex flex-col gap-4"} data-slot="feed-right-rail">
      {games.length > 0 && (
        <SidebarCard title={t("captures.feed.sidebarGames")}>
          {games.map((game) => {
            const cover = getCaptureImageUrl(game.coverUrl);
            return (
              <li key={game.id}>
                <Link
                  href={`/game/${game.id}`}
                  className={
                    "focus-visible:ring-focus flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2"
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
                      {game.count === 1
                        ? t("captures.feed.sidebarPostsOne")
                        : t("captures.feed.sidebarPostsMany", {
                            count: game.count,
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
          {authors.map((author) => (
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
                  {author.gameName && (
                    <span className={"text-muted block truncate text-xs"}>
                      {author.gameName}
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
