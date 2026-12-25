import { useState, type KeyboardEvent } from "react";
import { Collapse } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  IconBookmark,
  IconBookmarkFilled,
  IconChevronLeft,
  IconChevronRight,
  IconEyeOff,
  IconHeart,
  IconHeartFilled,
  IconMessageCircle,
  IconPhoto,
  IconShare,
} from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  type CaptureFeedGroupDto,
  type CaptureResponseDto,
  CreateReportRequestDto,
} from "@repo/wrapper/server";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { ActionConfirm } from "#@/components/general/ActionConfirm";
import { ItemDropdown } from "#@/components/general/input/ItemDropdown/ItemDropdown";
import { ReportCreateFormModal } from "#@/components/report/modal/ReportCreateFormModal";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { FeedCardHeader } from "#@/components/feed/cards/FeedCardHeader";
import { LikedByLine } from "#@/components/feed/cards/LikedByLine";
import { useShareLink } from "#@/components/feed/hooks/useShareLink";
import { getCaptureMediaRatio } from "#@/components/feed/cards/mediaRatio";
import { cn, Link } from "#@/util";
import { useSwipeCarousel } from "./useSwipeCarousel";
import { CaptureMomentChip } from "../primitives/CaptureMomentChip";
import { CaptureFeedComments } from "./CaptureFeedComments";
import { DoubleTapHeart } from "../../feed/cards/DoubleTapHeart";
import { useDoubleTapLike } from "../../feed/hooks/useDoubleTapLike";
import {
  formatCompactCount,
  formatCapturePlaytimeHours,
  getCaptureImageUrl,
  getCaptureShareUrl,
} from "../util/captureConstants";
import {
  useDeleteCaptureMutation,
  useToggleCaptureLikeMutation,
  useToggleCaptureSaveMutation,
} from "../hooks/useCaptureMutations";

export interface CaptureFeedCardProps {
  group: CaptureFeedGroupDto;
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  /** Feed layout; defaults to the viewport media query for the legacy feed. */
  layout?: "web" | "mobile";
}

const ACTION_CLASS =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2 text-sm font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

/**
 * Capture group feed card: author header, spoiler veil, media carousel with
 * desktop arrows/keyboard navigation, capture actions, moments and caption.
 */
export function CaptureFeedCard({
  group,
  onOpenViewer,
  layout: layoutProp,
}: CaptureFeedCardProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const shareLink = useShareLink();
  const likeMutation = useToggleCaptureLikeMutation();
  const saveMutation = useToggleCaptureSaveMutation();
  const deleteCaptureMutation = useDeleteCaptureMutation();
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [activeIndexState, setActiveIndexState] = useState(0);
  const [commentsOpened, setCommentsOpened] = useState(false);
  const [reportOpened, setReportOpened] = useState(false);
  const [removeOpened, setRemoveOpened] = useState(false);
  const [reportedCommentId, setReportedCommentId] = useState<string | null>(
    null,
  );
  const isDesktopQuery = useMediaQuery("(min-width: 48em)", false);
  const layout = layoutProp ?? (isDesktopQuery ? "web" : "mobile");

  const captures = group.captures;
  const activeIndex = Math.min(
    activeIndexState,
    Math.max(captures.length - 1, 0),
  );
  const active = captures[activeIndex];

  const swipe = useSwipeCarousel(
    activeIndex,
    captures.length,
    setActiveIndexState,
  );

  const captionTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION,
    sourceId: active?.id,
    content: active?.caption,
    authorId: active?.profileUserId,
  });

  const { handleTap, heartKey } = useDoubleTapLike(layout === "mobile");

  if (!active) return null;

  const isOwner = active.profileUserId === viewerId;
  const mediaCount = captures.length;
  const activeRatio = getCaptureMediaRatio(active);
  const gameName =
    active.game?.name ?? group.game?.name ?? t("captures.common.unknownGame");
  const spoilerHidden = active.viewerShouldBlur && !revealedIds.has(active.id);
  const thresholdHours = formatCapturePlaytimeHours(
    active.spoilerThresholdMinutes,
  );
  const viewerHours = formatCapturePlaytimeHours(active.viewerPlaytimeMinutes);
  const spoilerHoursLine =
    thresholdHours != null && viewerHours != null
      ? t("feed.card.spoilerHours", {
          threshold: thresholdHours,
          viewerHours,
        })
      : null;
  const contextTitle = t("captures.viewer.galleryOf", {
    username: group.author.username,
  });

  const goTo = (index: number) => {
    if (mediaCount === 0) return;
    setActiveIndexState(((index % mediaCount) + mediaCount) % mediaCount);
  };

  const stepMedia = (delta: number) => {
    const next = activeIndex + delta;
    if (next < 0 || next >= mediaCount) return;
    setActiveIndexState(next);
  };

  const openViewer = () => onOpenViewer(captures, activeIndex, contextTitle);

  const revealSpoiler = () => {
    setRevealedIds((previous) => {
      const next = new Set(previous);
      next.add(active.id);
      return next;
    });
  };

  const handleMediaKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepMedia(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepMedia(1);
    }
  };

  const handleLike = () => {
    if (!viewerId) {
      void redirectToAuth();
      return;
    }
    likeMutation.mutate({
      captureId: active.id,
      liked: !active.isLikedByViewer,
    });
  };

  const likeOnDoubleTap = () => {
    if (!active.isLikedByViewer && !likeMutation.isPending) handleLike();
  };

  const handleSave = () => {
    if (!viewerId) {
      void redirectToAuth();
      return;
    }
    saveMutation.mutate({
      captureId: active.id,
      saved: !active.isSavedByViewer,
    });
  };

  const mediaWrapperClass = cn(
    "relative mx-auto w-full overflow-hidden",
    layout === "web" ? "border-line rounded-lg border" : "rounded-none",
    "bg-paper-3",
  );
  const sidePadding = layout === "mobile" ? "px-3" : undefined;

  return (
    <article className={"min-w-0 py-4"} data-slot="capture-feed-card">
      <ReportCreateFormModal
        opened={reportOpened}
        onClose={() => setReportOpened(false)}
        sourceId={active.id}
        sourceType={CreateReportRequestDto.sourceType.CAPTURE}
      />
      <ActionConfirm
        opened={removeOpened}
        onClose={() => setRemoveOpened(false)}
        title={t("captures.common.delete")}
        onConfirm={() => deleteCaptureMutation.mutate({ captureId: active.id })}
      />
      <div className={sidePadding}>
        <FeedCardHeader
          author={group.author}
          createdAt={group.createdAt}
          game={active.game ?? group.game}
          playtimeMinutes={
            group.playtimeMinutesAtCapture ?? active.playtimeMinutesAtCapture
          }
          captureCount={mediaCount}
          menu={
            <ItemDropdown size={"md"} iconSize={18}>
              <ItemDropdown.ReportButton
                onClick={() => setReportOpened(true)}
                disabled={isOwner}
              />
              {isOwner && (
                <ItemDropdown.RemoveButton
                  onClick={() => setRemoveOpened(true)}
                />
              )}
            </ItemDropdown>
          }
        />
      </div>

      {spoilerHidden ? (
        <div
          data-slot="capture-media"
          className={mediaWrapperClass}
          style={{ aspectRatio: activeRatio }}
        >
          <button
            type={"button"}
            onClick={revealSpoiler}
            className={
              "focus-visible:ring-focus grid h-full w-full cursor-pointer place-content-center p-6 text-center focus-visible:outline-none focus-visible:ring-2"
            }
          >
            <IconEyeOff
              size={22}
              className={"text-muted mx-auto"}
              aria-hidden
            />
            <span
              className={"text-foreground mt-2 block text-base font-semibold"}
            >
              {t("captures.feed.spoilerTitle", { game: gameName })}
            </span>
            {spoilerHoursLine ? (
              <span className={"text-muted mt-1 block text-[13px]"}>
                {spoilerHoursLine}
              </span>
            ) : null}
            <span className={"text-muted mt-0.5 block text-[13px] font-medium"}>
              {t("feed.card.spoilerReveal")}
            </span>
          </button>
        </div>
      ) : (
        <div
          data-slot="capture-media"
          tabIndex={0}
          onKeyDown={handleMediaKeyDown}
          className={cn(mediaWrapperClass, "touch-pan-y select-none")}
          style={{ aspectRatio: activeRatio }}
          {...swipe.handlers}
        >
          <button
            type={"button"}
            onClick={(event) =>
              handleTap(event, active.id, openViewer, likeOnDoubleTap)
            }
            aria-label={active.caption ?? gameName}
            className={
              "focus-visible:ring-focus absolute inset-0 z-10 touch-manipulation focus-visible:outline-none focus-visible:ring-2"
            }
          >
            <span
              className={cn(
                "flex h-full w-full",
                !swipe.dragging &&
                  "transition-transform duration-300 ease-out motion-reduce:transition-none",
              )}
              style={swipe.trackStyle}
            >
              {captures.map((capture, index) => {
                const near = Math.abs(index - activeIndex) <= 1;
                const veiled =
                  capture.viewerShouldBlur && !revealedIds.has(capture.id);
                const source = getCaptureImageUrl(
                  capture.imageUrl || capture.storageKey,
                );
                return (
                  <span
                    key={capture.id}
                    aria-hidden={index !== activeIndex}
                    className={
                      "text-muted grid h-full w-full shrink-0 place-items-center overflow-hidden"
                    }
                  >
                    {veiled ? (
                      <IconEyeOff size={28} stroke={1.5} aria-hidden />
                    ) : near && source ? (
                      <img
                        src={source}
                        alt={capture.caption ?? gameName}
                        width={capture.width > 0 ? capture.width : undefined}
                        height={capture.height > 0 ? capture.height : undefined}
                        loading={"lazy"}
                        decoding={"async"}
                        draggable={false}
                        className={
                          "pointer-events-none h-full w-full select-none object-cover"
                        }
                      />
                    ) : (
                      <IconPhoto size={28} stroke={1.5} aria-hidden />
                    )}
                  </span>
                );
              })}
            </span>
          </button>
          <DoubleTapHeart playKey={heartKey} />
          {mediaCount > 1 && (
            <span
              className={
                "bg-media-scrim/75 text-media media-ink absolute left-2 top-2 z-20 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums backdrop-blur-sm"
              }
            >
              {activeIndex + 1}/{mediaCount}
            </span>
          )}

          {layout !== "mobile" && mediaCount > 1 && activeIndex > 0 && (
            <button
              type={"button"}
              onClick={() => stepMedia(-1)}
              aria-label={t("feed.card.previousCapture")}
              className={
                "bg-media-scrim/75 text-media media-ink hover:bg-media-scrim/90 focus-visible:ring-focus absolute left-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 sm:grid"
              }
            >
              <IconChevronLeft size={20} aria-hidden />
            </button>
          )}
          {layout !== "mobile" &&
            mediaCount > 1 &&
            activeIndex < mediaCount - 1 && (
              <button
                type={"button"}
                onClick={() => stepMedia(1)}
                aria-label={t("feed.card.nextCapture")}
                className={
                  "bg-media-scrim/75 text-media media-ink hover:bg-media-scrim/90 focus-visible:ring-focus absolute right-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 sm:grid"
                }
              >
                <IconChevronRight size={20} aria-hidden />
              </button>
            )}
        </div>
      )}

      <footer className={cn("pt-1", sidePadding)}>
        <div className={"grid h-11 grid-cols-[1fr_auto_1fr] items-center"}>
          <div className={"flex items-center gap-1"}>
            <button
              type={"button"}
              onClick={handleLike}
              aria-pressed={active.isLikedByViewer}
              aria-label={t("actions.like")}
              disabled={likeMutation.isPending}
              className={cn(
                ACTION_CLASS,
                active.isLikedByViewer
                  ? "text-brand hover:text-brand"
                  : "text-muted hover:text-foreground",
              )}
            >
              {active.isLikedByViewer ? (
                <IconHeartFilled size={20} aria-hidden />
              ) : (
                <IconHeart size={20} aria-hidden />
              )}
              <span className={"tabular-nums"}>
                {formatCompactCount(active.likesCount, language)}
              </span>
            </button>
            <button
              type={"button"}
              onClick={() => setCommentsOpened((previous) => !previous)}
              aria-label={t("actions.viewComments")}
              aria-expanded={commentsOpened}
              className={cn(ACTION_CLASS, "text-muted hover:text-foreground")}
            >
              <IconMessageCircle size={20} aria-hidden />
              <span className={"tabular-nums"}>
                {formatCompactCount(active.commentsCount, language)}
              </span>
            </button>
            <button
              type={"button"}
              onClick={() => void shareLink(getCaptureShareUrl(active.id))}
              aria-label={t("actions.share")}
              className={cn(ACTION_CLASS, "text-muted hover:text-foreground")}
            >
              <IconShare size={20} aria-hidden />
            </button>
          </div>
          <div className={"flex items-center justify-center gap-1"}>
            {!spoilerHidden &&
              mediaCount > 1 &&
              captures.map((capture, index) => (
                <button
                  key={capture.id}
                  type={"button"}
                  onClick={() => goTo(index)}
                  aria-label={t("captures.viewer.position", {
                    current: index + 1,
                    total: mediaCount,
                  })}
                  aria-current={index === activeIndex}
                  className={cn(
                    "focus-visible:ring-focus shrink-0 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2",
                    index === activeIndex
                      ? "bg-brand h-[7px] w-[7px]"
                      : "bg-muted/70 hover:bg-muted h-[5px] w-[5px]",
                  )}
                />
              ))}
          </div>
          <div className={"flex items-center justify-end"}>
            {!isOwner && (
              <button
                type={"button"}
                onClick={handleSave}
                aria-pressed={active.isSavedByViewer}
                aria-label={
                  active.isSavedByViewer
                    ? t("captures.saved.unsave")
                    : t("captures.saved.save")
                }
                disabled={saveMutation.isPending}
                className={cn(
                  ACTION_CLASS,
                  active.isSavedByViewer
                    ? "text-brand hover:text-brand"
                    : "text-muted hover:text-foreground",
                )}
              >
                {active.isSavedByViewer ? (
                  <IconBookmarkFilled size={20} aria-hidden />
                ) : (
                  <IconBookmark size={20} aria-hidden />
                )}
              </button>
            )}
          </div>
        </div>
        <LikedByLine
          likers={active.likedByFollowing}
          likesCount={active.likesCount}
        />
        {active.moments.length > 0 && (
          <div className={"mt-1 flex flex-wrap gap-1.5"}>
            {active.moments.slice(0, 3).map((moment) => (
              <CaptureMomentChip
                key={moment}
                moment={moment}
                size={"xs"}
                className={"h-auto px-2.5 py-[5px] text-xs"}
              />
            ))}
          </div>
        )}
        {active.caption && (
          <div className={"mt-2"}>
            <ContentTranslationSwap translation={captionTranslation}>
              <p className={"text-foreground m-0 text-sm"}>
                <Link
                  href={`/profile/${group.author.userId}`}
                  className={"mr-1.5 font-semibold hover:underline"}
                >
                  {group.author.username}
                </Link>
                {captionTranslation.content}
              </p>
            </ContentTranslationSwap>
            <ContentTranslationToggle
              translation={captionTranslation}
              className={"mt-1"}
            />
          </div>
        )}
        <Collapse expanded={commentsOpened} keepMounted={false}>
          <CaptureFeedComments
            captureId={active.id}
            commentsCount={active.commentsCount}
            viewerId={viewerId}
            onReportComment={setReportedCommentId}
          />
        </Collapse>
      </footer>
      <ReportCreateFormModal
        opened={reportedCommentId !== null}
        onClose={() => setReportedCommentId(null)}
        sourceId={reportedCommentId ?? ""}
        sourceType={CreateReportRequestDto.sourceType.CAPTURE_COMMENT}
      />
    </article>
  );
}
