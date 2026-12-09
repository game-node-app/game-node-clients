import { cn } from "#@/util";

export interface PickerDuelProgressProps {
  /** 1-based current round. */
  round: number;
  /** Number of rounds (7 for a duel of 8). */
  total: number;
  /** Accessible name, e.g. `Round 3 of 7`. */
  label: string;
  className?: string;
}

/**
 * Segmented progress of the duel: completed rounds in brand, the current one
 * in the muted tone and the upcoming ones in the line token.
 */
const PickerDuelProgress = ({
  round,
  total,
  label,
  className,
}: PickerDuelProgressProps) => {
  if (total <= 0) {
    return null;
  }

  return (
    <div
      role={"progressbar"}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={round}
      className={cn("flex w-full gap-1", className)}
    >
      {Array.from({ length: total }, (_, index) => {
        const step = index + 1;
        return (
          <span
            key={step}
            aria-hidden={true}
            className={cn(
              "h-1 flex-1 rounded-[2px]",
              step < round
                ? "bg-brand"
                : step === round
                  ? "bg-dimmed"
                  : "bg-line",
            )}
          />
        );
      })}
    </div>
  );
};

export { PickerDuelProgress };
