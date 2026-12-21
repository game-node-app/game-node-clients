import { useMemo, type ReactNode } from "react";
import { IconPhoto } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserFollowActions } from "#@/components/follow/input/UserFollowActions";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { Link } from "#@/util";
import { useCaptureFeed } from "../hooks/useCaptureFeed";
import {
  type CaptureFeedCriteria,
  getCaptureImageUrl,
} from "../util/captureConstants";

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

/**
 * Right rail of the web feed, built as two cards (Mobbin: Cosmos, Whop, X):
 * the games in the loaded feed (in feed order), and the latest authors with a
 * follow action. Both are derived from the feed query the view already shares
 * (same key, so no extra request).
 */
export function CaptureFeedSidebar({
  criteria,
}: {
  /** Active feed tab, so the rail describes the same posts. */
  criteria?: CaptureFeedCriteria;
}) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const feed = useCaptureFeed(criteria);

  const { games, authors } = useMemo(() => {
    const groups = feed.data?.pages.flatMap((page) => page.data) ?? [];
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

    for (const group of groups) {
      if (group.game) {
        const current = gameCount.get(group.game.id);
        gameCount.set(group.game.id, {
          ...group.game,
          count: (current?.count ?? 0) + 1,
        });
      }
      if (!authorMap.has(group.author.userId)) {
        authorMap.set(group.author.userId, {
          ...group.author,
          gameName: group.game?.name,
        });
      }
    }

    return {
      games: [...gameCount.values()].slice(0, MAX_ITEMS),
      authors: [...authorMap.values()].slice(0, MAX_ITEMS),
    };
  }, [feed.data]);

  return (
    <div className={"flex flex-col gap-4"} data-slot="capture-feed-sidebar">
      {games.length > 0 && (
        <SidebarCard title={t("captures.feed.sidebarGames")}>
          {games.map((game) => {
            const cover = getCaptureImageUrl(game.coverUrl);
            return (
              <li key={game.id}>
                <Link
                  href={`/game/${game.id}`}
                  className={"flex items-center gap-3"}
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
                className={"flex min-w-0 flex-1 items-center gap-3"}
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
              {viewerId && viewerId !== author.userId && (
                <UserFollowActions
                  targetUserId={author.userId}
                  size={"compact-xs"}
                  radius={"xl"}
                />
              )}
            </li>
          ))}
        </SidebarCard>
      )}
    </div>
  );
}
