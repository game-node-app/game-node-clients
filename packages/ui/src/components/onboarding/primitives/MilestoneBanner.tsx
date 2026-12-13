import type { ReactNode } from "react";
import { IconTrophy } from "@tabler/icons-react";
import { cn } from "#@/util";
import type { OnboardingMilestoneState } from "../types";
import classes from "./MilestoneBanner.module.css";

export interface MilestoneBannerProps {
  title: string;
  description: string;
  /** Right side slot, e.g. the XP pill. */
  trailing?: ReactNode;
  state: OnboardingMilestoneState;
  className?: string;
}

/**
 * Milestone banner with a trophy tile. `progress` is quiet, `ready` announces
 * the reward is close, `unlocked` celebrates it. Green uses the success token,
 * so it stays legible on the light theme too.
 */
export function MilestoneBanner({
  title,
  description,
  trailing,
  state,
  className,
}: MilestoneBannerProps) {
  return (
    <div className={cn(classes.banner, classes[state], className)}>
      <span className={classes.iconTile} aria-hidden="true">
        <IconTrophy className={classes.icon} size={18} stroke={1.8} />
      </span>

      <div className={classes.copy}>
        <p className={classes.title}>{title}</p>
        <p className={classes.description}>{description}</p>
      </div>

      {trailing ? <div className={classes.trailing}>{trailing}</div> : null}
    </div>
  );
}
