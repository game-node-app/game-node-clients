import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import styles from "./ContextualReviews.module.css";

export interface ReviewFeedCursorFooterProps {
  layout: "web" | "mobile";
  /** Which column the next-page skeleton anchors to. */
  anchor?: "person" | "cover";
  /** Selects the game or profile copy for errors and the end caption. */
  context?: "game" | "profile";
  isLoading?: boolean;
  /** Alias for `isLoading`. */
  loading?: boolean;
  isError?: boolean;
  /** Alias for `isError`. */
  error?: boolean;
  onRetry?: () => void;
  endOfList?: boolean;
  /** Alias for `endOfList`. */
  showEnd?: boolean;
  /** Number of reviews already seen in the feed. */
  count?: number;
  /** Alias for `count`. */
  endCount?: number;
  className?: string;
}

export function ReviewFeedCursorFooter({
  layout,
  anchor = "person",
  context = "game",
  isLoading,
  loading,
  isError,
  error,
  onRetry,
  endOfList,
  showEnd,
  count,
  endCount,
  className,
}: ReviewFeedCursorFooterProps) {
  const { t } = useTranslation();
  const loadingState = isLoading ?? loading ?? false;
  const errorState = isError ?? error ?? false;
  const endState = endOfList ?? showEnd ?? false;
  const totalCount = endCount ?? count ?? 0;

  if (!loadingState && !errorState && !endState) return null;

  const state = loadingState ? "loading" : errorState ? "error" : "end";
  const errorMessage =
    context === "profile"
      ? t("reviews.profile.loadMoreError")
      : t("reviews.game.states.loadMoreError");
  const retryLabel =
    context === "profile" ? t("actions.retry") : t("reviews.game.states.retry");
  const endLabel =
    context === "profile"
      ? t("reviews.profile.endOfList", { count: totalCount })
      : t("reviews.game.states.endOfList", { count: totalCount });

  return (
    <div
      className={cn(styles.cursorFooter, className)}
      data-slot={"review-feed-cursor-footer"}
      data-state={state}
      data-anchor={anchor}
      data-layout={layout}
    >
      {state === "loading" &&
        (layout === "web" ? (
          <div className={styles.cursorSkeleton} aria-hidden={"true"}>
            <div
              className={styles.cursorSkeletonIdentity}
              data-slot={"review-feed-skeleton-identity"}
            >
              {anchor === "cover" ? (
                <div
                  className={cn(
                    styles.cursorSkeletonCover,
                    styles.cursorSkeletonCoverWeb,
                  )}
                  data-slot={"review-feed-skeleton-cover"}
                />
              ) : (
                <div
                  className={styles.cursorSkeletonAvatar}
                  data-slot={"review-feed-skeleton-avatar"}
                />
              )}
              <div
                className={styles.cursorSkeletonName}
                data-slot={"review-feed-skeleton-name"}
              />
              <div
                className={styles.cursorSkeletonTime}
                data-slot={"review-feed-skeleton-time"}
              />
            </div>
            <div
              className={styles.cursorSkeletonLines}
              data-slot={"review-feed-skeleton-body"}
            >
              <div
                className={cn(
                  styles.cursorSkeletonLine,
                  styles.cursorSkeletonLineHeader,
                )}
              />
              <div
                className={cn(
                  styles.cursorSkeletonLine,
                  styles.cursorSkeletonLineShort,
                )}
              />
              <div
                className={cn(
                  styles.cursorSkeletonLine,
                  styles.cursorSkeletonLineWide,
                )}
              />
              <div
                className={cn(
                  styles.cursorSkeletonLine,
                  styles.cursorSkeletonLineWide,
                )}
              />
            </div>
          </div>
        ) : (
          <div className={styles.cursorSkeletonMobile} aria-hidden={"true"}>
            <div
              className={styles.cursorSkeletonHeader}
              data-slot={"review-feed-skeleton-header"}
            >
              {anchor === "cover" ? (
                <div
                  className={cn(
                    styles.cursorSkeletonCover,
                    styles.cursorSkeletonCoverMobile,
                  )}
                  data-slot={"review-feed-skeleton-cover"}
                />
              ) : (
                <div
                  className={cn(
                    styles.cursorSkeletonAvatar,
                    styles.cursorSkeletonAvatarMobile,
                  )}
                  data-slot={"review-feed-skeleton-avatar"}
                />
              )}
              <div className={styles.cursorSkeletonMobileText}>
                <div className={styles.cursorSkeletonMobileRow}>
                  <div
                    className={styles.cursorSkeletonName}
                    data-slot={"review-feed-skeleton-name"}
                  />
                  <div
                    className={styles.cursorSkeletonTime}
                    data-slot={"review-feed-skeleton-time"}
                  />
                </div>
                <div className={styles.cursorSkeletonMobileRow}>
                  <div className={styles.cursorSkeletonStars} />
                </div>
              </div>
            </div>
            <div
              className={styles.cursorSkeletonLines}
              data-slot={"review-feed-skeleton-body"}
            >
              <div
                className={cn(
                  styles.cursorSkeletonLine,
                  styles.cursorSkeletonLineWide,
                )}
              />
              <div
                className={cn(
                  styles.cursorSkeletonLine,
                  styles.cursorSkeletonLineWide,
                )}
              />
              <div
                className={cn(
                  styles.cursorSkeletonLine,
                  styles.cursorSkeletonLineShort,
                )}
              />
            </div>
          </div>
        ))}
      {state === "error" && (
        <div className={styles.cursorError} role={"alert"}>
          <p className={styles.cursorErrorText}>{errorMessage}</p>
          <button
            type={"button"}
            className={styles.cursorRetryButton}
            onClick={onRetry}
          >
            {retryLabel}
          </button>
        </div>
      )}
      {state === "end" && (
        <p className={styles.cursorEndLabel} data-slot={"review-feed-end"}>
          {endLabel}
        </p>
      )}
    </div>
  );
}
