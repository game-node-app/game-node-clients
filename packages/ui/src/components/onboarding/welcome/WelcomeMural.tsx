import { cn } from "#@/util";
import { CoverWall } from "../primitives/CoverWall";
import { useWelcomeCovers } from "./useWelcomeCovers";
import classes from "./WelcomeMural.module.css";

export interface WelcomeMuralProps {
  /** Compact layout: two horizontal rows instead of three columns. */
  compact?: boolean;
  className?: string;
}

/**
 * The living cover wall of the welcome screen, built from the real popular
 * games. It has no card frame: the wall fades into the page at the bottom so
 * it reads as the page itself moving. While the first read is in flight the
 * wall shows quiet placeholders; a failed read leaves a brand-tinted wash
 * instead of looping empty tiles.
 */
export function WelcomeMural({
  compact = false,
  className,
}: WelcomeMuralProps) {
  const { muralCovers, isPending } = useWelcomeCovers();
  const direction = compact ? "rows" : "columns";
  const hasCovers = muralCovers.length > 0;

  return (
    <div
      aria-hidden="true"
      className={cn(
        classes.mural,
        compact ? classes.compact : classes.wide,
        !hasCovers && !isPending && classes.empty,
        className,
      )}
    >
      {hasCovers || isPending ? (
        <CoverWall covers={muralCovers} direction={direction} />
      ) : null}
      <div className={classes.fade} />
    </div>
  );
}
