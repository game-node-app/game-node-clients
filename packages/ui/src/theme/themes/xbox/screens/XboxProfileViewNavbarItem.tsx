import { UnstyledButton } from "@mantine/core";
import {
  IconMessage,
  IconPhoto,
  IconStack2,
  IconStar,
  IconTrophy,
  IconDeviceGamepad2,
} from "@tabler/icons-react";
import type { ProfileViewNavbarItemProps } from "#@/components/profile/view/navbar/ProfileViewNavbarItem";
import classes from "./XboxProfileViewNavbarItem.module.css";

const TAB_ICONS: Partial<Record<string, typeof IconStar>> = {
  games: IconDeviceGamepad2,
  reviews: IconStar,
  captures: IconPhoto,
  posts: IconMessage,
  collections: IconStack2,
  achievements: IconTrophy,
};

/**
 * Xbox profile tab: a pill with the label and its count, filled when selected.
 *
 * It receives the same props as the default navbar item (label, count, active,
 * onClick), so switching tabs keeps the default query-string navigation and
 * focus handling in `ProfileViewContent`.
 */
const XboxProfileViewNavbarItem = ({
  label,
  count,
  active,
  onClick,
  tab,
}: ProfileViewNavbarItemProps) => {
  const Icon = tab ? TAB_ICONS[tab] : undefined;

  return (
    <UnstyledButton
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      data-active={active ? "" : undefined}
      className={classes.tab}
    >
      {Icon && <Icon size={18} className={classes.icon} aria-hidden />}
      <span className={classes.label}>{label}</span>
      {count != undefined && <span className={classes.count}>{count}</span>}
    </UnstyledButton>
  );
};

export { XboxProfileViewNavbarItem };
