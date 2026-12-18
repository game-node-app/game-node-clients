import { useRef, useState, type TouchEvent } from "react";
import { notifications } from "@mantine/notifications";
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
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { getProfilePublicUrl } from "#@/components/profile/util/profileUrl";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import { UserRoleBadge } from "#@/components/user-role/UserRoleBadge";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { cn, Link } from "#@/util";
import { CaptureMomentChip } from "../primitives/CaptureMomentChip";
import {
  formatCompactCount,
  formatCapturePlaytimeHours,
  getCaptureImageUrl,
} from "../util/captureConstants";
import {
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
}

const ACTION_CLASS =
  "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium transition-colors hover:bg-paper-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";
const NAV_BUTTON_CLASS =
  "bg-media-scrim/70 text-media media-ink hover:bg-media-scrim focus-visible:ring-focus absolute top-1/2 z-20 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 sm:grid";

/** `agora`, `há 2 horas`, `há 3 dias`; localized with `Intl.RelativeTimeFormat`. */
function formatRelativeTime(dateISO: string, language: string): string {
  const timestamp = new Date(dateISO).getTime();
  if (!Number.isFinite(timestamp)) return "";

  const diffSeconds = Math.round((timestamp - Date.now()) / 1000);
  const absolute = Math.abs(diffSeconds);
  const formatter = new Intl.RelativeTimeFormat(language, {
    numeric: "auto",
  });

  if (absolute < 60) return formatter.format(diffSeconds, "second");
  if (absolute < 3600)
    return formatter.format(Math.round(diffSeconds / 60), "minute");
  if (absolute < 86400) {
    return formatter.format(Math.round(diffSeconds / 3600), "hour");
  }
  if (absolute < 604800) {
    return formatter.format(Math.round(diffSeconds / 86400), "day");
  }
  if (absolute < 2629800) {
    return formatter.format(Math.round(diffSeconds / 2592000), "month");
  }

  return formatter.format(Math.round(diffSeconds / 31536000), "year");
}

/**
 * M5 feed card: author header, game cover, spoiler veil, swipeable media
 * carousel with per-capture like/comment/share/save actions. The caption and
 * moments follow the active capture of the carousel.
 */
export function CaptureFeedCard({ group, onOpenViewer }: CaptureFeedCardProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const viewerId = useUserId();
  // The avatar already reads this profile; the share action reuses it for the
  // author's public address (`/<slug>`) instead of the id page.
  const authorProfile = useUserProfile(group.author.userId);
  const likeMutation = useToggleCaptureLikeMutation();
  const saveMutation = useToggleCaptureSaveMutation();
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [activeIndexState, setActiveIndexState] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const captures = group.captures;
  const activeIndex = Math.min(
    activeIndexState,
    Math.max(captures.length - 1, 0),
  );
  const active = captures[activeIndex];

  const captionTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION,
    sourceId: active?.id,
    content: active?.caption,
    authorId: active?.profileUserId,
  });

  if (!active) return null;

  const isOwner = active.profileUserId === viewerId;
  const mediaCount = captures.length;
  const gameName =
    active.game?.name ?? group.game?.name ?? t("captures.common.unknownGame");
  const imageSource = getCaptureImageUrl(active.imageUrl || active.storageKey);
  const gameCover = getCaptureImageUrl(group.game?.coverUrl);
  const playtimeHours = formatCapturePlaytimeHours(
    group.playtimeMinutesAtCapture ?? active.playtimeMinutesAtCapture,
  );
  const publishedAt = formatRelativeTime(group.createdAt, language);
  const subtitle = [
    group.game?.name,
    playtimeHours != null
      ? t("captures.common.atHours", { hours: playtimeHours })
      : null,
    publishedAt || null,
  ]
    .filter(Boolean)
    .join(" · ");
  const spoilerHidden = active.viewerShouldBlur && !revealedIds.has(active.id);
  const thresholdHours = formatCapturePlaytimeHours(
    active.spoilerThresholdMinutes,
  );
  const viewerHours = formatCapturePlaytimeHours(active.viewerPlaytimeMinutes);
  const spoilerSubtitle =
    thresholdHours != null && viewerHours != null
      ? t("captures.feed.spoilerSubtitle", {
          threshold: thresholdHours,
          viewerHours,
        })
      : t("captures.feed.spoilerSubtitleNoHours");
  const contextTitle = t("captures.viewer.galleryOf", {
    username: group.author.username,
  });
  const shareUrl = getProfilePublicUrl(
    authorProfile.data ?? { userId: group.author.userId },
  );

  const goTo = (index: number) => {
    if (mediaCount === 0) return;
    setActiveIndexState(((index % mediaCount) + mediaCount) % mediaCount);
  };

  const revealSpoiler = () => {
    setRevealedIds((previous) => {
      const next = new Set(previous);
      next.add(active.id);
      return next;
    });
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartX.current;
    const end = event.changedTouches[0]?.clientX;
    touchStartX.current = null;

    if (start == null || end == null || mediaCount < 2) return;
    const delta = end - start;
    if (Math.abs(delta) < 40) return;

    goTo(activeIndex + (delta < 0 ? 1 : -1));
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      notifications.show({ message: t("captures.common.linkCopied") });
    } catch {
      notifications.show({
        color: "red",
        message: t("profile.overview.copyFailed"),
      });
    }
  };

  return (
    <article
      className={
        "bg-paper-2 border-line min-w-0 overflow-hidden rounded-md border"
      }
      data-slot="capture-feed-card"
    >
      <header className={"flex items-start gap-3 p-3 sm:p-4"}>
        <Link
          href={`/profile/${group.author.userId}`}
          className={"shrink-0"}
          aria-label={group.author.username}
        >
          <UserAvatar
            userId={group.author.userId}
            size={38}
            radius={"xl"}
            src={getCaptureImageUrl(group.author.avatarUrl)}
            name={group.author.username}
          />
        </Link>
        <div className={"min-w-0 flex-1"}>
          <p className={"text-foreground m-0 flex flex-wrap items-center gap-x-1.5 text-sm leading-snug"}>
            <Link
              href={`/profile/${group.author.userId}`}
              className={"font-semibold hover:underline"}
            >
              {group.author.username}
            </Link>
            <UserRoleBadge roles={authorProfile.data?.roles} />
            <span className={"text-muted font-normal"}>
              {mediaCount > 1
                ? t("captures.feed.publishedMultiple", { count: mediaCount })
                : t("captures.feed.publishedOne")}
            </span>
          </p>
          {subtitle && (
            <p className={"text-muted m-0 mt-0.5 truncate text-xs"}>
              {subtitle}
            </p>
          )}
        </div>
        {group.game && (
          <Link
            href={`/game/${group.game.id}`}
            aria-label={group.game.name}
            className={
              "border-line bg-paper-3 block h-12 w-9 shrink-0 overflow-hidden rounded-md border"
            }
          >
            {gameCover ? (
              <img
                src={gameCover}
                alt={group.game.name}
                loading={"lazy"}
                decoding={"async"}
                className={"h-full w-full object-cover"}
              />
            ) : (
              <span
                className={"text-muted grid h-full w-full place-items-center"}
              >
                <IconPhoto size={14} aria-hidden />
              </span>
            )}
          </Link>
        )}
      </header>

      {spoilerHidden ? (
        <div className={"px-3 pb-3 sm:px-4 sm:pb-4"}>
          <button
            type={"button"}
            onClick={revealSpoiler}
            className={
              "bg-paper-2 border-line focus-visible:ring-focus block w-full cursor-pointer rounded-md border p-6 text-center focus-visible:outline-none focus-visible:ring-2"
            }
          >
            <IconEyeOff
              size={22}
              className={"text-muted mx-auto"}
              aria-hidden
            />
            <span
              className={"text-foreground mt-2 block text-sm font-semibold"}
            >
              {t("captures.feed.spoilerTitle", { game: gameName })}
            </span>
            <span className={"text-muted mt-1 block text-xs"}>
              {spoilerSubtitle}
            </span>
          </button>
        </div>
      ) : (
        <>
          <div
            className={
              "bg-paper-3 relative mx-3 aspect-video overflow-hidden rounded-sm sm:mx-4"
            }
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <button
              type={"button"}
              onClick={() => onOpenViewer(captures, activeIndex, contextTitle)}
              aria-label={active.caption ?? gameName}
              className={
                "focus-visible:ring-focus absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2"
              }
            >
              {imageSource ? (
                <img
                  src={imageSource}
                  alt={active.caption ?? gameName}
                  loading={"lazy"}
                  decoding={"async"}
                  className={"h-full w-full object-cover"}
                />
              ) : (
                <span
                  className={"text-muted grid h-full w-full place-items-center"}
                >
                  <IconPhoto size={28} stroke={1.5} aria-hidden />
                </span>
              )}
            </button>

            {mediaCount > 1 && (
              <>
                <span
                  className={
                    "bg-media-scrim/75 text-media media-ink absolute right-2 top-2 z-20 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums backdrop-blur-sm"
                  }
                >
                  {activeIndex + 1}/{mediaCount}
                </span>
                <button
                  type={"button"}
                  onClick={() => goTo(activeIndex - 1)}
                  aria-label={t("captures.viewer.position", {
                    current: ((activeIndex - 1 + mediaCount) % mediaCount) + 1,
                    total: mediaCount,
                  })}
                  title={t("captures.viewer.shortcutNavigate")}
                  className={cn(NAV_BUTTON_CLASS, "left-2")}
                >
                  <IconChevronLeft size={18} aria-hidden />
                </button>
                <button
                  type={"button"}
                  onClick={() => goTo(activeIndex + 1)}
                  aria-label={t("captures.viewer.position", {
                    current: ((activeIndex + 1) % mediaCount) + 1,
                    total: mediaCount,
                  })}
                  title={t("captures.viewer.shortcutNavigate")}
                  className={cn(NAV_BUTTON_CLASS, "right-2")}
                >
                  <IconChevronRight size={18} aria-hidden />
                </button>
              </>
            )}
          </div>

          {mediaCount > 1 && (
            <div className={"mt-2 flex items-center justify-center gap-1.5"}>
              {captures.map((capture, index) => (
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
                    "focus-visible:ring-focus h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2",
                    index === activeIndex
                      ? "bg-brand w-4"
                      : "bg-paper-4 hover:bg-line-strong w-1.5",
                  )}
                />
              ))}
            </div>
          )}
        </>
      )}

      <footer className={"p-3 sm:p-4"}>
        {active.caption && (
          <div>
            <ContentTranslationSwap translation={captionTranslation}>
              <p className={"text-foreground m-0 text-sm"}>
                {captionTranslation.content}
              </p>
            </ContentTranslationSwap>
            <ContentTranslationToggle
              translation={captionTranslation}
              className={"mt-1"}
            />
          </div>
        )}
        {active.moments.length > 0 && (
          <div className={"mt-2 flex flex-wrap gap-1.5"}>
            {active.moments.slice(0, 3).map((moment) => (
              <CaptureMomentChip key={moment} moment={moment} size={"xs"} />
            ))}
          </div>
        )}
        <div className={"mt-3 flex items-center gap-1"}>
          <button
            type={"button"}
            onClick={() =>
              likeMutation.mutate({
                captureId: active.id,
                liked: !active.isLikedByViewer,
              })
            }
            aria-pressed={active.isLikedByViewer}
            aria-label={t("actions.like")}
            disabled={likeMutation.isPending}
            className={cn(
              ACTION_CLASS,
              active.isLikedByViewer
                ? "text-brand-4"
                : "text-muted hover:text-foreground",
            )}
          >
            {active.isLikedByViewer ? (
              <IconHeartFilled size={16} aria-hidden />
            ) : (
              <IconHeart size={16} aria-hidden />
            )}
            <span className={"tabular-nums"}>
              {formatCompactCount(active.likesCount, language)}
            </span>
          </button>
          <button
            type={"button"}
            onClick={() => onOpenViewer(captures, activeIndex, contextTitle)}
            aria-label={t("actions.viewComments")}
            className={cn(ACTION_CLASS, "text-muted hover:text-foreground")}
          >
            <IconMessageCircle size={16} aria-hidden />
            <span className={"tabular-nums"}>
              {formatCompactCount(active.commentsCount, language)}
            </span>
          </button>
          <button
            type={"button"}
            onClick={handleShare}
            aria-label={t("actions.share")}
            className={cn(ACTION_CLASS, "text-muted hover:text-foreground")}
          >
            <IconShare size={16} aria-hidden />
          </button>
          <span className={"flex-1"} />
          {!isOwner && (
            <button
              type={"button"}
              onClick={() =>
                saveMutation.mutate({
                  captureId: active.id,
                  saved: !active.isSavedByViewer,
                })
              }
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
                  ? "text-brand-4"
                  : "text-muted hover:text-foreground",
              )}
            >
              {active.isSavedByViewer ? (
                <IconBookmarkFilled size={16} aria-hidden />
              ) : (
                <IconBookmark size={16} aria-hidden />
              )}
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
