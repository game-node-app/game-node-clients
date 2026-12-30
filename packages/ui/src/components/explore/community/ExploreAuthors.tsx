import { Button, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getCaptureImageUrl } from "#@/components/captures/util/captureConstants";
import { useFeedHighlights } from "#@/components/feed/hooks/useFeedHighlights";
import { UserFollowActions } from "#@/components/follow/input/UserFollowActions";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { Link } from "#@/util";

const AUTHORS = 4;

/** People who posted lately, each one a follow away. */
const ExploreAuthors = () => {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const { data } = useFeedHighlights("all");
  const authors = (data?.authors ?? []).filter(
    ({ author }) => author.userId !== viewerId,
  );

  if (authors.length === 0) return null;

  return (
    <section className={"flex w-full min-w-0 flex-col gap-3"}>
      <Text fw={700} size={"xl"}>
        {t("captures.feed.sidebarAuthors")}
      </Text>
      <ul
        className={
          "m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4"
        }
      >
        {authors.slice(0, AUTHORS).map(({ author, gameName }) => (
          <li
            key={author.userId}
            className={"flex min-w-0 items-center gap-3 rounded-xl bg-paper-8 p-3"}
          >
            <Link
              href={`/profile/${author.userId}`}
              className={
                "flex min-w-0 flex-1 items-center gap-3 rounded-md no-underline focus-visible:outline-2 focus-visible:outline-focus"
              }
            >
              <UserAvatar
                userId={author.userId}
                size={48}
                radius={"xl"}
                src={getCaptureImageUrl(author.avatarUrl)}
                name={author.username}
              />
              <span className={"min-w-0"}>
                <span
                  className={
                    "block truncate text-sm font-semibold text-foreground"
                  }
                >
                  {author.username}
                </span>
                <span className={"block truncate text-xs text-muted"}>
                  {gameName}
                </span>
              </span>
            </Link>
            {viewerId ? (
              <UserFollowActions
                targetUserId={author.userId}
                size={"compact-sm"}
                radius={"xl"}
              />
            ) : (
              <Button
                variant={"default"}
                size={"compact-sm"}
                radius={"xl"}
                onClick={() => void redirectToAuth()}
              >
                {t("profile.overview.follow")}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

export { ExploreAuthors };
