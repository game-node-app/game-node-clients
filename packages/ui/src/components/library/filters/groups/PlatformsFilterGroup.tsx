import { useState } from "react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { togglePlatformFilter } from "../filterDraft";
import { FilterCheckboxRow } from "./FilterCheckboxRow";
import { FilterChipToggle } from "./FilterChipToggle";
import { FilterGroup } from "./FilterGroup";
import { PlatformIcon } from "./PlatformIcon";
import type { LibraryFilterGroupProps } from "./types";

const COLLAPSED_PLATFORM_COUNT = 4;

export function PlatformsFilterGroup({
  value,
  onPatch,
  source,
  showCounts = true,
  showHeader = true,
  mobile = false,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  const selectedPlatforms = source.platforms.filter((platform) =>
    value.platformIds.includes(platform.id),
  );
  const collapsed = source.platforms.slice(0, COLLAPSED_PLATFORM_COUNT);
  const pinnedSelected = selectedPlatforms.filter(
    (platform) => !collapsed.some((candidate) => candidate.id === platform.id),
  );
  const visible = expanded
    ? source.platforms
    : [...collapsed, ...pinnedSelected];
  const hiddenCount = source.platforms.length - visible.length;

  const toggle = (platformId: number) => {
    onPatch(togglePlatformFilter(value, platformId));
  };

  const showMoreLabel = mobile
    ? t("library.filters.platforms.showMoreShort", { count: hiddenCount })
    : t("library.filters.platforms.showMore", { count: hiddenCount });

  return (
    <FilterGroup
      groupKey="platforms"
      label={t("library.filters.groups.platforms")}
      activeCount={value.platformIds.length}
      showHeader={showHeader}
    >
      {mobile ? (
        <div className="flex flex-wrap gap-2">
          {visible.map((platform) => (
            <FilterChipToggle
              key={platform.id}
              variant="mobile"
              selected={value.platformIds.includes(platform.id)}
              onClick={() => toggle(platform.id)}
              label={platform.shortName}
              leading={
                <PlatformIcon
                  name={platform.name}
                  abbreviation={platform.shortName}
                  size={13}
                />
              }
              optionKey={`platform:${platform.id}`}
            />
          ))}
          {source.platforms.length > COLLAPSED_PLATFORM_COUNT ? (
            <FilterChipToggle
              variant="mobile"
              selected={false}
              onClick={() => setExpanded((previous) => !previous)}
              label={
                expanded && hiddenCount === 0
                  ? t("library.filters.platforms.showLess")
                  : showMoreLabel
              }
              optionKey="platforms:toggle-more"
            />
          ) : null}
        </div>
      ) : (
        <>
          <div className="flex flex-col">
            {visible.map((platform) => (
              <FilterCheckboxRow
                key={platform.id}
                checked={value.platformIds.includes(platform.id)}
                onChange={() => toggle(platform.id)}
                label={platform.name}
                count={showCounts ? platform.count : undefined}
                leading={
                  <PlatformIcon
                    name={platform.name}
                    abbreviation={platform.shortName}
                  />
                }
                optionKey={`platform:${platform.id}`}
              />
            ))}
          </div>
          {source.platforms.length > COLLAPSED_PLATFORM_COUNT ? (
            <button
              type="button"
              onClick={() => setExpanded((previous) => !previous)}
              className={cn(
                "inline-flex w-fit items-center gap-1 text-xs font-medium text-brand transition-colors hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
              )}
              data-slot="library-filter-platforms-toggle"
            >
              {expanded
                ? t("library.filters.platforms.showLess")
                : showMoreLabel}
            </button>
          ) : null}
        </>
      )}
    </FilterGroup>
  );
}
