import { useTranslation } from "@repo/locales";
import {
  IconCamera,
  IconFlag,
  IconLayoutGrid,
  IconMoodSmile,
  IconMountain,
  IconSkull,
  IconTool,
  IconTrophy,
  type Icon,
} from "@tabler/icons-react";
import { cn } from "#@/util";
import type { CaptureMomentFilter } from "../util/captureConstants";
import { formatCompactCount } from "../util/captureConstants";

const MOMENT_LABEL_KEYS = {
  all: "captures.moments.all",
  landscape: "captures.moments.landscape",
  boss: "captures.moments.boss",
  photo_mode: "captures.moments.photo_mode",
  build: "captures.moments.build",
  achievement: "captures.moments.achievement",
  funny: "captures.moments.funny",
  endgame: "captures.moments.endgame",
} as const;

const MOMENT_ICONS: Record<CaptureMomentFilter, Icon> = {
  all: IconLayoutGrid,
  landscape: IconMountain,
  boss: IconSkull,
  photo_mode: IconCamera,
  build: IconTool,
  achievement: IconTrophy,
  funny: IconMoodSmile,
  endgame: IconFlag,
};

/** Translation key of a canonical moment (`captures.moments.*`). */
export function getCaptureMomentLabelKey(
  moment: CaptureMomentFilter,
): (typeof MOMENT_LABEL_KEYS)[CaptureMomentFilter] {
  return MOMENT_LABEL_KEYS[moment];
}

export interface CaptureMomentChipProps {
  moment: CaptureMomentFilter;
  size?: "xs" | "sm";
  active?: boolean;
  /** Optional count rendered after the label (gallery filter chips). */
  count?: number;
  locale?: string;
  onClick?: (moment: CaptureMomentFilter) => void;
  className?: string;
}

/**
 * One of the seven canonical moment pills (`landscape`, `boss`, …) or the
 * `all` filter. Interactive when `onClick` is provided, a static badge
 * otherwise (capture viewer metadata).
 */
export function CaptureMomentChip({
  moment,
  size = "sm",
  active = false,
  count,
  locale,
  onClick,
  className,
}: CaptureMomentChipProps) {
  const { t } = useTranslation();
  const MomentIcon = MOMENT_ICONS[moment];

  const content = (
    <>
      <MomentIcon size={size === "xs" ? 13 : 15} aria-hidden className={"shrink-0"} />
      <span className={"truncate"}>{t(MOMENT_LABEL_KEYS[moment])}</span>
      {count != undefined && (
        <span className={"shrink-0 tabular-nums opacity-70"}>
          {formatCompactCount(count, locale)}
        </span>
      )}
    </>
  );

  const sharedClassName = cn(
    "inline-flex shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-full border leading-none transition-colors",
    size === "xs" ? "h-6 px-2 text-xs" : "h-7 px-2.5 text-sm",
    active
      ? "border-brand bg-brand/15 font-semibold text-brand-4"
      : "border-line bg-paper-2 text-muted hover:border-line-strong hover:text-foreground",
    onClick &&
      "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
    className,
  );

  if (!onClick) {
    return (
      <span className={sharedClassName} data-active={active}>
        {content}
      </span>
    );
  }

  return (
    <button
      type={"button"}
      aria-pressed={active}
      data-active={active}
      onClick={() => onClick(moment)}
      className={sharedClassName}
    >
      {content}
    </button>
  );
}
