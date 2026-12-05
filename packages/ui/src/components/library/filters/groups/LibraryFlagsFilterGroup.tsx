import { Switch } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

interface FlagSwitchRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  optionKey: string;
}

function FlagSwitchRow({
  label,
  checked,
  onChange,
  optionKey,
}: FlagSwitchRowProps) {
  return (
    <div
      className="flex w-full items-center justify-between gap-3"
      data-filter-option={optionKey}
      data-checked={checked ? "true" : "false"}
    >
      <span className="min-w-0 flex-1 text-sm text-nav-text">{label}</span>
      <Switch
        size="sm"
        color="brand"
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        aria-label={label}
      />
    </div>
  );
}

/**
 * "Library" toggles of W3: favorites only, custom cover and written review.
 * The favorites switch is redundant inside the favorites scope, so the panel
 * hides it there.
 */
export function LibraryFlagsFilterGroup({
  value,
  onPatch,
  showHeader = true,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();
  const isFavoritesScope = value.scope === "favorites";
  const activeCount = [
    value.isFavorite,
    value.hasCustomCover,
    value.hasReview === true,
  ].filter(Boolean).length;

  return (
    <FilterGroup
      groupKey="library"
      label={t("library.filters.groups.library")}
      activeCount={activeCount}
      showHeader={showHeader}
    >
      <div className="flex flex-col gap-3">
        {!isFavoritesScope ? (
          <FlagSwitchRow
            label={t("library.filters.toggles.favorites")}
            checked={value.isFavorite}
            onChange={(checked) => onPatch({ isFavorite: checked })}
            optionKey="library:isFavorite"
          />
        ) : null}
        <FlagSwitchRow
          label={t("library.filters.toggles.customCover")}
          checked={value.hasCustomCover}
          onChange={(checked) => onPatch({ hasCustomCover: checked })}
          optionKey="library:hasCustomCover"
        />
        <FlagSwitchRow
          label={t("library.filters.toggles.hasReview")}
          checked={value.hasReview === true}
          onChange={(checked) =>
            onPatch({ hasReview: checked ? true : undefined })
          }
          optionKey="library:hasReview"
        />
      </div>
    </FilterGroup>
  );
}
