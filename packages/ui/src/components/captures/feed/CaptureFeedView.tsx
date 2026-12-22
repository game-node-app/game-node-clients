import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ActionIcon, Button, Skeleton, Tabs } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  IconBookmark,
  IconCloudUpload,
  IconPhotoScan,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { SimpleInfiniteLoader } from "#@/components/feed/SimpleInfiniteLoader";
import { cn, useRouter } from "#@/util";
import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { useCaptureFeed } from "../hooks/useCaptureFeed";
import type { CaptureFeedCriteria } from "../util/captureConstants";
import { DEFAULT_CAPTURE_FEED_CRITERIA } from "../util/captureConstants";
import { CaptureFeedCard } from "./CaptureFeedCard";

/** Start fetching the next page roughly one viewport before the end of the feed. */
const FEED_PREFETCH_MARGIN = "0px 0px 100% 0px";

export interface CaptureFeedViewProps {
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  onOpenUpload?: () => void;
  /** Inline draft, shown right below the header. */
  composer?: ReactNode;
  /** The page already offers upload in a side rail from `xl`. */
  hideUploadOnXl?: boolean;
  /** The page already offers a floating upload button on small screens. */
  hideUploadOnSmall?: boolean;
  /** Controls the active tab from outside, so side content can follow it. */
  criteria?: CaptureFeedCriteria;
  onCriteriaChange?: (criteria: CaptureFeedCriteria) => void;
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
  composer,
  hideUploadOnXl = false,
  hideUploadOnSmall = false,
  criteria: controlledCriteria,
  onCriteriaChange,
  compact = false,
}: CaptureFeedViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const viewerId = useUserId();
  const [localCriteria, setLocalCriteria] = useState<CaptureFeedCriteria>(
    DEFAULT_CAPTURE_FEED_CRITERIA,
  );
  const selectedCriteria = controlledCriteria ?? localCriteria;
  const setSelectedCriteria = onCriteriaChange ?? setLocalCriteria;
  const criteria: CaptureFeedCriteria =
    compact || !viewerId ? DEFAULT_CAPTURE_FEED_CRITERIA : selectedCriteria;
  const feed = useCaptureFeed(criteria);
  const isMobileViewport = useMediaQuery("(max-width: 48em)", false);

  const groups = useMemo(
    () => feed.data?.pages.flatMap((page) => page.data) ?? [],
    [feed.data],
  );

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
            onClick={() => router.push("/explore")}
          >
            {t("captures.feed.seeAll")}
          </Button>
        </div>
      ) : (
        (viewerId || onOpenUpload) && (
          <header
            className={
              "border-line bg-body sticky top-[var(--app-shell-header-offset,0px)] z-[90] flex min-h-14 items-stretch gap-1 border-b max-sm:mx-[calc(50%-50vw)] max-sm:px-3 xl:top-0 xl:z-[101]"
            }
          >
            {viewerId ? (
              <Tabs
                value={criteria}
                onChange={(value) =>
                  setSelectedCriteria(
                    value === "following"
                      ? "following"
                      : DEFAULT_CAPTURE_FEED_CRITERIA,
                  )
                }
                className={"min-w-0 flex-1"}
                classNames={{
                  list: "h-full before:hidden",
                  tab: "h-full text-base font-semibold",
                }}
              >
                <Tabs.List grow>
                  <Tabs.Tab value={DEFAULT_CAPTURE_FEED_CRITERIA}>
                    {t("captures.feed.allTab")}
                  </Tabs.Tab>
                  <Tabs.Tab value={"following"}>
                    {t("captures.feed.followingTab")}
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs>
            ) : (
              <span className={"flex-1"} />
            )}
            <div className={"flex items-center gap-1"}>
              {viewerId && (
                <ActionIcon
                  variant={"subtle"}
                  color={"gray"}
                  size={36}
                  radius={"xl"}
                  aria-label={t("captures.saved.entry")}
                  title={t("captures.saved.entry")}
                  onClick={() => void router.push("/captures/saved")}
                >
                  <IconBookmark size={18} aria-hidden />
                </ActionIcon>
              )}
              {onOpenUpload && (
                <ActionIcon
                  size={36}
                  radius={"xl"}
                  aria-label={t("captures.common.upload")}
                  title={t("captures.common.upload")}
                  className={cn(
                    hideUploadOnXl && "xl:hidden",
                    hideUploadOnSmall && "max-md:hidden",
                  )}
                  onClick={onOpenUpload}
                >
                  <IconCloudUpload size={18} aria-hidden />
                </ActionIcon>
              )}
            </div>
          </header>
        )
      )}

      {composer}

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
              layout={isMobileViewport ? "mobile" : "web"}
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
