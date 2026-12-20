import { useEffect, useMemo, useState } from "react";
import { ActionIcon, Button, SegmentedControl, Skeleton } from "@mantine/core";
import { IconBookmark, IconPhotoScan } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { SimpleInfiniteLoader } from "#@/components/feed/SimpleInfiniteLoader";
import { useRouter } from "#@/util";
import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { FollowInfoRequestDto } from "@repo/wrapper/server";
import { useInfiniteFollowInfo } from "#@/components/follow/hooks/useInfiniteFollowInfo";
import { useOwnEntriesForGames } from "#@/components/library/hooks/useOwnEntriesForGames";
import { useCaptureFeed } from "../hooks/useCaptureFeed";
import type { CaptureFeedCriteria } from "../util/captureConstants";
import { DEFAULT_CAPTURE_FEED_CRITERIA } from "../util/captureConstants";
import { CaptureFeedCard } from "./CaptureFeedCard";
import { CaptureFeedStories } from "./CaptureFeedStories";

/** Start fetching the next page roughly one viewport before the end of the feed. */
const FEED_PREFETCH_MARGIN = "0px 0px 100% 0px";

export interface CaptureFeedViewProps {
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  onOpenUpload?: () => void;
  /** Home section mode: no tabs (Community only), three groups and a "see all" link. */
  compact?: boolean;
}

function FeedSkeleton() {
  return (
    <div className={"py-4"}>
      <div className={"flex items-center gap-3"}>
        <Skeleton circle height={40} width={40} />
        <div className={"flex-1"}>
          <Skeleton height={12} width={"40%"} radius={"xl"} />
          <Skeleton
            height={10}
            width={"60%"}
            radius={"xl"}
            className={"mt-1.5"}
          />
        </div>
      </div>
      <Skeleton className={"mt-3 aspect-video w-full"} radius={"lg"} />
      <div className={"mt-3 flex items-center gap-2"}>
        <Skeleton height={24} width={56} radius={"xl"} />
        <Skeleton height={24} width={56} radius={"xl"} />
        <Skeleton height={24} width={24} radius={"xl"} />
      </div>
    </div>
  );
}

/**
 * Captures feed (M5 + web `/captures`): Community is the first and default tab,
 * with Following as an opt-in for signed-in viewers. The grouped cards keep
 * their spoiler veil and carousel, skeletons, empty states and cursor-based
 * infinite scroll. `compact` embeds three Community groups on the Home page,
 * where there are no tabs.
 */
export function CaptureFeedView({
  onOpenViewer,
  onOpenUpload,
  compact = false,
}: CaptureFeedViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const viewerId = useUserId();
  const [selectedCriteria, setSelectedCriteria] = useState<CaptureFeedCriteria>(
    DEFAULT_CAPTURE_FEED_CRITERIA,
  );
  const criteria: CaptureFeedCriteria =
    compact || !viewerId ? DEFAULT_CAPTURE_FEED_CRITERIA : selectedCriteria;
  const feed = useCaptureFeed(criteria);
  // Stories on the Following tab must only be people the viewer follows: the
  // follow list is the source of truth, whatever the feed returns.
  const followingQuery = useInfiniteFollowInfo({
    criteria: FollowInfoRequestDto.criteria.FOLLOWING,
    targetUserId: viewerId ?? "",
    limit: 100,
  });
  const followedUserIds = useMemo(
    () =>
      criteria === "following" && viewerId
        ? new Set(followingQuery.data?.pages.flatMap((page) => page.data) ?? [])
        : null,
    [criteria, viewerId, followingQuery.data],
  );

  const rawGroups = useMemo(
    () => feed.data?.pages.flatMap((page) => page.data) ?? [],
    [feed.data],
  );

  // Community leans toward the viewer's taste: captures of games they own come
  // first. The API only filters by `following`/`all`, so this reorders what a
  // page already returned (per page, so appended pages never jump above what
  // is on screen). Following keeps the server order.
  const feedGameIds = useMemo(
    () =>
      criteria === "all" && viewerId
        ? Array.from(
            new Set(
              rawGroups
                .map((group) => group.game?.id)
                .filter((id): id is number => id != null),
            ),
          )
        : [],
    [criteria, viewerId, rawGroups],
  );
  const ownEntries = useOwnEntriesForGames(feedGameIds, {
    enabled: feedGameIds.length > 0,
  });
  const groups = useMemo(() => {
    const owned = ownEntries.entriesByGameId;
    if (criteria !== "all" || owned.size === 0 || !feed.data) return rawGroups;

    return feed.data.pages.flatMap((page) => [
      ...page.data.filter((g) => g.game != null && owned.has(g.game.id)),
      ...page.data.filter((g) => g.game == null || !owned.has(g.game.id)),
    ]);
  }, [criteria, feed.data, ownEntries.entriesByGameId, rawGroups]);

  const visibleGroups = compact ? groups.slice(0, 3) : groups;
  const groupsKey = useMemo(
    () =>
      !compact && visibleGroups.length > 0
        ? `${criteria}:${visibleGroups.map((group) => group.id).join(",")}`
        : "",
    [compact, criteria, visibleGroups],
  );

  // Mount the sentinel one frame after the cards lay out so its first
  // measurement sees the real feed height instead of chaining pages early.
  const [preparedKey, setPreparedKey] = useState<string | null>(null);
  useEffect(() => {
    if (!groupsKey) return;
    const frame = requestAnimationFrame(() => setPreparedKey(groupsKey));
    return () => cancelAnimationFrame(frame);
  }, [groupsKey]);
  const loaderReady = !!groupsKey && preparedKey === groupsKey;

  return (
    <section
      className={"flex w-full min-w-0 flex-col gap-4"}
      data-slot="capture-feed-view"
    >
      {compact ? (
        <div className={"flex items-center justify-between gap-2"}>
          <h2
            className={
              "text-foreground m-0 text-lg font-semibold leading-tight"
            }
          >
            {t("captures.feed.title")}
          </h2>
          <Button
            variant={"subtle"}
            size={"xs"}
            onClick={() => router.push("/captures")}
          >
            {t("captures.feed.seeAll")}
          </Button>
        </div>
      ) : (
        <>
          {viewerId && (
            <div
              className={
                "border-line flex items-center justify-between gap-2 border-b pb-3"
              }
            >
              <SegmentedControl
                value={criteria}
                onChange={(value) =>
                  setSelectedCriteria(
                    value === "following"
                      ? "following"
                      : DEFAULT_CAPTURE_FEED_CRITERIA,
                  )
                }
                size={"sm"}
                radius={"xl"}
                data={[
                  {
                    value: DEFAULT_CAPTURE_FEED_CRITERIA,
                    label: t("captures.feed.allTab"),
                  },
                  {
                    value: "following",
                    label: t("captures.feed.followingTab"),
                  },
                ]}
              />
              <Button
                variant={"subtle"}
                color={"gray"}
                size={"sm"}
                radius={"xl"}
                leftSection={<IconBookmark size={16} aria-hidden />}
                className={"hidden sm:inline-flex"}
                onClick={() => void router.push("/captures/saved")}
              >
                {t("captures.saved.entry")}
              </Button>
              <ActionIcon
                variant={"subtle"}
                color={"gray"}
                size={36}
                radius={"xl"}
                aria-label={t("captures.saved.entry")}
                className={"sm:hidden"}
                onClick={() => void router.push("/captures/saved")}
              >
                <IconBookmark size={18} aria-hidden />
              </ActionIcon>
            </div>
          )}
          <CaptureFeedStories
            key={criteria}
            groups={feed.isLoading ? [] : groups}
            allowedUserIds={followedUserIds}
            viewerId={viewerId}
            onOpenUpload={onOpenUpload}
          />
        </>
      )}

      {feed.isLoading ? (
        <div className={"flex flex-col"}>
          {Array.from({ length: compact ? 2 : 3 }, (_, index) => (
            <FeedSkeleton key={index} />
          ))}
        </div>
      ) : feed.isError && visibleGroups.length === 0 ? (
        <ListEmptyState
          icon={<IconPhotoScan size={28} stroke={1.5} aria-hidden />}
          title={t("common.error")}
          action={
            <Button
              variant={"default"}
              size={"sm"}
              onClick={() => feed.refetch()}
            >
              {t("actions.retry")}
            </Button>
          }
        />
      ) : visibleGroups.length === 0 ? (
        <ListEmptyState
          icon={<IconPhotoScan size={28} stroke={1.5} aria-hidden />}
          title={
            criteria === "following"
              ? t("captures.feed.emptyFollowing")
              : t("captures.edge.emptyTitle")
          }
          description={
            criteria === "following"
              ? undefined
              : t("captures.edge.emptyDescription")
          }
        />
      ) : (
        <div className={"flex flex-col"}>
          {visibleGroups.map((group) => (
            <CaptureFeedCard
              key={group.id}
              group={group}
              onOpenViewer={onOpenViewer}
            />
          ))}
        </div>
      )}

      {!compact &&
        visibleGroups.length > 0 &&
        (feed.isFetchNextPageError ? (
          <div className={"flex justify-center py-2"}>
            <Button
              variant={"default"}
              size={"sm"}
              loading={feed.isFetchingNextPage}
              onClick={() => void feed.fetchNextPage()}
            >
              {t("actions.retry")}
            </Button>
          </div>
        ) : (
          loaderReady &&
          (feed.hasNextPage || feed.isFetchingNextPage) && (
            <SimpleInfiniteLoader
              key={groupsKey}
              rootMargin={FEED_PREFETCH_MARGIN}
              hasNextPage={Boolean(feed.hasNextPage)}
              isFetching={feed.isFetchingNextPage}
              fetchNextPage={async () => {
                if (feed.isFetchingNextPage) return;
                await feed.fetchNextPage();
              }}
            />
          )
        ))}
    </section>
  );
}
