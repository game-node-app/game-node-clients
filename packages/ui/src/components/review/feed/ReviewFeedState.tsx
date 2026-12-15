import { cn, Link } from "#@/util";
import styles from "./ReviewFeed.module.css";

export interface ReviewFeedStateAction {
  label: string;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "neutral";
}

export interface ReviewFeedStateProps {
  title: string;
  body: string;
  action?: ReviewFeedStateAction;
  className?: string;
}

export function ReviewFeedState({
  title,
  body,
  action,
  className,
}: ReviewFeedStateProps) {
  const variant = action?.variant ?? "primary";
  const buttonClassName = cn(
    styles.stateButton,
    variant === "primary"
      ? styles.stateButtonPrimary
      : styles.stateButtonNeutral,
  );

  return (
    <div
      className={cn(styles.states, className)}
      data-slot={"review-feed-state"}
    >
      <h2 className={styles.stateTitle}>{title}</h2>
      <p className={styles.stateBody}>{body}</p>
      {action &&
        (action.href ? (
          <Link href={action.href} className={buttonClassName}>
            {action.label}
          </Link>
        ) : (
          <button
            type={"button"}
            className={buttonClassName}
            onClick={action.onClick}
          >
            {action.label}
          </button>
        ))}
    </div>
  );
}

export function ReviewFeedSkeleton({ layout }: { layout: "web" | "mobile" }) {
  return (
    <div
      className={styles.skeletonFeed}
      data-layout={layout}
      aria-busy={"true"}
      aria-hidden={"true"}
      data-slot={"review-feed-loading"}
    >
      {Array.from({ length: layout === "web" ? 3 : 2 }, (_, index) => (
        <div key={index} className={styles.skeletonItem}>
          <div className={styles.skeletonCover} />
          <div className={styles.skeletonLines}>
            <div className={styles.skeletonLine} style={{ width: 110 }} />
            <div
              className={cn(styles.skeletonLine, styles.skeletonLineTitle)}
            />
            <div
              className={cn(styles.skeletonLine, styles.skeletonLineShort)}
            />
            <div className={cn(styles.skeletonLine, styles.skeletonLineWide)} />
            <div className={cn(styles.skeletonLine, styles.skeletonLineWide)} />
            <div
              className={cn(styles.skeletonLine, styles.skeletonLineWide)}
              style={{ maxWidth: 420 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
