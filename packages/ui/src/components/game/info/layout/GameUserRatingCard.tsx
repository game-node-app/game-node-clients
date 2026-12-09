import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { GameProgressBar } from "#@/components/game/info/layout/GameProgressBar";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { useReviewsScore } from "#@/components/review/hooks/useReviewsScore";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface GameUserRatingCardProps {
  gameId: number;
  /**
   * `reviews` adds the "Mediana das notas" caption under the average, as the
   * reviews tab does; `overview` omits it.
   * @default "overview"
   */
  variant?: "overview" | "reviews";
  className?: string;
}

const RATING_VALUES = [5, 4, 3, 2, 1] as const;

/**
 * "Avaliação dos usuários" card: average, stars and the 5→1 distribution with
 * counts. Shared by the overview and reviews tabs.
 */
export function GameUserRatingCard({
  gameId,
  variant = "overview",
  className,
}: GameUserRatingCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const scoreQuery = useReviewsScore(gameId);
  const score = scoreQuery.data;
  const distribution = score?.distribution;
  const total = distribution?.total ?? 0;
  const hasReviews = total > 0 && score?.median != undefined;

  const formatNumber = (value: number) =>
    new Intl.NumberFormat(locale).format(value);
  const formatAverage = (value: number) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value);

  return (
    <GamePanel
      title={t("game.page.rating.title")}
      action={
        hasReviews ? (
          <span className="text-[14px] font-medium text-brand">
            {formatNumber(total)}
          </span>
        ) : undefined
      }
      className={cn("lg:gap-3", className)}
    >
      {hasReviews ? (
        <>
          {/* Figma: 32 bold median, 12 gap, 16 px stars with a 3 gap. */}
          <div
            className="flex items-center gap-3"
            data-slot="game-rating-average"
          >
            <span className="text-[32px] leading-none font-bold text-foreground">
              {formatAverage(score.median)}
            </span>
            <GameStarRating
              value={score.median}
              size={16}
              className="gap-[3px]"
            />
          </div>
          <div className="flex flex-col gap-2">
            {variant === "reviews" && (
              <p className="text-[12px] leading-4 text-dimmed-1">
                {t("game.page.rating.medianCaption")}
              </p>
            )}
            {/* Figma: 24 px rows (12/16 digit and count, 6 px track, 8 gaps). */}
            <div className="flex flex-col gap-2">
              {RATING_VALUES.map((rating) => {
                const count = distribution?.[rating] ?? 0;
                const percentage = total > 0 ? (count / total) * 100 : 0;

                return (
                  <div
                    key={rating}
                    className={cn("flex items-center gap-2.5")}
                    data-slot="game-rating-row"
                  >
                    <span className="w-2.5 shrink-0 text-[12px] leading-4 text-dimmed-2">
                      {rating}
                    </span>
                    <GameProgressBar
                      value={percentage}
                      height={6}
                      label={t("game.page.rating.distributionLabel", {
                        rating,
                        count,
                      })}
                      className="w-60 shrink-0"
                    />
                    <span className="shrink-0 text-[12px] leading-4 text-dimmed-1">
                      {formatNumber(count)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        !scoreQuery.isLoading && (
          <p className="text-[13px] leading-5 text-dimmed-2">
            {t("game.messages.notEnoughReviews")}
          </p>
        )
      )}
    </GamePanel>
  );
}
