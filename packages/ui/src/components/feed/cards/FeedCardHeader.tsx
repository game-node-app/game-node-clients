import type { ReactNode } from "react";
import { IconPhoto } from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import type {
  CaptureAuthorSummaryDto,
  CaptureGameSummaryDto,
} from "@repo/wrapper/server";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { UserRoleBadge } from "#@/components/user-role/UserRoleBadge";
import { Link } from "#@/util";
import { formatCapturePlaytimeHours, getCaptureImageUrl } from "../../captures/util/captureConstants";
import { formatFeedRelativeTime } from "./formatRelativeTime";

export interface FeedCardHeaderProps {
  author: CaptureAuthorSummaryDto;
  createdAt: string;
  game?: CaptureGameSummaryDto | null;
  playtimeMinutes?: number | null;
  /** Shows the count pill when greater than one. */
  captureCount?: number;
  /** Overflow menu (delete/report) kept at the right edge. */
  menu?: ReactNode;
}

/**
 * Shared header of both feed card types: avatar, author, relative time, game
 * cover/name/playtime, capture count pill and the overflow menu slot.
 */
export function FeedCardHeader({
  author,
  createdAt,
  game,
  playtimeMinutes,
  captureCount = 0,
  menu,
}: FeedCardHeaderProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const authorProfile = useUserProfile(author.userId);
  const publishedAt = formatFeedRelativeTime(createdAt, language);
  const playtimeHours = formatCapturePlaytimeHours(playtimeMinutes);
  const cover = getCaptureImageUrl(game?.coverUrl);

  return (
    <header
      className={"flex items-center gap-3 pb-3"}
      data-slot="feed-card-header"
    >
      <Link
        href={`/profile/${author.userId}`}
        className={"focus-visible:ring-focus shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2"}
        aria-label={author.username}
      >
        <UserAvatar
          userId={author.userId}
          size={40}
          radius={"xl"}
          src={getCaptureImageUrl(author.avatarUrl)}
          name={author.username}
        />
      </Link>
      <div className={"min-w-0 flex-1"}>
        <p
          className={
            "text-foreground m-0 flex flex-wrap items-center gap-x-1.5 text-sm leading-snug"
          }
        >
          <Link
            href={`/profile/${author.userId}`}
            className={"font-semibold hover:underline"}
          >
            {author.username}
          </Link>
          <UserRoleBadge roles={authorProfile.data?.roles} />
          {publishedAt && (
            <span className={"text-muted font-normal"}>· {publishedAt}</span>
          )}
        </p>
        {(game || playtimeHours != null) && (
          <p
            className={
              "text-muted m-0 mt-0.5 flex min-w-0 items-center gap-1.5 text-xs"
            }
          >
            {game && (
              <>
                {cover ? (
                  <img
                    src={cover}
                    alt={""}
                    width={15}
                    height={20}
                    loading={"lazy"}
                    decoding={"async"}
                    className={
                      "border-line h-5 w-[15px] shrink-0 rounded-[2px] border object-cover"
                    }
                  />
                ) : (
                  <span
                    aria-hidden
                    className={
                      "bg-paper-3 border-line block h-5 w-[15px] shrink-0 rounded-[2px] border"
                    }
                  />
                )}
                <Link
                  href={`/game/${game.id}`}
                  className={
                    "hover:text-foreground focus-visible:ring-focus min-w-0 truncate font-medium focus-visible:outline-none focus-visible:ring-2"
                  }
                >
                  {game.name}
                </Link>
              </>
            )}
            {playtimeHours != null && (
              <span className={"shrink-0 truncate"}>
                {game ? "· " : ""}
                {t(game ? "feed.card.playtime" : "captures.common.hoursPlayed", { hours: playtimeHours })}
              </span>
            )}
          </p>
        )}
      </div>
      <div className={"flex shrink-0 items-center gap-1"}>
        {captureCount > 1 && (
          <span
            className={
              "bg-paper-3 text-muted inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-medium tabular-nums"
            }
            aria-label={t("feed.card.captureCount", { count: captureCount })}
          >
            <IconPhoto size={12} aria-hidden />
            {captureCount}
          </span>
        )}
        {menu}
      </div>
    </header>
  );
}
