import { cn } from "#@/util";

export interface GameProgressBarProps {
  /**
   * Filled share of the track, 0–100. Values outside that range are clamped;
   * `undefined` renders an empty track.
   */
  value: number | undefined;
  /** Track height in pixels. The design uses 6 px for ratings and 8 px for TTB. */
  height?: number;
  className?: string;
  /** Accessible name of the progress bar. */
  label?: string;
}

/**
 * Brand-filled progress track (raised track, brand fill) used by the rating
 * distribution, achievements and time-to-beat cards.
 */
export function GameProgressBar({
  value,
  height = 8,
  className,
  label,
}: GameProgressBarProps) {
  const clamped = Number.isFinite(value)
    ? Math.min(100, Math.max(0, value as number))
    : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn(
        "relative w-full overflow-hidden rounded-full bg-nav-raised",
        className,
      )}
      style={{ height }}
      data-slot="game-progress-bar"
    >
      <div
        aria-hidden
        className="h-full rounded-full bg-brand transition-[width]"
        style={{ width: `${clamped}%` }}
        data-slot="game-progress-bar-fill"
      />
    </div>
  );
}
