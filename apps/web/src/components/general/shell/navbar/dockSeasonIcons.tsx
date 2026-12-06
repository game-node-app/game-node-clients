import { NavSolidIcon, type NavIconProps } from "@repo/ui";
import { IconAward, IconAwardFilled } from "@tabler/icons-react";

/** Awards entry: outlined rosette, solid when the item is active. */
export function DockAwardsIcon({ filled, size, className }: NavIconProps) {
  const Icon = filled ? IconAwardFilled : IconAward;

  return <Icon size={size} className={className} />;
}

const HISTORY_OUTLINE = "M12 8l0 4l2 2M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5";
const HISTORY_DISC = "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z";
const HISTORY_HANDS = "M12 8V12L14 14";

/** Retrospectiva entry: clock disc with the hands cut out when active. */
export function DockRecapIcon(props: NavIconProps) {
  return (
    <NavSolidIcon
      viewBox="0 0 24 24"
      strokeWidth={1.6}
      outline={HISTORY_OUTLINE}
      body={HISTORY_DISC}
      cutout={HISTORY_HANDS}
      {...props}
    />
  );
}
