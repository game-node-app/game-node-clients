import { useState } from "react";
import { IconFolder, IconSearch } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { toggleCollectionFilter } from "../filterDraft";
import { FilterCheckboxRow } from "./FilterCheckboxRow";
import { FilterGroup } from "./FilterGroup";
import type { LibraryFilterGroupProps } from "./types";

export function CollectionsFilterGroup({
  value,
  onPatch,
  source,
  showCounts = true,
  showHeader = true,
}: LibraryFilterGroupProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const collections =
    normalizedSearch.length === 0
      ? source.collections
      : source.collections.filter((collection) =>
          collection.name.toLocaleLowerCase().includes(normalizedSearch),
        );

  return (
    <FilterGroup
      groupKey="collections"
      label={t("library.filters.groups.collections")}
      activeCount={value.collectionIds.length + (value.notInCollection ? 1 : 0)}
      showHeader={showHeader}
    >
      <div className="flex h-8 w-full items-center gap-2 rounded-lg border border-nav-border bg-nav-surface px-2.5">
        <IconSearch size={14} aria-hidden className="shrink-0 text-dimmed-1" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          placeholder={t("library.filters.collections.searchPlaceholder")}
          aria-label={t("library.filters.collections.searchPlaceholder")}
          className="min-w-0 flex-1 bg-transparent text-xs text-nav-text placeholder:text-dimmed-1 focus:outline-none"
          data-slot="library-filter-collections-search"
        />
      </div>
      <div className="flex max-h-56 flex-col overflow-y-auto">
        {collections.map((collection) => (
          <FilterCheckboxRow
            key={collection.id}
            checked={value.collectionIds.includes(collection.id)}
            onChange={() =>
              onPatch(toggleCollectionFilter(value, collection.id))
            }
            label={collection.name}
            count={showCounts ? collection.count : undefined}
            leading={<IconFolder size={14} aria-hidden />}
            optionKey={`collection:${collection.id}`}
          />
        ))}
        {collections.length === 0 ? (
          <p className="py-1 text-xs text-dimmed-1">
            {t("library.actions.noCollections")}
          </p>
        ) : null}
        <FilterCheckboxRow
          checked={value.notInCollection}
          onChange={(checked) => onPatch({ notInCollection: checked })}
          label={t("library.filters.collections.notInCollection")}
          count={showCounts ? source.outsideAnyCollection : undefined}
          leading={<IconFolder size={14} aria-hidden />}
          optionKey="collections:notInCollection"
        />
      </div>
    </FilterGroup>
  );
}
