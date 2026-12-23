import { useTranslation } from "@repo/locales";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { cn, Link } from "#@/util";

/**
 * People the viewer follows who liked the item. The API does not send it yet:
 * the line stays hidden until the feed responses carry `likedByFollowing`.
 */
export interface WithLikedByFollowing {
  likedByFollowing?: { userId: string }[];
}

export interface LikedByLineProps {
  /** A post or capture from the feed. */
  item: object;
  likesCount: number;
  className?: string;
}

function LikerName({ userId }: { userId: string }) {
  const profile = useUserProfile(userId);
  if (!profile.data?.username) return null;

  return (
    <Link
      href={`/profile/${userId}`}
      className={"text-foreground font-semibold no-underline"}
    >
      {profile.data.username}
    </Link>
  );
}

/** "Liked by A, B and 3 others", as on Instagram. */
export function LikedByLine({ item, likesCount, className }: LikedByLineProps) {
  const { t } = useTranslation();
  const likers = (item as WithLikedByFollowing).likedByFollowing?.slice(0, 2);
  if (!likers?.length) return null;

  const others = Math.max(0, likesCount - likers.length);
  const and = ` ${t("feed.likedBy.and")} `;

  return (
    <div
      className={cn("flex min-w-0 items-center gap-2", className)}
      data-slot={"liked-by"}
    >
      <span className={"flex shrink-0 -space-x-1.5"} aria-hidden>
        {likers.map(({ userId }) => (
          <UserAvatar key={userId} userId={userId} size={20} radius={"xl"} />
        ))}
      </span>
      <p className={"text-muted m-0 min-w-0 text-sm"}>
        {t("feed.likedBy.prefix")}{" "}
        {likers.map(({ userId }, index) => (
          <span key={userId}>
            {index > 0 && (others > 0 ? ", " : and)}
            <LikerName userId={userId} />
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
