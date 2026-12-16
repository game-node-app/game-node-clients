import type { MouseEvent as ReactMouseEvent } from "react";
import { useTranslation } from "@repo/locales";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { FollowService } from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useFollowStatus } from "#@/components/follow/hooks/useFollowStatus";
import { invalidateFollowedUserQueries } from "#@/components/follow/hooks/useUserFollow";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import {
  formatFeedHours,
  getFeedLocale,
} from "#@/components/review/feed/feedModel";
import { cn, createErrorNotification, Link, Modal } from "#@/util";
import styles from "./GameReviews.module.css";
import { GameAuthorRail } from "./GameAuthorRail";

export interface GameAuthorSheetProps {
  item: ReviewFeedItemDto | null;
  onClose: () => void;
  onLinkClick: (
    href: string,
    event: ReactMouseEvent<HTMLAnchorElement>,
  ) => void;
}

export function GameAuthorSheet({
  item,
  onClose,
  onLinkClick,
}: GameAuthorSheetProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const ownUserId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const queryClient = useQueryClient();
  const targetUserId = item?.profileUserId;
  const followStatus = useFollowStatus(ownUserId, targetUserId);
  const isFollowing = followStatus.data?.isFollowing ?? false;

  const followMutation = useMutation({
    mutationFn: async (action: "register" | "remove") => {
      if (!targetUserId) return;
      if (action === "register") {
        if (isFollowing) return;
        await FollowService.followControllerRegisterFollowV1({
          followedUserId: targetUserId,
        });
        return;
      }
      await FollowService.followControllerRemoveFollowV1({
        followedUserId: targetUserId,
      });
    },
    onSuccess: () => {
      if (!targetUserId) return;
      void invalidateFollowedUserQueries(queryClient, targetUserId);
      void queryClient.invalidateQueries({
        queryKey: ["user", "follow", "info"],
      });
    },
    onError: createErrorNotification,
    onSettled: () => {
      followStatus.invalidate();
    },
  });

  const username = item?.profile?.username ?? item?.profile?.slug ?? "";
  const profileHref = item ? `/profile/${item.profileUserId}` : "";

  const contextParts: string[] = [];
  if (item?.authorContext) {
    const authorContext = item.authorContext;
    if (
      authorContext.playtimeSeconds != null &&
      authorContext.playtimeSeconds > 0
    ) {
      const hours = Math.max(
        1,
        Math.round(authorContext.playtimeSeconds / 3600),
      );
      contextParts.push(
        t("reviews.game.authorSheet.hoursInGame", {
          hours: formatFeedHours(hours, locale),
          game: item.game.name,
        }),
      );
    }
    if (authorContext.status) {
      contextParts.push(t(`reviews.feed.status.${authorContext.status}`));
    }
    if (authorContext.platform) {
      contextParts.push(authorContext.platform);
    }
  }
  const contextText = contextParts.join(" · ");
  const hasOtherReviews = (item?.focus?.otherReviews?.length ?? 0) > 0;

  return (
    <Modal
      opened={item != null}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      breakpoints={[0.9, 1]}
      initialBreakpoint={0.9}
      expandToScroll
      classNames={{
        content: styles.sheetModal,
        body: cn("p-0", styles.sheetContent),
      }}
    >
      {item && (
        <div className={styles.authorSheet} data-slot="game-author-sheet">
          <div className={styles.sheetHandle} aria-hidden />
          <div className={styles.authorSheetHeader}>
            <div
              className={styles.authorSheetAvatar}
              data-slot="game-author-sheet-avatar"
            >
              <UserAvatar
                userId={item.profileUserId}
                profile={item.profile}
                name={username}
                size={56}
                radius="xl"
              />
            </div>
            <div className={styles.authorSheetIdentity}>
              <h2 className={styles.authorSheetName}>{username}</h2>
              {contextText && (
                <p
                  className={styles.authorSheetContext}
                  data-slot="game-author-sheet-context"
                >
                  {contextText}
                </p>
              )}
            </div>
          </div>
          <div className={styles.authorSheetActions}>
            <button
              type="button"
              className={cn(styles.sheetButton, styles.sheetButtonFollow)}
              data-slot="game-author-sheet-follow"
              data-following={isFollowing || undefined}
              aria-pressed={isFollowing}
              disabled={followMutation.isPending}
              onClick={() => {
                if (!ownUserId) {
                  void redirectToAuth();
                  return;
                }
                followMutation.mutate(isFollowing ? "remove" : "register");
              }}
            >
              {t(
                isFollowing
                  ? "reviews.game.authorSheet.following"
                  : "reviews.game.authorSheet.follow",
              )}
            </button>
            <Link
              href={profileHref}
              className={styles.sheetButton}
              data-slot="game-author-sheet-profile"
              onClick={(event) => onLinkClick(profileHref, event)}
            >
              {t("reviews.game.authorSheet.viewProfile")}
            </Link>
          </div>
          {hasOtherReviews && (
            <>
              <div
                className={styles.sheetHairline}
                data-slot="game-author-sheet-hairline"
                aria-hidden
              />
              <GameAuthorRail
                item={item}
                layout="mobile"
                onLinkClick={onLinkClick}
              />
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
