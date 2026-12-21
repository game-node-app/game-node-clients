import { useState } from "react";
import { Modal } from "#@/util";
import { Skeleton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { Review, StatisticsSourceRequestDto } from "@repo/wrapper/server";
import { IconChevronRight, IconPencil } from "@tabler/icons-react";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { GameInfoReviewEditorView } from "#@/components/game/info/review/editor/GameInfoReviewEditorView";
import {
  REVIEW_EDITOR_MODAL_CLASS_NAMES,
  REVIEW_EDITOR_MODAL_STYLES,
} from "#@/components/game/info/review/editor/reviewEditorModalConfig";
import { LibraryStars } from "#@/components/library/primitives/LibraryStars";
import { formatLibraryDate } from "#@/components/library/util/formatLibraryEntry";
import {
  countReviewCaptureIds,
  stripReviewCaptureMarkers,
} from "#@/components/review/captures/reviewCaptureContentModel";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { ReviewListItem } from "#@/components/review/view/ReviewListItem";
import { useItemStatistics } from "#@/components/statistics/hooks/useItemStatistics";
import { useUserLike } from "#@/components/statistics/hooks/useUserLike";
import { cn } from "#@/util";
import { formatEntryRating, stripEntryHtml } from "./format";

export interface CollectionEntryReviewCardProps {
  userId: string;
  gameId: number;
  ownerName?: string;
  isOwner: boolean;
  /** Mobile section (M8′/M9′): header outside a 12px card. */
  compact?: boolean;
  id?: string;
}

function ReviewEngagementRow({
  review,
  isOwner,
  compact,
  onReadFull,
}: {
  review: Review;
  isOwner: boolean;
  compact: boolean;
  onReadFull: () => void;
}) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const [likesCount, isLiked, toggleLike] = useUserLike({
    sourceId: review.id,
    sourceType: StatisticsSourceRequestDto.sourceType.REVIEW,
  });
  const statisticsQuery = useItemStatistics(
    review.id,
    StatisticsSourceRequestDto.sourceType.REVIEW,
  );
  const commentsCount = statisticsQuery.data?.commentsCount ?? 0;

  const likeButton = !isOwner ? (
    <button
      type="button"
      aria-pressed={isLiked}
      onClick={async () => {
        if (!viewerId) {
          await redirectToAuth();
          return;
        }
        toggleLike();
      }}
      className={cn(
        "pointer-events-auto inline-flex h-8 shrink-0 items-center justify-center rounded-[4px] border border-nav-border bg-nav-raised px-3 text-[14px] font-medium text-nav-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
        isLiked && "border-brand bg-nav-accent-subtle text-brand",
      )}
    >
      {isLiked
        ? t("library.entryPage.review.liked")
        : t("library.entryPage.review.like")}
    </button>
  ) : null;

  if (compact) {
    return (
      <div className="pointer-events-none flex w-full flex-wrap items-center gap-3">
        {likeButton}
        <p className="text-[12px] font-medium text-dimmed-1">
          {t("library.entryPage.review.likes", { count: likesCount })}
          {" · "}
          {t("library.entryPage.review.commentsCount", {
            count: commentsCount,
          })}
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-4">
      {likeButton}
      <p className="text-[12px] font-medium text-dimmed-1">
        {t("library.entryPage.review.likes", { count: likesCount })}
      </p>
      <p className="text-[12px] font-medium text-dimmed-1">
        {t("library.entryPage.review.commentsCount", { count: commentsCount })}
      </p>
      <button
        type="button"
        onClick={onReadFull}
        className="pointer-events-auto inline-flex items-center gap-1 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        {t("library.entryPage.review.readFull")}
        <IconChevronRight size={14} aria-hidden />
      </button>
    </div>
  );
}

function RatingLine({ review, compact }: { review: Review; compact: boolean }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const date = formatLibraryDate(review.createdAt, language) ?? "—";
  const rating = formatEntryRating(review.rating, language);

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <LibraryStars rating={review.rating} size={16} />
        <p className="text-[12px] text-dimmed-1">{`${rating} · ${date}`}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <LibraryStars rating={review.rating} size={18} />
      <p className="text-[14px] font-semibold text-nav-text">{rating}</p>
      <p className="text-[12px] text-dimmed-1">
        {t("library.entryPage.review.writtenOn", { date })}
      </p>
    </div>
  );
}

/**
 * W7′/W8′/M8′/M9′ "Avaliação": rating, excerpt, like button for visitors and
 * the full review in a modal. Owners edit it in place through the shared review
 * editor; a game without a review keeps a quiet empty state.
 */
export function CollectionEntryReviewCard({
  userId,
  gameId,
  ownerName,
  isOwner,
  compact = false,
  id,
}: CollectionEntryReviewCardProps) {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const reviewQuery = useReviewForUserIdAndGameId(userId, gameId);
  const [reviewOpened, reviewOpenedUtils] = useDisclosure(false);
  const [editorOpened, editorOpenedUtils] = useDisclosure(false);
  const [mobileReviewOpened, setMobileReviewOpened] = useState(false);

  const review = reviewQuery.data ?? null;
  const excerpt = stripEntryHtml(stripReviewCaptureMarkers(review?.content));
  const captureCount = review
    ? Math.max(
        review.captures?.length ?? 0,
        countReviewCaptureIds(review.content),
      )
    : 0;
  const excerptText =
    excerpt ||
    (captureCount > 0
      ? t("reviews.captures.previewCount", { count: captureCount })
      : "");
  const isLoading = reviewQuery.isLoading;
  const loadingState = (
    <div className="flex w-full flex-col gap-3">
      <Skeleton height={18} width="45%" radius="sm" />
      <Skeleton height={compact ? 42 : 48} radius="sm" />
      <Skeleton height={24} width="60%" radius="sm" />
    </div>
  );
  const title = isOwner
    ? t("library.entryPage.review.ownTitle")
    : t("library.entryPage.review.ownerTitle", {
        username: ownerName ?? "",
      });
  const fullReviewModalOpened = compact ? mobileReviewOpened : reviewOpened;
  const closeFullReview = () => {
    if (compact) {
      setMobileReviewOpened(false);
    } else {
      reviewOpenedUtils.close();
    }
  };
  const openFullReview = () => {
    if (compact) {
      setMobileReviewOpened(true);
    } else {
      reviewOpenedUtils.open();
    }
  };

  const emptyState = (
    <div className="flex w-full flex-col items-start gap-3">
      <p className="text-[13px] text-nav-muted">
        {isOwner
          ? t("library.entryPage.review.emptyOwner")
          : t("library.entryPage.review.emptyVisitor", {
              username: ownerName ?? "",
            })}
      </p>
      {isOwner ? (
        <button
          type="button"
          onClick={editorOpenedUtils.open}
          className="pointer-events-auto inline-flex h-8 items-center justify-center rounded-[4px] border border-nav-border bg-nav-raised px-3 text-[14px] font-medium text-nav-text transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {t("library.entryPage.review.write")}
        </button>
      ) : null}
    </div>
  );

  const modals = (
    <>
      <Modal
        title={title}
        opened={fullReviewModalOpened}
        onClose={closeFullReview}
        size="xl"
        fullScreen={onMobile}
      >
        {review ? <ReviewListItem review={review} /> : null}
      </Modal>
      <Modal
        opened={editorOpened}
        onClose={editorOpenedUtils.close}
        withCloseButton={false}
        padding={0}
        fullScreen={onMobile}
        styles={REVIEW_EDITOR_MODAL_STYLES}
        classNames={REVIEW_EDITOR_MODAL_CLASS_NAMES}
      >
        <GameInfoReviewEditorView
          gameId={gameId}
          onCancel={editorOpenedUtils.close}
          onSaved={editorOpenedUtils.close}
        />
      </Modal>
    </>
  );

  if (compact) {
    return (
      <section id={id} className="flex w-full flex-col gap-2">
        <div className="flex w-full items-center gap-2">
          <p className="truncate text-[15px] font-semibold text-nav-text">
            {title}
          </p>
          <span className="flex-1" />
          {isOwner && review ? (
            <button
              type="button"
              onClick={editorOpenedUtils.open}
              className="shrink-0 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              {t("library.entryPage.review.edit")}
            </button>
          ) : null}
        </div>

        <div className="relative flex w-full flex-col gap-3 rounded-[12px] border border-nav-border bg-nav-surface p-[14px]">
          {review ? (
            <>
              <button
                type="button"
                onClick={openFullReview}
                aria-label={t("library.entryPage.review.readFull")}
                className="absolute inset-0 z-0 rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              />
              <div className="pointer-events-none relative z-10 flex flex-col gap-3">
                <RatingLine review={review} compact />
                {excerptText ? (
                  <p className="line-clamp-3 text-[14px] leading-[21px] text-nav-muted">
                    {excerptText}
                  </p>
                ) : null}
                <ReviewEngagementRow
                  review={review}
                  isOwner={isOwner}
                  compact
                  onReadFull={openFullReview}
                />
              </div>
            </>
          ) : isLoading ? (
            loadingState
          ) : (
            emptyState
          )}
        </div>
        {modals}
      </section>
    );
  }

  return (
    <section
      id={id}
      className="flex w-full flex-col gap-4 rounded-[16px] border border-nav-border bg-nav-surface p-5"
    >
      <div className="flex w-full items-center gap-2">
        <p className="truncate text-[16px] font-semibold text-nav-text">
          {title}
        </p>
        <span className="flex-1" />
        {isOwner && review ? (
          <button
            type="button"
            onClick={editorOpenedUtils.open}
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {t("library.entryPage.review.edit")}
            <IconPencil size={14} aria-hidden />
          </button>
        ) : null}
      </div>

      {review ? (
        <>
          <RatingLine review={review} compact={false} />
          {excerptText ? (
            <p className="line-clamp-3 text-[14px] leading-[22px] text-nav-muted">
              {excerptText}
            </p>
          ) : null}
          <ReviewEngagementRow
            review={review}
            isOwner={isOwner}
            compact={false}
            onReadFull={openFullReview}
          />
        </>
      ) : isLoading ? (
        loadingState
      ) : (
        emptyState
      )}
      {modals}
    </section>
  );
}
