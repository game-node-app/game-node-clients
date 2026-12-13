import type { ReactNode } from "react";
import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { cn } from "#@/util";
import { StepProgress } from "./StepProgress";
import classes from "./OnboardingTopBar.module.css";

export interface OnboardingTopBarProps {
  /** 1-based counted step; omit on welcome, where the brand replaces the counter. */
  step?: number;
  /** Counted steps of the current layout. */
  total?: number;
  onSkip: () => void;
  skipLabel: string;
  rightSlot?: ReactNode;
  /** Compact layout: counter (or brand) left, actions right. */
  compact?: boolean;
  className?: string;
}

/**
 * Top bar of the onboarding flow. Wide puts the brand left, the step counter
 * centred and the actions right; compact keeps the counter left and the skip
 * action right. Without a step the brand takes the leading slot.
 */
export function OnboardingTopBar({
  step,
  total,
  onSkip,
  skipLabel,
  rightSlot,
  compact = false,
  className,
}: OnboardingTopBarProps) {
  const hasProgress =
    typeof step === "number" && typeof total === "number" && total > 0;

  return (
    <header
      className={cn(
        classes.topBar,
        compact ? classes.compact : classes.wide,
        className,
      )}
    >
      <div className={classes.leading}>
        {compact && hasProgress ? (
          <StepProgress current={step} total={total} />
        ) : (
          <GameNodeLogo className={classes.logo} />
        )}
      </div>

      {!compact && hasProgress ? (
        <div className={classes.center}>
          <StepProgress current={step} total={total} />
        </div>
      ) : null}

      <div className={classes.actions}>
        {rightSlot}
        <button type="button" className={classes.skip} onClick={onSkip}>
          {skipLabel}
        </button>
      </div>
    </header>
  );
}
