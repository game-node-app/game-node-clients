import { Avatar } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import {
  IconClock,
  IconEyeOff,
  IconHeart,
  IconMessageCircle,
  IconPin,
} from "@tabler/icons-react";
import { CaptureContextBadge } from "#@/components/captures/primitives/CaptureContextBadge";
import { getCaptureMomentLabelKey } from "#@/components/captures/primitives/CaptureMomentChip";
import {
  formatCapturePlaytimeHours,
  formatCompactCount,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { cn, Link } from "#@/util";

export interface GameCaptureCardProps {
  capture: CaptureResponseDto;
  /** "No spoilers" switch: when off even `viewerShouldBlur` captures stay clear. */
  blurSpoilers: boolean;
  revealed: boolean;
  onReveal: (capture: CaptureResponseDto) => void;
  onOpen: (capture: CaptureResponseDto) => void;
  onLikeToggle: (capture: CaptureResponseDto) => void;
}

function formatAspectRatio(capture: CaptureResponseDto): string {
  if (
    Number.isFinite(capture.width) &&
    Number.isFinite(capture.height) &&
    capture.width > 0 &&
    capture.height > 0
  ) {
    return `${capture.width} / ${capture.height}`;
  }

  return "16 / 9";
}

function getInitials(name: string): string {
  return name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/**
 * One tile of the game page captures masonry: the image keeps the capture's
 * own aspect ratio, the context badge carries the moment plus playtime, the
 * pin marks showcase picks and the author row owns the like toggle. Hovering
 * (desktop) reveals the viewer entry with the reaction counts.
 */
export function GameCaptureCard({
  capture,
  blurSpoilers,
  revealed,
  onReveal,
  onOpen,
  onLikeToggle,
}: GameCaptureCardProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();

  const imageSource = getCaptureImageUrl(
    capture.imageUrl || capture.storageKey,
  );
  const authorName = capture.author?.username ?? capture.profileUserId;
  const authorId = capture.author?.userId ?? capture.profileUserId;
  const spoilerHidden = blurSpoilers && capture.viewerShouldBlur && !revealed;

  const primaryMoment = capture.moments[0];
  const momentLabel = primaryMoment
    ? t(getCaptureMomentLabelKey(primaryMoment))
    : undefined;
  const playtimeHours = formatCapturePlaytimeHours(
    capture.playtimeMinutesAtCapture,
  );

  const contextText =
    momentLabel != undefined && playtimeHours != null
      ? t("game.page.captures.contextBadge", {
          moment: momentLabel,
          hours: playtimeHours,
        })
      : (momentLabel ??
        (playtimeHours != null
          ? t("game.page.captures.contextBadgeHours", {
              hours: playtimeHours,
            })
          : undefined));

  const thresholdHours = formatCapturePlaytimeHours(
    capture.spoilerThresholdMinutes,
  );
  const viewerHours = formatCapturePlaytimeHours(capture.viewerPlaytimeMinutes);
  const spoilerSubtitle =
    thresholdHours != null && viewerHours != null
      ? t("game.page.captures.spoilerVeilCompare", {
          threshold: thresholdHours,
          viewer: viewerHours,
        })
      : thresholdHours != null
        ? t("game.page.captures.spoilerVeilThreshold", {
            threshold: thresholdHours,
          })
        : null;

  const likesLabel = formatCompactCount(capture.likesCount, language);
  const commentsLabel = formatCompactCount(capture.commentsCount, language);

  return (
    <article
      className="group/tile min-w-0"
      data-slot="game-capture-card"
      data-capture-id={capture.id}
    >
      <div
        className="bg-paper-3 relative isolate w-full overflow-hidden rounded-lg"
        style={{ aspectRatio: formatAspectRatio(capture) }}
      >
        {imageSource ? (
          <img
            src={imageSource}
            alt={capture.caption ?? capture.game?.name ?? authorName}
            loading="lazy"
            decoding="async"
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-[filter,transform] duration-300",
              spoilerHidden
                ? "scale-110 blur-xl"
                : "group-hover/tile:scale-[1.02]",
            )}
          />
        ) : null}

        {spoilerHidden ? (
          <button
            type="button"
            onClick={() => onReveal(capture)}
            className="bg-media-scrim/90 text-media absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 px-4 text-center backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <IconEyeOff size={20} aria-hidden />
            <span className="text-[13px] font-semibold">
              {momentLabel != undefined
                ? t("game.page.captures.spoilerVeil", { moment: momentLabel })
                : t("captures.viewer.spoilerLabel")}
            </span>
            <span className="text-[12px]">
              {spoilerSubtitle ?? (
                <>
                  <span className="hidden lg:inline">
                    {t("captures.viewer.spoilerClickReveal")}
                  </span>
                  <span className="lg:hidden">
                    {t("captures.viewer.spoilerTapReveal")}
                  </span>
                </>
              )}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpen(capture)}
            aria-label={
              capture.commentsCount > 0
                ? t("game.page.captures.openCapture", {
                    count: capture.commentsCount,
                  })
                : t("game.page.captures.openCaptureNoComments")
            }
            className="absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          />
        )}

        {!spoilerHidden && contextText != undefined && (
          <CaptureContextBadge
            icon={<IconClock size={12} aria-hidden />}
            className="pointer-events-none absolute left-2.5 top-2.5 z-20 rounded-sm"
          >
            {contextText}
          </CaptureContextBadge>
        )}

        {!spoilerHidden && capture.isPinnedInShowcase && (
          <span
            className="bg-media-scrim/80 text-media pointer-events-none absolute right-2.5 top-2.5 z-20 grid h-8 w-8 place-items-center rounded-full backdrop-blur-sm"
            aria-label={t("captures.showcase.pinned")}
          >
            <IconPin size={16} aria-hidden />
          </span>
        )}

        {!spoilerHidden && (
          <div className="from-media-scrim/85 text-media pointer-events-none absolute inset-x-0 bottom-0 z-20 hidden flex-col gap-1 bg-gradient-to-t to-transparent px-3 pb-3 pt-10 opacity-0 transition-opacity duration-200 group-hover/tile:opacity-100 group-focus-within/tile:opacity-100 lg:flex">
            <span className="text-[13px] font-semibold">
              {capture.commentsCount > 0
                ? t("game.page.captures.openCapture", {
                    count: capture.commentsCount,
                  })
                : t("game.page.captures.openCaptureNoComments")}
            </span>
            <span className="text-media-muted flex items-center gap-2.5 text-[12px]">
              <span className="inline-flex items-center gap-1">
                <IconHeart size={14} aria-hidden />
                {likesLabel}
              </span>
              <span className="inline-flex items-center gap-1">
                <IconMessageCircle size={14} aria-hidden />
                {commentsLabel}
              </span>
            </span>
          </div>
        )}
      </div>

      <div className="mt-2 flex h-5 min-w-0 items-center gap-2">
        <Link
          href={`/profile/${authorId}`}
          className="shrink-0"
          aria-label={authorName}
        >
          <Avatar
            size={20}
            radius="xl"
            src={getCaptureImageUrl(capture.author?.avatarUrl)}
            alt={authorName}
            className="bg-paper-4 text-[10px]"
          >
            {getInitials(authorName)}
          </Avatar>
        </Link>
        <Link
          href={`/profile/${authorId}`}
          className="text-dimmed-2 hover:text-foreground min-w-0 truncate text-[12px] font-medium transition-colors"
        >
          {authorName}
        </Link>
        <span className="flex-1" />
        <button
          type="button"
          aria-pressed={capture.isLikedByViewer}
          aria-label={
            capture.isLikedByViewer
              ? t("game.page.captures.unlike")
              : t("game.page.captures.like")
          }
          onClick={() => onLikeToggle(capture)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
            capture.isLikedByViewer
              ? "text-brand-5"
              : "text-dimmed-1 hover:text-foreground",
          )}
        >
          <IconHeart
            size={14}
            aria-hidden
            className={capture.isLikedByViewer ? "fill-current" : undefined}
          />
          <span className="tabular-nums">{likesLabel}</span>
        </button>
      </div>
    </article>
  );
}
