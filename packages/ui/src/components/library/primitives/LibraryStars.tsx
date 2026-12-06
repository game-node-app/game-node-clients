import {
  IconStar,
  IconStarFilled,
  IconStarHalfFilled,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface LibraryStarsProps {
  /** Owner rating, 0–5. `null` (or 0) renders five empty stars. */
  rating: number | null | undefined;
  /** Number of stars. Defaults to 5. */
  max?: number;
  /** Star size in pixels. Figma uses 12px in cards and table rows. */
  size?: number;
  className?: string;
  /** Overrides the accessible name. */
  label?: string;
}

/**
 * Figma library rating: five 12px stars, filled in brand, empty in the line
 * tone. Half stars round to the nearest 0.5 like the rest of the product, and
 * the accessible value always shows exactly one locale-formatted decimal
 * ("4,5" in pt-BR, "4.5" in en).
 */
export function LibraryStars({
  rating,
  max = 5,
  size = 12,
  className,
  label,
}: LibraryStarsProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const hasRating = rating != null && rating > 0;
  const rounded = hasRating
    ? Math.min(max, Math.max(0, Math.round(rating * 2) / 2))
    : 0;
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rounded);

  return (
    <span
      role="img"
      aria-label={
        label ??
        (hasRating
          ? t("library.cover.rating", { rating: formatted })
          : t("library.cover.noRating"))
      }
      className={cn("inline-flex shrink-0 items-center gap-0.5", className)}
      data-slot="library-stars"
      data-rating={hasRating ? rounded : undefined}
    >
      {Array.from({ length: max }, (_, index) => {
        const position = index + 1;
        const filled = rounded >= position;
        const half = !filled && rounded >= position - 0.5;
        const Icon = filled
          ? IconStarFilled
          : half
            ? IconStarHalfFilled
            : IconStar;

        return (
          <Icon
            key={position}
            size={size}
            aria-hidden
            className={cn(
              "shrink-0",
              filled || half ? "text-brand" : "text-line-strong",
            )}
            data-filled={filled || undefined}
            data-half={half || undefined}
          />
        );
      })}
    </span>
  );
}
