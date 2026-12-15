import { lazy, Suspense, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import {
  CollectionsEntriesService,
  CreateUpdateCollectionEntryDto,
  type ReviewFeedItemDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useGame } from "#@/components/game/hooks/useGame";
import { useTimeToBeat } from "#@/components/game/ttb/useTimeToBeat";
import { useGames } from "#@/components/game/hooks/useGames";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import {
  getLibraryGameDeveloper,
  getLibraryGameGenre,
  getLibraryGameYear,
} from "#@/components/library/util/formatLibraryEntry";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { preferredPlatformsOptions } from "#@/components/preferred-platform/hooks/usePreferredPlatforms";
import { useReviewsForUserId } from "#@/components/review/hooks/useReviewsForUserId";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { useReviewsScore } from "#@/components/review/hooks/useReviewsScore";
import { hasReviewContent } from "#@/components/review/util/hasReviewContent";
import { createErrorNotification, Link, Modal, cn } from "#@/util";
import { notifications } from "@mantine/notifications";
import { usePreferredPlatforms } from "#@/components/preferred-platform/hooks/usePreferredPlatforms";
import styles from "./ReviewFeed.module.css";
import { getFeedCoverSrc } from "./feedImage";
import {
  formatFeedMonth,
  formatFeedScore,
  formatFeedShortDate,
  getFeedLocale,
} from "./feedModel";
import {
  getReviewFocusGameArt,
  REVIEW_FEED_FOCUS_GAME_DTO,
} from "./reviewFocus";

const GameInfoReviewEditorView = lazy(() =>
  import("../../game/info/review/editor/GameInfoReviewEditorView").then(
    (module) => ({ default: module.GameInfoReviewEditorView }),
  ),
);

export interface ReviewFocusPanelProps {
  item: ReviewFeedItemDto;
  layout: "web" | "mobile";
}

type ShelfStatus = "planned" | "playing" | "finished";

export function ReviewFocusPanel({ item, layout }: ReviewFocusPanelProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const userId = useUserId();
  const queryClient = useQueryClient();
  const signedIn = !!userId;

  const gameQuery = useGame(item.gameId, REVIEW_FEED_FOCUS_GAME_DTO);
  const game = gameQuery.data ?? null;
  const scoreQuery = useReviewsScore(item.gameId);
  const ttbQuery = useTimeToBeat(item.gameId);
  const entryQuery = useOwnCollectionEntryForGameId(item.gameId, signedIn);
  const entry = entryQuery.data ?? null;
  const reviewQuery = useReviewForUserIdAndGameId(userId, item.gameId);
  const preferredPlatformsQuery = usePreferredPlatforms({ enabled: signedIn });

  const otherReviewsQuery = useReviewsForUserId(item.profileUserId, 0, 6);
  const otherReviews = useMemo(
    () =>
      (otherReviewsQuery.data?.data ?? []).filter(
        (review) => review.id !== item.id,
      ),
    [item.id, otherReviewsQuery.data],
  );
  const otherGameIds = useMemo(
    () => [...new Set(otherReviews.map((review) => review.gameId))],
    [otherReviews],
  );
  const otherGamesQuery = useGames(
    { gameIds: otherGameIds, relations: { cover: true } },
    false,
  );
  const otherGamesById = useMemo(
    () => new Map((otherGamesQuery.data ?? []).map((game) => [game.id, game])),
    [otherGamesQuery.data],
  );
  const otherReviewItems = otherReviews
    .slice(0, 3)
    .filter((review) => otherGamesById.has(review.gameId));

  const [editorOpened, setEditorOpened] = useState(false);

  const shelfMutation = useMutation({
    mutationFn: async (status: ShelfStatus) => {
      let platformIds =
        entry?.ownedPlatforms?.map((platform) => platform.id) ?? [];
      if (platformIds.length === 0) {
        let preferred = preferredPlatformsQuery.data;
        if (!preferred) {
          try {
            preferred = await queryClient.fetchQuery(
              preferredPlatformsOptions(),
            );
          } catch {
            preferred = [];
          }
        }
        platformIds = (preferred ?? [])
          .filter((platform) => platform.enabled)
          .map((platform) => platform.platformId);
      }
      if (platformIds.length === 0) {
        const fallbackPlatform = game?.platforms?.[0]?.id;
        if (fallbackPlatform != null) platformIds = [fallbackPlatform];
      }
      if (platformIds.length === 0) {
        throw new Error(t("reviews.feed.focus.noPlatform"));
      }

      const now = new Date().toISOString();
      await CollectionsEntriesService.collectionsEntriesControllerCreateOrUpdateV1(
        {
          gameId: item.gameId,
          collectionIds:
            entry?.collections?.map((collection) => collection.id) ?? [],
          platformIds,
          status: status as CreateUpdateCollectionEntryDto.status,
          visibility: entry?.visibility as
            | CreateUpdateCollectionEntryDto.visibility
            | undefined,
          startedAt: status === "playing" ? now : undefined,
          finishedAt: status === "finished" ? now : undefined,
        },
      );
    },
    onSuccess: () => {
      void invalidateLibraryContentQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["collection-entries"] });
      notifications.show({
        message: t("library.notifications.statusUpdated"),
      });
    },
    onError: createErrorNotification,
  });

  const gameHref = `/game/${item.gameId}?tab=reviews&reviewId=${item.id}`;
  const profileHref = `/profile/${item.profileUserId}`;
  const username = item.profile?.username ?? item.profile?.slug ?? "";
  const art = getReviewFocusGameArt(game);
  const panelArt =
    art ?? getFeedCoverSrc(item.game.cover, ImageSize.COVER_BIG_2X);

  const year = getLibraryGameYear(game ?? undefined);
  const detailsParts = [
    year != null ? String(year) : undefined,
    getLibraryGameDeveloper(game ?? undefined),
    getLibraryGameGenre(game ?? undefined),
  ].filter((part): part is string => part != null && part.length > 0);
  const detailsLabel = detailsParts.join(" · ");

  const score = scoreQuery.data;
  const scoreCount = score?.distribution?.total ?? 0;
  const formattedScore = formatFeedScore(score?.median, locale);
  const showScore = !!formattedScore && scoreCount > 0;

  const ttbMain = ttbQuery.data?.main ?? 0;
  const showTtb = ttbMain > 0;
  const ttbHours = Math.max(1, Math.round(ttbMain / 3600));

  const shelfValue = (() => {
    if (entryQuery.isLoading) return "…";
    if (!entry) return t("reviews.feed.focus.notInShelf");
    if (entry.status === "planned") {
      const month = formatFeedMonth(entry.plannedAt, locale);
      return month
        ? t("reviews.feed.focus.inQueueSince", { month })
        : t("reviews.feed.status.planned");
    }
    if (entry.status === "finished") {
      const month = formatFeedMonth(entry.finishedAt, locale);
      return month
        ? t("reviews.feed.focus.finishedIn", { month })
        : t("reviews.feed.status.finished");
    }
    return t(`reviews.feed.status.${entry.status}`);
  })();

  const primaryAction = (() => {
    if (!signedIn) return null;
    if (!entry) {
      return {
        label: t("reviews.feed.focus.wantToPlay"),
        disabled: entryQuery.isLoading,
        onClick: () => shelfMutation.mutate("planned"),
      };
    }
    if (entry.status === "planned") {
      return {
        label: t("reviews.feed.focus.startPlaying"),
        disabled: shelfMutation.isPending,
        onClick: () => shelfMutation.mutate("playing"),
      };
    }
    if (entry.status === "finished") {
      const hasReview = reviewQuery.data != null;
      return {
        label: hasReview
          ? t("reviews.feed.focus.editReview")
          : t("reviews.feed.focus.writeReview"),
        disabled: reviewQuery.isLoading,
        onClick: () => setEditorOpened(true),
      };
    }
    return {
      label: t("reviews.feed.focus.markFinished"),
      disabled: shelfMutation.isPending,
      onClick: () => shelfMutation.mutate("finished"),
    };
  })();

  return (
    <div
      className={cn(layout === "web" && styles.focusRail)}
      data-slot={"review-feed-focus-panel"}
    >
      <div className={styles.focusArt}>
        {panelArt && (
          <img
            src={panelArt}
            alt={item.game.name}
            loading={"lazy"}
            decoding={"async"}
            onError={(event) => {
              event.currentTarget.src = getFeedCoverSrc(
                item.game.cover,
                ImageSize.COVER_BIG_2X,
              );
            }}
          />
        )}
      </div>

      <div className={styles.focusInfo}>
        <h2 className={styles.focusTitle}>{game?.name ?? item.game.name}</h2>
        {detailsLabel && <p className={styles.focusDetails}>{detailsLabel}</p>}

        <div className={styles.focusFacts}>
          {showScore && (
            <div className={styles.focusFactRow}>
              <span className={styles.focusFactLabel}>
                {t("reviews.feed.focus.gameScore")}
              </span>
              <span className={styles.focusFactValue}>
                {t("reviews.feed.focus.scoreCount", {
                  score: formattedScore,
                  count: scoreCount,
                })}
              </span>
            </div>
          )}
          {showTtb && (
            <div className={styles.focusFactRow}>
              <span className={styles.focusFactLabel}>
                {t("reviews.feed.focus.timeToBeat")}
              </span>
              <span className={styles.focusFactValue}>
                {t("reviews.feed.focus.aboutHours", { hours: ttbHours })}
              </span>
            </div>
          )}
          {signedIn && (
            <div className={styles.focusFactRow}>
              <span className={styles.focusFactLabel}>
                {t("reviews.feed.focus.inYourShelf")}
              </span>
              <span className={styles.focusFactValue}>{shelfValue}</span>
            </div>
          )}
        </div>

        <div
          className={cn(
            styles.focusButtons,
            !primaryAction && styles.focusButtonsSingle,
          )}
        >
          {primaryAction && (
            <button
              type={"button"}
              className={styles.focusButton}
              disabled={primaryAction.disabled || shelfMutation.isPending}
              onClick={primaryAction.onClick}
              data-slot={"review-feed-focus-primary"}
            >
              {primaryAction.label}
            </button>
          )}
          <Link href={gameHref} className={styles.focusButton}>
            {t("reviews.feed.focus.viewGame")}
          </Link>
        </div>
      </div>

      {otherReviewItems.length > 0 && (
        <>
          <div className={styles.focusDivider} aria-hidden />
          <div>
            <div className={styles.focusAuthorHeader}>
              <h3 className={styles.focusAuthorTitle}>
                {t("reviews.feed.focus.moreFrom", { username })}
              </h3>
              <Link href={profileHref} className={styles.focusProfileLink}>
                {t("reviews.feed.focus.viewProfile")}
              </Link>
            </div>
            <div className={styles.otherReviewList}>
              {otherReviewItems.map((review) => {
                const otherGame = otherGamesById.get(review.gameId);
                const otherHref = `/game/${review.gameId}?tab=reviews&reviewId=${review.id}`;
                const date = formatFeedShortDate(
                  new Date(review.createdAt),
                  locale,
                );
                const kind = hasReviewContent(review.content)
                  ? t("reviews.feed.focus.withText")
                  : t("reviews.feed.focus.scoreOnly");
                return (
                  <Link
                    key={review.id}
                    href={otherHref}
                    className={styles.otherReviewCard}
                  >
                    <img
                      src={getFeedCoverSrc(
                        otherGame?.cover,
                        ImageSize.COVER_SMALL_2X,
                      )}
                      alt={otherGame?.name ?? ""}
                      loading={"lazy"}
                      decoding={"async"}
                      className={styles.otherReviewCover}
                      onError={(event) => {
                        event.currentTarget.src = "/img/game_placeholder.jpeg";
                      }}
                    />
                    <div className={styles.otherReviewBody}>
                      <p className={styles.otherReviewTitle}>
                        {otherGame?.name ?? ""}
                      </p>
                      <GameStarRating
                        value={review.rating}
                        size={14}
                        className={cn(styles.otherReviewStars, "gap-[1.75px]")}
                      />
                      <p className={styles.otherReviewMeta}>
                        {date} · {kind}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}

      <Modal
        opened={editorOpened}
        onClose={() => setEditorOpened(false)}
        title={t("reviews.feed.focus.reviewModalTitle")}
        size={"xl"}
      >
        {editorOpened && (
          <Suspense fallback={<CenteredLoading />}>
            <GameInfoReviewEditorView gameId={item.gameId} />
          </Suspense>
        )}
      </Modal>
    </div>
  );
}
