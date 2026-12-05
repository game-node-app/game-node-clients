import { useTranslation } from "@repo/locales";
import { LIBRARY_CONTENT_TYPE_GROUPS } from "#@/components/library/state/contentTypes";
import { getContentTypeSelection, toggleContentType } from "../filterDraft";
import { FilterCheckboxRow } from "./FilterCheckboxRow";
import { FilterChipToggle } from "./FilterChipToggle";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

export function ContentTypeFilterGroup({
  value,
  onPatch,
  source,
  showCounts = true,
  showHeader = true,
  mobile = false,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();
  const selection = getContentTypeSelection(value);

  return (
    <FilterGroup
      groupKey="contentType"
      label={t("library.filters.groups.contentType")}
      activeCount={value.types?.length}
      showHeader={showHeader}
    >
      {mobile ? (
        <div className="flex flex-wrap gap-1.5">
          {LIBRARY_CONTENT_TYPE_GROUPS.map((group) => {
            const selected = selection.includes(group.value);
            return (
              <FilterChipToggle
                key={group.value}
                variant="mobile"
                selected={selected}
                disabled={selected && selection.length === 1}
                onClick={() => onPatch(toggleContentType(value, group.value))}
                label={t(group.labelKey as never)}
                count={source.contentTypeCounts[group.value]}
                optionKey={`contentType:${group.value}`}
              />
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col">
          {LIBRARY_CONTENT_TYPE_GROUPS.map((group) => {
            const selected = selection.includes(group.value);
            return (
              <FilterCheckboxRow
                key={group.value}
                checked={selected}
                disabled={selected && selection.length === 1}
                onChange={() => onPatch(toggleContentType(value, group.value))}
                label={t(group.labelKey as never)}
                count={
                  showCounts ? source.contentTypeCounts[group.value] : undefined
                }
                optionKey={`contentType:${group.value}`}
              />
            );
          })}
        </div>
      )}
    </FilterGroup>
  );
}
