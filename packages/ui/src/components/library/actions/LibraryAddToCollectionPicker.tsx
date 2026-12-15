import { useMemo, useState } from "react";
import {
  Button,
  Group,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  BulkCollectionsActionDto,
  CollectionsService,
  type CollectionEntryListItemDto,
  type FindCollectionEntriesDto,
} from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { IconFolder, IconPlus, IconSearch } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useLibraryOptional } from "#@/components/library/context/LibraryContext";
import { useLibraryBulkAction } from "#@/components/library/hooks/useLibraryBulkAction";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { useUserLibrary } from "#@/components/library/hooks/useUserLibrary";
import { LibraryCheckbox } from "#@/components/library/primitives/LibraryCheckbox";
import { getLibrarySummaryFacets } from "#@/components/library/state";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { cn, createErrorNotification } from "#@/util";
import { useLibrarySelectionEntries } from "./useLibrarySelectionEntries";

export interface LibraryAddToCollectionPickerProps {
  entryIds: string[];
  className?: string;
  onClose?: () => void;
  /**
   * Entries behind `entryIds` when the caller already has them. When omitted
   * they are resolved from the library listing cache, so mixed states work
   * for ordinary selections too.
   */
  entries?: CollectionEntryListItemDto[];
  /**
   * "Select all N" mode: collection changes use the current filters instead of
   * explicit ids (orderBy/limit/offset must already be stripped).
   */
  filters?: FindCollectionEntriesDto;
  /** Selection size shown in the header when it is not `entryIds.length`. */
  totalCount?: number;
}

type CollectionMembership = "checked" | "mixed" | "unchecked";

/**
 * "Adicionar à coleção" picker (Figma "Menu · adicionar à coleção").
 *
 * Lists the owner's collections with their entry count, a search field and
 * "Nova coleção". A collection is checked when every selected entry belongs to
 * it, mixed when only part does (Figma caption), and toggling adds/removes the
 * whole selection through the atomic bulk endpoint. Creating a collection adds
 * the selection to it right away.
 *
 * Works for one entry (`entryIds: [id]`) or the current selection; in
 * "select all N" mode the caller passes `filters` instead.
 *
 * Outside a `LibraryProvider` (the Home hero) it works on the viewer's own
 * library and reads the collection counts itself.
 */
export function LibraryAddToCollectionPicker({
  entryIds,
  className,
  entries,
  filters,
  totalCount,
}: LibraryAddToCollectionPickerProps) {
  const { t } = useTranslation();
  const library = useLibraryOptional();
  const viewerId = useUserId();
  const ownerId = library?.ownerId ?? viewerId;
  const isOwner = library?.isOwner ?? viewerId != null;
  const ownSummary = useLibrarySummary({
    ownerId,
    facets: getLibrarySummaryFacets({ isOwner: true, isSignedIn: true }),
    enabled: library == null,
  }).data;
  const librarySummary = library?.librarySummary ?? ownSummary;
  const userLibraryQuery = useUserLibrary(ownerId);
  const queryClient = useQueryClient();
  const bulkAction = useLibraryBulkAction();
  const resolvedEntries = useLibrarySelectionEntries(entryIds);
  // The `entries` prop is a snapshot taken when the host opened the picker and
  // misses membership changes made after that. The listing cache is the same
  // data refetched after the write, so it wins when it has the entry. Outside
  // the library screen it is the other way around: the listing is not mounted,
  // so its cache stays stale after a write while the host's entry is live.
  const listingIsLive = library != null;
  const selectedEntries = useMemo(() => {
    const snapshot = entries ?? [];
    const byId = new Map<string, CollectionEntryListItemDto>();
    for (const entry of listingIsLive
      ? [...snapshot, ...resolvedEntries]
      : [...resolvedEntries, ...snapshot]) {
      byId.set(entry.id, entry);
    }
    return entryIds
      .map((id) => byId.get(id))
      .filter((entry): entry is CollectionEntryListItemDto => entry != null);
  }, [entryIds, entries, listingIsLive, resolvedEntries]);

  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");

  const collections = userLibraryQuery.data?.collections ?? [];
  const countsByCollectionId = useMemo(
    () =>
      new Map(
        (librarySummary?.collections ?? []).map((facet) => [
          facet.collectionId,
          facet.count,
        ]),
      ),
    [librarySummary],
  );

  const membershipComplete =
    selectedEntries.length > 0 &&
    (filters != null || selectedEntries.length === entryIds.length);

  const getMembership = (collectionId: string): CollectionMembership => {
    if (!membershipComplete) return "unchecked";
    const count = selectedEntries.filter((entry) =>
      entry.collections.some((collection) => collection.id === collectionId),
    ).length;
    if (count === 0) return "unchecked";
    return count === selectedEntries.length ? "checked" : "mixed";
  };

  const buildTarget = () => (filters != null ? { filters } : { entryIds });

  const changeMembership = (
    collectionId: string,
    membership: CollectionMembership,
  ) => {
    const action = {
      type: BulkCollectionsActionDto.type.COLLECTIONS,
      ...(membership === "checked"
        ? { removeCollectionIds: [collectionId] }
        : { addCollectionIds: [collectionId] }),
    } as BulkCollectionsActionDto;

    bulkAction.mutate(
      { ...buildTarget(), action },
      {
        onSuccess: (result) => {
          // A no-op (already in that state) follows with the checkbox
          // refreshing; "0 entries updated" only reads like a failure.
          if (result.changed > 0) {
            notifications.show({
              message: t("library.notifications.updated", {
                count: result.changed,
              }),
            });
          }
        },
      },
    );
  };

  const createMutation = useMutation({
    mutationFn: async (name: string) => {
      const previousIds = new Set(
        collections.map((collection) => collection.id),
      );
      await CollectionsService.collectionsControllerCreateV1({
        name,
        isPublic: true,
      });
      const refreshed = await userLibraryQuery.refetch();
      return refreshed.data?.collections.find(
        (collection) => !previousIds.has(collection.id),
      );
    },
    onSuccess: (created) => {
      notifications.show({
        message: t("collection.messages.createSuccess"),
      });
      setCreating(false);
      setNewCollectionName("");
      setSearch("");

      if (created == null) {
        void invalidateLibraryContentQueries(queryClient);
        return;
      }

      changeMembership(created.id, "unchecked");
    },
    onError: createErrorNotification,
  });

  if (!isOwner) return null;

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredCollections =
    normalizedSearch.length === 0
      ? collections
      : collections.filter((collection) =>
          collection.name.toLocaleLowerCase().includes(normalizedSearch),
        );

  const total = totalCount ?? entryIds.length;

  const submitNewCollection = () => {
    const name = newCollectionName.trim();
    if (name.length < 3) return;
    createMutation.mutate(name);
  };

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-1 rounded-xl border border-line-strong bg-nav-raised p-2 shadow-xl",
        className,
      )}
      data-slot="library-add-to-collection-picker"
    >
      <TextInput
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        placeholder={t("library.actions.searchOrCreateCollection")}
        leftSection={<IconSearch size={14} aria-hidden />}
        aria-label={t("library.actions.searchOrCreateCollection")}
        size="xs"
        radius="md"
        variant="default"
        classNames={{
          input:
            "h-[34px] border-nav-border bg-nav-canvas text-sm text-nav-text placeholder:text-dimmed-1",
        }}
      />

      {total > 1 ? (
        <Text
          className="px-1.5 pb-1 pt-2 text-[10px] font-semibold uppercase text-dimmed-1"
          data-slot="library-add-to-collection-count"
        >
          {t("library.actions.selectedCount", { count: total })}
        </Text>
      ) : null}

      <div
        className="flex max-h-72 flex-col gap-0.5 overflow-y-auto"
        role="group"
        aria-label={t("library.actions.addToCollection")}
      >
        {filteredCollections.map((collection) => {
          const membership = getMembership(collection.id);
          const count = countsByCollectionId.get(collection.id) ?? 0;

          return (
            <label
              key={collection.id}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-[7px] transition-colors hover:bg-nav-surface"
              data-slot="library-add-to-collection-option"
              data-state={membership}
            >
              <LibraryCheckbox
                checked={membership === "checked"}
                indeterminate={membership === "mixed"}
                onChange={() => changeMembership(collection.id, membership)}
                label={
                  membership === "mixed"
                    ? `${collection.name} (${t("library.actions.mixed")})`
                    : collection.name
                }
              />
              <IconFolder
                size={14}
                aria-hidden
                className="shrink-0 text-nav-muted"
              />
              <span className="min-w-0 flex-1 truncate text-sm text-nav-text">
                {collection.name}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-dimmed-1">
                {count}
              </span>
            </label>
          );
        })}

        {collections.length === 0 && !creating ? (
          <Text size="sm" className="px-1.5 py-2 text-dimmed-1">
            {t("library.actions.noCollections")}
          </Text>
        ) : null}
      </div>

      <div className="my-1 h-px w-full bg-nav-border" aria-hidden />

      {creating ? (
        <Stack gap="xs" className="px-1">
          <TextInput
            autoFocus
            value={newCollectionName}
            onChange={(event) =>
              setNewCollectionName(event.currentTarget.value)
            }
            placeholder={t("library.actions.createCollection")}
            aria-label={t("library.actions.createCollection")}
            size="xs"
            radius="md"
            classNames={{
              input:
                "h-[34px] border-nav-border bg-nav-canvas text-sm text-nav-text placeholder:text-dimmed-1",
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                submitNewCollection();
              }
            }}
          />
          <Group justify="flex-end" gap="xs">
            <Button
              variant="subtle"
              size="compact-xs"
              onClick={() => setCreating(false)}
            >
              {t("library.actions.cancel")}
            </Button>
            <Button
              size="compact-xs"
              color="brand"
              loading={createMutation.isPending}
              disabled={newCollectionName.trim().length < 3}
              onClick={submitNewCollection}
            >
              {t("actions.create")}
            </Button>
          </Group>
        </Stack>
      ) : (
        <UnstyledButton
          type="button"
          onClick={() => {
            setCreating(true);
            setNewCollectionName(search.trim());
          }}
          className="flex w-full items-center gap-2 rounded-lg px-1.5 py-2 text-left text-sm font-medium text-brand hover:bg-nav-surface"
          data-slot="library-add-to-collection-create"
        >
          <IconPlus size={14} aria-hidden />
          <span className="min-w-0 flex-1 truncate">
            {t("library.actions.createCollection")}
          </span>
        </UnstyledButton>
      )}
    </div>
  );
}
