import { useState, type ReactNode } from "react";
import { Button } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { CaptureViewerModal } from "#@/components/captures/viewer/CaptureViewerModal";
import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { PostFeedCard } from "../cards/PostFeedCard";
import { useFeedFetchStartedAt } from "../hooks/useFeedFetchStartedAt";
import { usePostList, type PostListFilter } from "../hooks/usePostList";
import { SimpleInfiniteLoader } from "../SimpleInfiniteLoader";
import { FeedSkeleton } from "./FeedSkeleton";

export interface PostListViewProps extends PostListFilter {
  layout: "web" | "mobile";
  /** Shown when there are no posts. */
  empty: ReactNode;
}

/** The posts of a game or a profile, with the same cards as the feed. */
export function PostListView({ layout, empty, ...filter }: PostListViewProps) {
  const { t } = useTranslation();
  const posts = usePostList(filter);
  const fetchStartedAtRef = useFeedFetchStartedAt();
  const [viewer, setViewer] = useState<{
    captures: CaptureResponseDto[];
    initialIndex: number;
    contextTitle?: string;
  } | null>(null);

  const items =
    posts.data?.pages.flatMap((page) =>
      page.data.flatMap((item) => item.post ?? []),
    ) ?? [];

  if (posts.isPending) return <FeedSkeleton />;

  const retry = (
    <Button
      variant={"default"}
      size={"sm"}
      onClick={() =>
        void (posts.isFetchNextPageError
          ? posts.fetchNextPage()
          : posts.refetch())
      }
    >
      {t("feed.states.retry")}
    </Button>
  );

  if (posts.isError && items.length === 0) {
    return (
      <ListEmptyState
        icon={<IconAlertTriangle size={28} stroke={1.5} aria-hidden />}
        title={t("feed.states.errorTitle")}
        action={retry}
      />
    );
  }

  if (items.length === 0 && !posts.hasNextPage) return empty;

  return (
    <div className={"flex flex-col gap-2"} data-slot="post-list">
      {items.map((post) => (
        <PostFeedCard
          key={post.id}
          post={post}
          layout={layout}
          hideGame={filter.gameId != null}
          onOpenViewer={(captures, initialIndex, contextTitle) =>
            setViewer({ captures, initialIndex, contextTitle })
          }
          feedFetchStartedAtRef={fetchStartedAtRef}
        />
      ))}
      {posts.isFetchNextPageError ? (
        <div className={"flex justify-center py-2"}>{retry}</div>
      ) : posts.hasNextPage ? (
        <SimpleInfiniteLoader
          hasNextPage
          isFetching={posts.isFetchingNextPage}
          fetchNextPage={async () => {
            if (!posts.isFetchingNextPage) await posts.fetchNextPage();
          }}
        />
      ) : null}
      <CaptureViewerModal
        opened={!!viewer}
        onClose={() => setViewer(null)}
        captures={viewer?.captures ?? []}
        initialIndex={viewer?.initialIndex}
        contextTitle={viewer?.contextTitle}
      />
    </div>
  );
}
