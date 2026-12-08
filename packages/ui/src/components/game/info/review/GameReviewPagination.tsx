import { buildReviewPageItems } from "#@/components/game/info/review/util/buildReviewPageItems";
import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";

export interface GameReviewPaginationProps {
  /** Current page, 1-based. */
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}

const ITEM_CLASS =
  "flex size-9 shrink-0 items-center justify-center rounded-lg text-[13px] font-medium";

/**
 * Numeric pagination of the reviews list (`Rodapé da lista` in Figma): 36 px
 * raised squares, the current page brand-filled and a raised "…" for gaps.
 */
export function GameReviewPagination({
  page,
  totalPages,
  onChange,
  className,
}: GameReviewPaginationProps) {
  const { t } = useTranslation();

  if (totalPages <= 1) return null;

  const items = buildReviewPageItems(page, totalPages);

  return (
    <nav
      aria-label={t("game.page.reviews.paginationLabel")}
      className={cn(
        "flex w-full items-start justify-center overflow-clip",
        className,
      )}
      data-slot="game-review-pagination"
    >
      <div className="flex items-start gap-1.5">
        {items.map((item, index) => {
          if (item === "gap") {
            return (
              <span
                key={`gap-${index}`}
                aria-hidden
                className={cn(ITEM_CLASS, "bg-nav-raised text-foreground")}
                data-slot="game-review-pagination-gap"
              >
                …
              </span>
            );
          }

          const isCurrent = item === page;

          return (
            <button
              key={item}
              type="button"
              aria-label={t("game.page.reviews.pageLabel", { page: item })}
              aria-current={isCurrent ? "page" : undefined}
              onClick={() => onChange(item)}
              className={cn(
                ITEM_CLASS,
                "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
                isCurrent
                  ? "bg-brand text-[var(--gn-brand-filled-text)]"
                  : "bg-nav-raised text-foreground hover:bg-panel-rail",
              )}
              data-slot="game-review-pagination-page"
              data-current={isCurrent || undefined}
            >
              {item}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
