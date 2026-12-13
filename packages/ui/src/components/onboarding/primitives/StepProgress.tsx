import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import classes from "./StepProgress.module.css";

export interface StepProgressProps {
  /** 1-based index of the step in progress. */
  current: number;
  /** Number of counted steps. */
  total: number;
  /** Accessible name; defaults to the onboarding progress label. */
  label?: string;
  className?: string;
}

/**
 * Step counter of the top bar: one bar per counted step, the active one wider,
 * done ones in a softer brand tone and pending ones on the line colour. The bar
 * widths animate; reduced motion keeps them static.
 */
export function StepProgress({
  current,
  total,
  label,
  className,
}: StepProgressProps) {
  const { t } = useTranslation();

  const safeTotal = Math.max(1, Math.round(total));
  const safeCurrent = Math.min(Math.max(1, Math.round(current)), safeTotal);
  const counter = t("onboarding.common.stepCounter", {
    current: safeCurrent,
    total: safeTotal,
  });

  return (
    <div
      className={cn(classes.progress, className)}
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={safeTotal}
      aria-valuenow={safeCurrent}
      aria-valuetext={counter}
      aria-label={label ?? t("onboarding.common.stepProgress")}
    >
      <div className={classes.bars} aria-hidden="true">
        {Array.from({ length: safeTotal }, (_, index) => {
          const segment = index + 1;

          return (
            <span
              key={segment}
              className={cn(
                classes.bar,
                segment < safeCurrent
                  ? classes.done
                  : segment === safeCurrent
                    ? classes.active
                    : classes.pending,
              )}
            />
          );
        })}
      </div>
      <span className={classes.counter} aria-hidden="true">
        {counter}
      </span>
    </div>
  );
}
