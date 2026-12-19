import { useOnMobile, useUserProfile } from "#@/components";
import { getActiveSupporterPerks } from "#@/components/supporter/perks/supporterPerks";
import { SupporterBadge } from "#@/components/supporter/perks/SupporterBadge";
import { Link } from "#@/util";
import { AvatarProps, Group, GroupProps, Text, TextProps } from "@mantine/core";
import { UserRoleBadge } from "#@/components/user-role/UserRoleBadge";
import { Break } from "../Break";
import { UserAvatar } from "./UserAvatar";

interface IProps {
  userId: string;
  avatarProps?: AvatarProps;
  groupProps?: GroupProps;
  textProps?: TextProps;
  withHorizontalBreak?: boolean;
  /** Use -1 to keep a decorative duplicate of the group out of the tab order. */
  linkTabIndex?: number;
}

export const UserAvatarGroup = ({
  userId,
  avatarProps,
  groupProps,
  textProps,
  withHorizontalBreak,
  linkTabIndex,
}: IProps) => {
  const profileQuery = useUserProfile(userId);
  const perks = getActiveSupporterPerks(profileQuery.data);
  const onMobile = useOnMobile();
  const wrap = groupProps?.wrap ?? (onMobile ? "nowrap" : "wrap");
  const gap = groupProps?.gap ?? (onMobile ? undefined : 5);
  const href = `/profile/${profileQuery.data?.userId}`;
  const avatar = <UserAvatar {...avatarProps} userId={userId} />;
  const username = (
    <Text
      c="var(--gn-text)"
      lineClamp={2}
      className={"break-words"}
      {...textProps}
    >
      {profileQuery.data?.username}
    </Text>
  );
  const roleBadge = (
    <UserRoleBadge
      roles={profileQuery.data?.roles}
      className={"relative z-[1]"}
      tabIndex={linkTabIndex}
    />
  );
  const supporterBadge = perks?.badge ? (
    <SupporterBadge variant={"compact"} perks={perks} />
  ) : null;

  if (withHorizontalBreak) {
    return (
      <Group wrap={wrap} gap={gap} {...groupProps}>
        <Link
          href={href}
          className={"inline-flex min-w-0 max-w-full"}
          tabIndex={linkTabIndex}
        >
          {avatar}
        </Link>
        <Break />
        <Group
          wrap={"nowrap"}
          gap={gap}
          justify={groupProps?.justify}
          className={"min-w-0 max-w-full"}
        >
          <Link
            href={href}
            className={"inline-flex min-w-0 max-w-full"}
            tabIndex={linkTabIndex}
          >
            {username}
          </Link>
          {roleBadge}
          {supporterBadge}
        </Group>
      </Group>
    );
  }

  return (
    <Group wrap={wrap} gap={gap} {...groupProps}>
      <Link
        href={href}
        className={"inline-flex min-w-0 max-w-full"}
        tabIndex={linkTabIndex}
      >
        <Group
          wrap={wrap}
          gap={gap}
          justify={groupProps?.justify}
          className={"min-w-0"}
        >
          {avatar}
          {username}
        </Group>
      </Link>
      {roleBadge}
      {supporterBadge}
    </Group>
  );
};
