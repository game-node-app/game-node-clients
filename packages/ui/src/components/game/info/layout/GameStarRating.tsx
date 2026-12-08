import { LibraryStars } from "#@/components/library/primitives/LibraryStars";
import { cn } from "#@/util";

export interface GameStarRatingProps {
  /** Rating from 0 to 5. Half stars are drawn for the .25–.75 range. */
  value: number | null | undefined;
  /** Star size in pixels. The design uses 18 px in the hero and 16 px in panels. */
  size?: number;
  /** Accessible name override; defaults to the library rating label. */
  label?: string;
  className?: string;
}

/**
 * Read-only brand stars for a 0–5 rating, reusing the library star renderer so
 * half stars and the accessible label stay consistent across the app.
 */
export function GameStarRating({
  value,
  size = 16,
  label,
  className,
}: GameStarRatingProps) {
  return (
    <LibraryStars
      rating={value}
      size={size}
      label={label}
      className={cn("gap-1", className)}
    />
  );
}
