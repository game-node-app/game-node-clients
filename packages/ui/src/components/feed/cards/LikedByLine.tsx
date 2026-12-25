import type { CaptureAuthorSummaryDto } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { getCaptureImageUrl } from "#@/components/captures/util/captureConstants";
import { cn, Link } from "#@/util";

export interface LikedByLineProps {
  /** People the viewer follows who liked the item. */
  likers: CaptureAuthorSummaryDto[] | undefined;
  likesCount: number;
  className?: string;
}

/** "Liked by A, B and 3 others", as on Instagram. */
export function LikedByLine({
  likers,
  likesCount,
  className,
}: LikedByLineProps) {
  const { t } = useTranslation();
  if (!likers?.length) return null;

  const others = Math.max(0, likesCount - likers.length);
  const and = ` ${t("feed.likedBy.and")} `;

  return (
    <div
      className={cn("flex min-w-0 items-center gap-2", className)}
      data-slot={"liked-by"}
    >
      <span className={"flex shrink-0 -space-x-1.5"} aria-hidden>
        {likers.map(({ userId, username, avatarUrl }) => (
          <UserAvatar
            key={userId}
            userId={userId}
            src={getCaptureImageUrl(avatarUrl)}
            name={username}
            size={20}
            radius={"xl"}
          />
        ))}
      </span>
      <p className={"text-muted m-0 min-w-0 text-sm"}>
        {t("feed.likedBy.prefix")}{" "}
        {likers.map(({ userId, username }, index) => (
          <span key={userId}>
            {index > 0 && (others > 0 ? ", " : and)}
            <Link
              href={`/profile/${userId}`}
              className={"text-foreground font-semibold no-underline"}
            >
              {username}
            </Link>
          </span>
        ))}
        {others > 0 && (
          <>
            {and}
            <span className={"text-foreground font-semibold"}>
              {t("feed.likedBy.others", { count: others })}
            </span>
          </>
        )}
      </p>
    </div>
  );
}
