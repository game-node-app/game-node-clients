import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface ExploreGenreChip {
  id: number;
  name: string;
}

interface ExploreGenreChipsProps {
  genres: ExploreGenreChip[];
  /** Selected genre ids; none means "All". */
  selectedGenreIds: number[];
  onSelect: (genreId: number | undefined) => void;
  className?: string;
}

/** Genre tabs: a swipeable row on small screens, wrapping on larger ones. */
const ExploreGenreChips = ({
  className,
  genres,
  selectedGenreIds,
  onSelect,
}: ExploreGenreChipsProps) => {
  const { t } = useTranslation();

  const chips = [{ id: undefined, name: t("explore.filters.all") }, ...genres];

  return (
    <div
      role={"group"}
      aria-label={t("explore.filters.genres")}
      className={cn(
        "flex gap-5 overflow-x-auto pr-6 [scrollbar-width:none] md:flex-wrap md:gap-y-0 md:overflow-visible md:pr-0 [&::-webkit-scrollbar]:hidden",
        // the right edge fades out to hint that the row scrolls
        "[mask-image:linear-gradient(to_right,black_calc(100%-32px),transparent)] md:[mask-image:none]", // theme-exempt: mask alpha, paints no color
        className,
      )}
    >
      {chips.map((chip) => {
        const isActive =
          chip.id === undefined
            ? selectedGenreIds.length === 0
            : selectedGenreIds.includes(chip.id);
        return (
          <UnstyledButton
            key={chip.id ?? "all"}
            aria-pressed={isActive}
            className={cn(
              "min-h-10 shrink-0 border-b-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-focus",
              isActive
                ? "border-accent font-bold text-foreground"
                : "border-transparent font-medium text-muted hover:text-foreground",
            )}
            onClick={() => onSelect(chip.id)}
          >
            {chip.name}
          </UnstyledButton>
        );
      })}
    </div>
  );
};

export { ExploreGenreChips };
