import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  IconHeart,
  IconHeartFilled,
  IconMessageCircle,
  IconShare,
} from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  StatisticsSourceRequestDto,
  type CaptureResponseDto,
  type FeedPostDto,
} from "@repo/wrapper/server";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { ItemDropdown } from "#@/components/general/input/ItemDropdown/ItemDropdown";
import { usePostActions } from "#@/components/posts/hooks/usePostActions";
import {
  useItemStatistics,
  type ItemStatisticsData,
} from "#@/components/statistics/hooks/useItemStatistics";
import { useUserLike } from "#@/components/statistics/hooks/useUserLike";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { cn } from "#@/util";
import { formatCompactCount } from "../../captures/util/captureConstants";
import { patchFeedPostStatistics } from "../hooks/feedCache";
import { useShareLink } from "../hooks/useShareLink";
import { FeedCardHeader } from "./FeedCardHeader";
import { PostCaptureMosaic } from "./PostCaptureMosaic";

export interface PostFeedCardProps {
  post: FeedPostDto;
  layout: "web" | "mobile";
  /** For pages that are already about the game. */
  hideGame?: boolean;
  /** Opens the capture viewer at the clicked mosaic image. */
  onOpenViewer?: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  /** When the feed request that delivered `post` started (epoch ms). */
  feedFetchStartedAtRef?: RefObject<number>;
}

const CLAMPED_TEXT_HEIGHT_PX = 88; // 4 lines * 22px
const POST_PUBLIC_ORIGIN = "https://gamenode.app";

export function getFeedPostShareUrl(postId: string): string {
  return `${POST_PUBLIC_ORIGIN}/explore?postId=${encodeURIComponent(postId)}`;
}

const ACTION_CLASS =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2 text-sm font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

/**
 * Unified feed post card: shared author header, four-line clamped post text
 * (with "Read more" only when it really overflows, opening the full post and
 * comments dialog), the capture mosaic, and the post's own like/comment/share
 * actions.
 */
export function PostFeedCard({
  post,
  layout,
  hideGame = false,
  onOpenViewer,
  feedFetchStartedAtRef,
}: PostFeedCardProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const shareLink = useShareLink();
  const queryClient = useQueryClient();

  const content = post.content ?? "";
  const captures = post.captures ?? [];
  const author = post.author ?? {
    userId: post.profileUserId,
    username: "",
    avatarUrl: null,
    isSupporter: false,
  };
  const contextTitle = t("feed.card.postBy", {
    username: author.username,
  });

  const {
    translation,
    isOwnPost,
    dialogs,
    openComments,
    openReport,
    openRemove,
  } = usePostActions(post, {
    renderFullPost: (dialogTranslation, { closeComments }) => (
      <div className={"flex flex-col gap-3"}>
        <div className={"-mb-3"}>
          <FeedCardHeader
            author={author}
            createdAt={post.createdAt}
            game={hideGame ? null : post.game}
            playtimeMinutes={post.playtimeMinutesAtPost}
          />
        </div>
        {content && (
          <div
            data-slot="post-dialog-text"
            className={
              "text-foreground text-[15px] leading-[22px] [&_.tiptap]:text-[15px] [&_.tiptap]:leading-[22px] [&_p]:m-0 [&_p+p]:mt-1"
            }
          >
            <ContentTranslationSwap translation={dialogTranslation}>
              <RichTextContent content={content} allowImages />
            </ContentTranslationSwap>
          </div>
        )}
        {captures.length > 0 && (
          <PostCaptureMosaic
            captures={captures}
            layout={layout}
            gameName={post.game?.name}
            onOpen={(index) => {
              closeComments();
              onOpenViewer?.(captures, index, contextTitle);
            }}
          />
        )}
      </div>
    ),
  });

  const [overflowing, setOverflowing] = useState(false);
  const textRef = useRef<HTMLDivElement | null>(null);

  const measureOverflow = useCallback(() => {
    const element = textRef.current;
    if (!element) return;
    setOverflowing(element.scrollHeight > element.clientHeight + 1);
  }, []);

  useEffect(() => {
    measureOverflow();
  }, [content, measureOverflow]);

  useEffect(() => {
    const handleResize = () => measureOverflow();
    window.addEventListener("resize", handleResize);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && textRef.current) {
      observer = new ResizeObserver(() => measureOverflow());
      observer.observe(textRef.current);
    }
    return () => {
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
    };
  }, [measureOverflow]);

  // The feed provides likes, comments and the viewer's like state, so the
  // statistics query starts from a complete seed. A feed refetch replaces the
  // seed with its fresher counters instead of letting the old seed overwrite it.
  const initialStatistics = {
    likesCount: post.likesCount,
    isLiked: post.isLiked,
    commentsCount: post.commentsCount,
  };
  const [likesCount, isLiked, toggleLike] = useUserLike({
    sourceId: post.id,
    sourceType: StatisticsSourceRequestDto.sourceType.POST,
    initialStatistics,
  });
  const statistics = useItemStatistics(
    post.id,
    StatisticsSourceRequestDto.sourceType.POST,
    initialStatistics,
  );
  const commentsCount = statistics.data?.commentsCount ?? post.commentsCount;

  const postStatsRef = useRef({
    likesCount: post.likesCount,
    isLiked: post.isLiked,
    commentsCount: post.commentsCount,
  });

  useEffect(() => {
    const previous = postStatsRef.current;
    const next = {
      likesCount: post.likesCount,
      isLiked: post.isLiked,
      commentsCount: post.commentsCount,
    };
    if (
      previous.likesCount === next.likesCount &&
      previous.isLiked === next.isLiked &&
      previous.commentsCount === next.commentsCount
    ) {
      return;
    }
    postStatsRef.current = next;
    // A like or comment made while the request was in flight is newer than the
    // response: keep it and repair the feed cache instead.
    const local = queryClient.getQueryState<ItemStatisticsData>(
      statistics.queryKey,
    );
    const fetchStartedAt = feedFetchStartedAtRef?.current;
    if (
      local?.data &&
      fetchStartedAt &&
      local.dataUpdatedAt > fetchStartedAt
    ) {
      patchFeedPostStatistics(
        queryClient,
        post.id,
        {
          likesCount: local.data.likesCount,
          isLiked: local.data.isLiked,
          commentsCount: local.data.commentsCount,
        },
        viewerId ?? null,
      );
      return;
    }
    queryClient.setQueryData<ItemStatisticsData>(
      statistics.queryKey,
      (existing) => {
        if (!existing) return existing;
        if (
          existing.likesCount === next.likesCount &&
          existing.isLiked === next.isLiked &&
          existing.commentsCount === next.commentsCount
        ) {
          return existing;
        }
        return { ...existing, ...next };
      },
    );
  }, [
    post.likesCount,
    post.isLiked,
    post.commentsCount,
    post.id,
    viewerId,
    feedFetchStartedAtRef,
    queryClient,
    statistics.queryKey,
  ]);

  useEffect(() => {
    patchFeedPostStatistics(
      queryClient,
      post.id,
      {
        likesCount,
        isLiked,
        commentsCount,
      },
      viewerId ?? null,
    );
  }, [queryClient, post.id, viewerId, likesCount, isLiked, commentsCount]);

  const handleLike = () => {
    if (!viewerId) {
      void redirectToAuth();
      return;
    }
    toggleLike();
  };

  const sidePadding = layout === "mobile" ? "px-3" : undefined;

  const handleShareClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    void shareLink(getFeedPostShareUrl(post.id));
  };

  return (
    <article
      className={"min-w-0 py-4"}
      data-slot="post-feed-card"
    >
      {dialogs}
      <div className={sidePadding}>
        <FeedCardHeader
          author={author}
          createdAt={post.createdAt}
          game={hideGame ? null : post.game}
          playtimeMinutes={post.playtimeMinutesAtPost}
          captureCount={captures.length}
          menu={
            <ItemDropdown size={"md"} iconSize={18}>
              <ItemDropdown.ReportButton
                onClick={openReport}
                disabled={isOwnPost}
              />
              {isOwnPost && (
                <ItemDropdown.RemoveButton onClick={openRemove} />
              )}
            </ItemDropdown>
          }
        />

        {content && (
          <div className={cn(captures.length > 0 && "pb-3")}>
            <div
              ref={textRef}
              data-slot="post-text"
              className={
                "text-foreground text-[15px] leading-[22px] [&_.tiptap]:text-[15px] [&_.tiptap]:leading-[22px] [&_p]:m-0 [&_p+p]:mt-1"
              }
              style={{
                maxHeight: CLAMPED_TEXT_HEIGHT_PX,
                overflow: "hidden",
              }}
            >
              <ContentTranslationSwap translation={translation}>
                <RichTextContent content={content} allowImages />
              </ContentTranslationSwap>
            </div>
            {overflowing && (
              <button
                type={"button"}
                onClick={openComments}
                className={
                  "text-muted hover:text-foreground focus-visible:ring-focus mt-0.5 rounded-sm text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
                }
              >
                {t("feed.card.readMore")}
              </button>
            )}
            <ContentTranslationToggle translation={translation} className={"mt-1"} />
          </div>
        )}
      </div>

      {captures.length > 0 && (
        <PostCaptureMosaic
          captures={captures}
          layout={layout}
          gameName={post.game?.name}
          onOpen={(index) =>
            onOpenViewer?.(captures, index, contextTitle)
          }
        />
      )}

      <footer className={cn("pt-1", sidePadding)}>
        <div className={"flex h-11 items-center gap-1"}>
          <button
            type={"button"}
            onClick={handleLike}
            aria-pressed={isLiked}
            aria-label={t("actions.like")}
            className={cn(
              ACTION_CLASS,
              isLiked
                ? "text-[var(--gn-brand-light-text)]"
                : "text-muted hover:text-foreground",
            )}
          >
            {isLiked ? (
              <IconHeartFilled size={20} aria-hidden />
            ) : (
              <IconHeart size={20} aria-hidden />
            )}
            <span className={"tabular-nums"}>
              {formatCompactCount(likesCount, language)}
            </span>
          </button>
          <button
            type={"button"}
            onClick={openComments}
            aria-label={t("actions.viewComments")}
            className={cn(ACTION_CLASS, "text-muted hover:text-foreground")}
          >
            <IconMessageCircle size={20} aria-hidden />
            <span className={"tabular-nums"}>
              {formatCompactCount(commentsCount, language)}
            </span>
          </button>
          <button
            type={"button"}
            onClick={handleShareClick}
            aria-label={t("actions.share")}
            className={cn(ACTION_CLASS, "text-muted hover:text-foreground")}
          >
            <IconShare size={20} aria-hidden />
          </button>
        </div>
      </footer>
    </article>
  );
}
