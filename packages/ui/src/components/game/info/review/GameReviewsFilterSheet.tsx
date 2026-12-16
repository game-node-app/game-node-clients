import { useEffect, useState } from "react";
import { useTranslation } from "@repo/locales";
import type { ReviewScoreDistribution } from "@repo/wrapper/server";
import { cn, Modal } from "#@/util";
import styles from "./GameReviews.module.css";
import { GameRatingFilter } from "./GameRatingFilter";

type RatingKey = "1" | "2" | "3" | "4" | "5";

export interface GameReviewsFilterSheetProps {
  opened: boolean;
  onClose: () => void;
  distribution?: ReviewScoreDistribution | null;
  total?: number;
  rating?: number | null;
  withContent?: boolean;
  onApply: (next: { rating?: number; withContent: boolean }) => void;
  onClear: () => void;
}

export function GameReviewsFilterSheet({
  opened,
  onClose,
  distribution,
  total,
  rating,
  withContent = false,
  onApply,
  onClear,
}: GameReviewsFilterSheetProps) {
  const { t } = useTranslation();
  const [draftRating, setDraftRating] = useState<number | undefined>(
    rating ?? undefined,
  );
  const [draftWithContent, setDraftWithContent] = useState(withContent);

  useEffect(() => {
    if (!opened) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reopening the sheet resets the draft to the applied filters
    setDraftRating(rating ?? undefined);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reopening the sheet resets the draft to the applied filters
    setDraftWithContent(withContent);
  }, [opened, rating, withContent]);

  const draftCount =
    draftRating != null && distribution != null
      ? (distribution[String(draftRating) as RatingKey] ?? 0)
      : 0;
  const applyLabel =
    draftRating != null && !draftWithContent
      ? t("reviews.game.ratingsFilter.applyWithCount", {
          count: draftCount,
        })
      : t("reviews.game.ratingsFilter.apply");

  const handleToggleRating = (nextRating: number) => {
    setDraftRating((previous) =>
      previous === nextRating ? undefined : nextRating,
    );
  };

  const handleClear = () => {
    setDraftRating(undefined);
    setDraftWithContent(false);
    onClear();
    onClose();
  };

  const handleApply = () => {
    onApply({ rating: draftRating, withContent: draftWithContent });
    onClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      breakpoints={[0.75, 1]}
      initialBreakpoint={0.75}
      expandToScroll
      classNames={{
        content: styles.sheetModal,
        body: cn("p-0", styles.sheetContent),
      }}
    >
      <div className={styles.filterSheet} data-slot="game-reviews-filter-sheet">
        <div className={styles.sheetHandle} aria-hidden />
        <h2 className={styles.filterSheetTitle}>
          {t("reviews.game.ratingsFilter.sheetTitle")}
        </h2>

        <GameRatingFilter
          layout="mobile"
          showHeader={false}
          distribution={distribution}
          total={total}
          activeRating={draftRating ?? null}
          onToggleRating={handleToggleRating}
        />

        <div className={styles.filterSheetSwitchRow}>
          <div className={styles.filterSheetSwitchCopy}>
            <p className={styles.filterSheetSwitchTitle}>
              {t("reviews.game.ratingsFilter.onlyWithTextTitle")}
            </p>
            <p className={styles.filterSheetSwitchDesc}>
              {t("reviews.game.ratingsFilter.onlyWithTextDesc")}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            className={styles.switchButton}
            data-slot="game-reviews-filter-with-content"
            data-checked={draftWithContent}
            aria-checked={draftWithContent}
            aria-label={t("reviews.game.ratingsFilter.onlyWithTextTitle")}
            onClick={() => setDraftWithContent((previous) => !previous)}
          >
            <span className={styles.switchTrack} aria-hidden>
              <span className={styles.switchKnob} />
            </span>
          </button>
        </div>

        <div className={styles.filterSheetFooter}>
          <button
            type="button"
            className={styles.filterSheetClear}
            data-slot="game-reviews-filter-clear"
            onClick={handleClear}
          >
            {t("reviews.game.ratingsFilter.clear")}
          </button>
          <button
            type="button"
            className={styles.filterSheetApply}
            data-slot="game-reviews-filter-apply"
            onClick={handleApply}
          >
            {applyLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
