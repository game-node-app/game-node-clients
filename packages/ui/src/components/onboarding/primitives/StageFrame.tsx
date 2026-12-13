import type { ReactNode } from "react";
import { cn } from "#@/util";
import classes from "./StageFrame.module.css";

export interface StageFrameProps {
  /** Small monospace label of the header row. */
  header?: ReactNode;
  /** Status pill shown on the right of the header row. */
  badge?: ReactNode;
  /** Optional top image, faded into the stage surface. */
  imageUrl?: string | null;
  children: ReactNode;
  className?: string;
}

/**
 * The living stage panel of the wide layout: a 610x824 surface with a 16px
 * radius, an optional atmospheric image and a header row. It only frames the
 * content the step passes in.
 */
export function StageFrame({
  header,
  badge,
  imageUrl,
  children,
  className,
}: StageFrameProps) {
  return (
    <section className={cn(classes.stage, className)}>
      {imageUrl ? (
        <div className={classes.backdrop} aria-hidden="true">
          <img
            alt=""
            className={classes.backdropImage}
            src={imageUrl}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
          <div className={classes.backdropScrim} />
        </div>
      ) : null}

      {header || badge ? (
        <div className={classes.header}>
          <span className={classes.headerLabel}>{header}</span>
          {badge ? <span className={classes.badgeSlot}>{badge}</span> : null}
        </div>
      ) : null}

      <div className={classes.content}>{children}</div>
    </section>
  );
}
