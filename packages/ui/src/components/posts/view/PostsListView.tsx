import {
  CenteredErrorMessage,
  PostsList,
  SimpleInfiniteLoader,
} from "#@/components";
import {
  GetPostsRequestDto,
  useInfinitePosts,
} from "#@/components/posts/hooks/useInfinitePosts.ts";
import { Stack } from "@mantine/core";
import { PageSkeleton } from "#@/components/general/PageSkeleton";

interface Props extends GetPostsRequestDto {
  withUserProfile?: boolean;
  withGameInfo?: boolean;
}

const PostsListView = ({
  withUserProfile,
  withGameInfo,
  ...request
}: Props) => {
  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    isFetching,
    hasNextPage,
  } = useInfinitePosts(request);

  if (isLoading) {
    return <PageSkeleton />;
  }
  if (
    data == undefined ||
    (data.pages.length === 1 && data.pages.at(0)?.data.length === 0)
  ) {
    return <CenteredErrorMessage message={"No posts found."} />;
  }

  const items = data?.pages.flatMap((page) => page.data);

  return (
    <Stack className={"w-full h-full"}>
      {isError && <CenteredErrorMessage error={error} />}
      <PostsList
        items={items}
        withUserProfile={withUserProfile}
        withGameInfo={withGameInfo}
      />
      <SimpleInfiniteLoader
        fetchNextPage={async () => {
          await fetchNextPage();
        }}
        isFetching={isFetching}
        hasNextPage={hasNextPage}
      />
    </Stack>
  );
};

export { PostsListView };
