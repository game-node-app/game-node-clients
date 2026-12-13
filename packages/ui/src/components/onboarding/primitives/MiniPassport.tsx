import type { ReactNode } from "react";
import { cn } from "#@/util";
import type { OnboardingCover } from "../types";
import classes from "./MiniPassport.module.css";

export interface MiniPassportProps {
  avatar: ReactNode;
  title: string;
  subtitle: string;
  /** At most the first three covers are shown. */
  covers: OnboardingCover[];
  className?: string;
}

/**
 * Sticky compact passport of the narrow flow: avatar, title/context and up to
 * three shelf covers. Purely presentational; the page makes it stick.
 */
export function MiniPassport({
  avatar,
  title,
  subtitle,
  covers,
  className,
}: MiniPassportProps) {
  return (
    <div className={cn(classes.miniPassport, className)}>
      <div className={classes.identity}>
        <div className={classes.avatar}>{avatar}</div>
        <div className={classes.text}>
          <span className={classes.title}>{title}</span>
          <span className={classes.subtitle}>{subtitle}</span>
        </div>
      </div>

      {covers.length > 0 ? (
        <div className={classes.covers} aria-hidden="true">
          {covers.slice(0, 3).map((cover) => (
            <img
              key={cover.id}
              alt=""
              className={classes.cover}
              src={cover.url}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
