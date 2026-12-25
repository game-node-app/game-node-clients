import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { getFeedLocale, getRelativeReviewTime } from "#@/components/review/feed/feedModel";
import { getActiveSupporterPerks } from "#@/components/supporter/perks/supporterPerks";
import { SupporterBadge } from "#@/components/supporter/perks/SupporterBadge";
import { UserRoleBadge } from "#@/components/user-role/UserRoleBadge";
import { Link } from "#@/util";
import { useTranslation } from "@repo/locales";
import type { PropsWithChildren, ReactNode } from "react";

interface Props extends PropsWithChildren {
  userId: string;
  createdAt: string;
  /** Rendered at the end of the header (the "more options" menu). */
  menu?: ReactNode;
  /** Draws the thread line from this avatar down to the next row. */
  connected?: boolean;
  dataSlot?: string;
}

/** Layout of one comment: avatar rail on the left, header and body beside it. */
const CommentPost = ({
  userId,
  createdAt,
  menu,
  connected,
  dataSlot,
  children,
}: Props) => {
  const { t, i18n } = useTranslation();
  const profileQuery = useUserProfile(userId);
  const username = profileQuery.data?.username ?? "";
  const perks = getActiveSupporterPerks(profileQuery.data);
  const href = `/profile/${userId}`;
  const locale = getFeedLocale(
    i18n?.resolvedLanguage || i18n?.language || "en",
  );

  return (
    <div className={"flex gap-2.5"} data-slot={dataSlot}>
      <div className={"flex w-9 shrink-0 flex-col items-center"}>
        <Link
          href={href}
          aria-label={username || t("reviews.feed.comments.profile")}
          className={"no-underline"}
        >
          <UserAvatar
            userId={userId}
            profile={profileQuery.data}
            size={36}
            radius={"xl"}
          />
        </Link>
        {connected && (
          <span aria-hidden className={"mt-1 w-0.5 flex-1 bg-line"} />
        )}
      </div>
      <div className={"flex min-w-0 flex-1 flex-col pb-2"}>
        <div className={"flex min-h-6 items-center gap-1.5"}>
          <Link
            href={href}
            className={
              "text-foreground truncate text-sm font-semibold no-underline hover:underline"
            }
          >
            {username}
          </Link>
          <UserRoleBadge roles={profileQuery.data?.roles} />
          {perks?.badge && <SupporterBadge variant={"compact"} perks={perks} />}
          <span className={"text-muted shrink-0 text-[13px]"}>
            · {getRelativeReviewTime(createdAt, locale, t)}
          </span>
          <span className={"ml-auto flex shrink-0"}>{menu}</span>
        </div>
        {children}
      </div>
    </div>
  );
};

export { CommentPost };
