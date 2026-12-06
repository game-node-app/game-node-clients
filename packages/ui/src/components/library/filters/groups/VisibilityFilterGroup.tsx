import { IconEye, IconLock, IconUsers } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import {
  LIBRARY_QUERY_VISIBILITY_VALUES,
  type LibraryVisibility,
} from "#@/components/library/state/libraryQuery";
import { toggleVisibilityFilter } from "../filterDraft";
import { FilterChipToggle } from "./FilterChipToggle";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

function VisibilityIcon({ visibility }: { visibility: LibraryVisibility }) {
  const Icon =
    visibility === "public"
      ? IconEye
      : visibility === "followers"
        ? IconUsers
        : IconLock;
  return <Icon size={12} aria-hidden />;
}

export function VisibilityFilterGroup({
  value,
  onPatch,
  showHeader = true,
  mobile = false,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();

  return (
    <FilterGroup
      groupKey="visibility"
      label={t("library.filters.groups.visibility")}
      activeCount={value.visibility.length}
      showHeader={showHeader}
    >
      <div className="flex flex-wrap gap-1.5">
        {LIBRARY_QUERY_VISIBILITY_VALUES.map((visibility) => (
          <FilterChipToggle
            key={visibility}
            variant={mobile ? "mobile" : "chip"}
            selected={value.visibility.includes(visibility)}
            onClick={() => onPatch(toggleVisibilityFilter(value, visibility))}
            label={t(`library.filters.visibility.${visibility}` as never)}
            leading={<VisibilityIcon visibility={visibility} />}
            optionKey={`visibility:${visibility}`}
          />
        ))}
      </div>
    </FilterGroup>
  );
}
