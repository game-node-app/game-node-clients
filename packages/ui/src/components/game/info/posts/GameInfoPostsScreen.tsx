import {
  CenteredErrorMessage,
  CenteredLoading,
  GameDiscussionComposer,
  GameDiscussionPostCard,
  GameInfoTabLayout,
  PostsFeedEmpty,
  SimpleInfiniteLoader,
  useInfinitePosts,
} from "#@/components";
import { Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";

interface Props {
  gameId: number;
}

/**
 * Discussion tab: "Nova postagem" composer and the community post list. The
 * comment button of a post opens that post's comments modal on every viewport.
 */
const GameInfoPostsScreen = ({ gameId }: Props) => {
  const { t } = useTranslation();

  const postsQuery = useInfinitePosts({ gameId, limit: 20 });
  const posts = postsQuery.data?.pages.flatMap((page) => page.data) ?? [];

  const main = (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <GameDiscussionComposer gameId={gameId} />
      <header className="flex flex-col gap-0.5 pt-2">
        <h2 className="m-0 text-[16px] leading-snug font-semibold text-foreground lg:text-[18px]">
          {t("game.page.discussion.communityPosts")}
        </h2>
        {posts.length > 0 && (
          <span className="text-[12px] leading-normal text-dimmed-1">
            {t("game.page.discussion.postsCount", {
              count: posts.length,
              label: postsQuery.hasNextPage
                ? `${posts.length}+`
                : `${posts.length}`,
            })}
          </span>
        )}
      </header>
      {postsQuery.isLoading ? (
        <CenteredLoading />
      ) : postsQuery.isError && posts.length === 0 ? (
        <CenteredErrorMessage error={postsQuery.error} />
      ) : posts.length === 0 ? (
        <PostsFeedEmpty />
      ) : (
        <>
          {postsQuery.isError && (
            <CenteredErrorMessage error={postsQuery.error} />
          )}
          <Stack className={"w-full gap-3"}>
            {posts.map((post) => (
              <GameDiscussionPostCard key={post.id} item={post} />
            ))}
          </Stack>
          <SimpleInfiniteLoader
            fetchNextPage={async () => {
              await postsQuery.fetchNextPage();
            }}
            isFetching={postsQuery.isFetchingNextPage}
            hasNextPage={postsQuery.hasNextPage}
            message={t("game.page.discussion.loadingMore")}
          />
        </>
      )}
    </div>
  );

  return <GameInfoTabLayout main={main} />;
};

export { GameInfoPostsScreen };
