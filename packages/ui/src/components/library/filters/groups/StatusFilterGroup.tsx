import { useTranslation } from "@repo/locales";
import { LibraryStatusDot } from "#@/components/library/primitives/LibraryStatusDot";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state/libraryQuery";
import { toggleStatusFilter } from "../filterDraft";
import { FilterCheckboxRow } from "./FilterCheckboxRow";
import { FilterChipToggle } from "./FilterChipToggle";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

export function StatusFilterGroup({
  value,
  onPatch,
  source,
  showCounts = true,
  showHeader = true,
  mobile = false,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();

  const toggle = (status: LibraryEntryStatus) => {
    onPatch(toggleStatusFilter(value, status));
  };

  const options = LIBRARY_ENTRY_STATUSES.map((status) => ({
    status,
    label: t(`library.status.${status}`),
    count: source.statusCounts[status],
    selected: value.status.includes(status),
  }));

  return (
    <FilterGroup
      groupKey="status"
      label={t("library.filters.groups.status")}
      activeCount={value.status.length}
      showHeader={showHeader}
    >
      {mobile ? (
        <div className="flex flex-wrap gap-2">
          {options.map((option) => (
            <FilterChipToggle
              key={option.status}
              variant="mobile"
              selected={option.selected}
              onClick={() => toggle(option.status)}
              label={option.label}
              count={option.count}
              leading={<LibraryStatusDot status={option.status} size={7} />}
              optionKey={`status:${option.status}`}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col">
          {options.map((option) => (
            <FilterCheckboxRow
              key={option.status}
              checked={option.selected}
              onChange={() => toggle(option.status)}
              label={option.label}
              count={showCounts ? option.count : undefined}
              leading={<LibraryStatusDot status={option.status} size={8} />}
              optionKey={`status:${option.status}`}
            />
          ))}
        </div>
      )}
    </FilterGroup>
  );
}
