import {
  CenteredErrorMessage,
  CenteredLoading,
  GameDiscussionCommentsPanel,
  GameDiscussionComposer,
  GameDiscussionPostCard,
  GameInfoTabLayout,
  PostsFeedEmpty,
  SimpleInfiniteLoader,
  useInfinitePosts,
  useOnMobile,
} from "#@/components";
import { Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useState } from "react";

interface Props {
  gameId: number;
}

/**
 * Discussion tab: "Nova postagem" composer, the community post list and, on
 * desktop, a side panel with the comments of the selected post (the first one
 * by default). On mobile the comment button keeps opening the comments modal.
 */
const GameInfoPostsScreen = ({ gameId }: Props) => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const [selectedPostId, setSelectedPostId] = useState<string | undefined>();

  const postsQuery = useInfinitePosts({ gameId, limit: 20 });
  const posts = postsQuery.data?.pages.flatMap((page) => page.data) ?? [];
  const firstPostId = posts.at(0)?.id;
  const selectedPostStillListed = posts.some(
    (post) => post.id === selectedPostId,
  );
  /**
   * The Figma selects the first post by default; a selection that is no longer
   * in the list (e.g. after removing the post) falls back to it as well.
   */
  const activePostId =
    selectedPostId != undefined && selectedPostStillListed
      ? selectedPostId
      : firstPostId;

  const list = (
    <>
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
              <GameDiscussionPostCard
                key={post.id}
                item={post}
                // Only highlight while the comments panel is on screen.
                selected={!onMobile && post.id === activePostId}
                onSelectPost={setSelectedPostId}
              />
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
    </>
  );

  const main = (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <GameDiscussionComposer gameId={gameId} />
      {list}
    </div>
  );

  return (
    <GameInfoTabLayout
      main={main}
      side={
        onMobile ? undefined : (
          <GameDiscussionCommentsPanel selectedPostId={activePostId} />
        )
      }
      sideSticky
    />
  );
};

export { GameInfoPostsScreen };
