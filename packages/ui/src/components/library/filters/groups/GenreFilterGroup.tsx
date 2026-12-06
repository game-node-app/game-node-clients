import { useTranslation } from "@repo/locales";
import { toggleGenreFilter } from "../filterDraft";
import { FilterChipToggle } from "./FilterChipToggle";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

export function GenreFilterGroup({
  value,
  onPatch,
  source,
  showCounts = false,
  showHeader = true,
  mobile = false,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();

  return (
    <FilterGroup
      groupKey="genre"
      label={t("library.filters.groups.genre")}
      activeCount={value.genreIds.length}
      showHeader={showHeader}
    >
      <div className="flex flex-wrap gap-1.5">
        {source.genres.map((genre) => (
          <FilterChipToggle
            key={genre.id}
            variant={mobile ? "mobile" : "chip"}
            selected={value.genreIds.includes(genre.id)}
            onClick={() => onPatch(toggleGenreFilter(value, genre.id))}
            label={genre.name}
            count={showCounts ? genre.count : undefined}
            optionKey={`genre:${genre.id}`}
          />
        ))}
      </div>
    </FilterGroup>
  );
}
