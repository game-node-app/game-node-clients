import { useCallback, useState } from "react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import {
  BulkFavoriteActionDto,
  BulkStatusActionDto,
  BulkVisibilityActionDto,
  CollectionEntryListItemDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { useLibraryBulkAction } from "#@/components/library/hooks/useLibraryBulkAction";
import type { LibraryEntryStatus } from "#@/components/library/state";
import { createErrorNotification, useRouter } from "#@/util";

/** Canonical public URL of a game page, used by "Copy link". */
export function getLibraryGameLink(gameId: number): string {
  return `https://gamenode.app/game/${gameId}`;
}

export interface LibraryEntryActions {
  entry: CollectionEntryListItemDto;
  /** The viewed entry belongs to the signed-in user. */
  isOwner: boolean;
  isPending: boolean;

  setStatus: (status: LibraryEntryStatus) => void;
  toggleFavorite: () => void;
  setVisibility: (visibility: LibraryVisibilityLevel) => void;

  editOpened: boolean;
  openEdit: () => void;
  closeEdit: () => void;

  coverOpened: boolean;
  openChangeCover: () => void;
  closeChangeCover: () => void;

  collectionPickerOpened: boolean;
  openCollectionPicker: () => void;
  closeCollectionPicker: () => void;
  /** Alias of `openCollectionPicker`, matching the action name in the brief. */
  addToCollections: () => void;

  removeOpened: boolean;
  requestRemove: () => void;
  closeRemove: () => void;
  /** Alias of `requestRemove` (opens the confirmation dialog). */
  remove: () => void;

  openGamePage: () => void;
  copyLink: () => Promise<void>;
}

export interface UseLibraryEntryActionsOptions {
  /** Dialog opened on the first render (keyboard shortcuts mount a dispatcher). */
  initialDialog?: "edit" | "collection";
}

/**
 * Owner actions of one library entry, shared by the cover menu, the context
 * menu, the hover quick actions and the keyboard shortcuts.
 *
 * Every write goes through the atomic bulk endpoint with a single entry id, so
 * status dates, reviews, statistics and feed cleanup are applied by the server
 * exactly as in a multi-selection. `useLibraryBulkAction` invalidates the whole
 * `["library"]` root, keeping the lists, counts and sidebar in sync.
 *
 * Dialog visibility lives here too; the component that calls the hook renders
 * `LibraryEntryActionDialogs`.
 */
export function useLibraryEntryActions(
  entry: CollectionEntryListItemDto,
  options: UseLibraryEntryActionsOptions = {},
): LibraryEntryActions {
  const { t } = useTranslation();
  const router = useRouter();
  const viewerId = useUserId();
  const isOwner = viewerId != null && viewerId === entry.libraryUserId;
  const bulkAction = useLibraryBulkAction();

  const [editOpened, setEditOpened] = useState(
    options.initialDialog === "edit",
  );
  const [coverOpened, setCoverOpened] = useState(false);
  const [collectionPickerOpened, setCollectionPickerOpened] = useState(
    options.initialDialog === "collection",
  );
  const [removeOpened, setRemoveOpened] = useState(false);

  const setStatus = useCallback(
    (status: LibraryEntryStatus) => {
      if (!isOwner || status === entry.status) return;

      bulkAction.mutate(
        {
          entryIds: [entry.id],
          action: {
            type: BulkStatusActionDto.type.STATUS,
            status: status as BulkStatusActionDto.status,
          },
        },
        {
          onSuccess: () => {
            notifications.show({
              message: t("library.notifications.statusUpdated"),
            });
          },
        },
      );
    },
    [bulkAction, entry.id, entry.status, isOwner, t],
  );

  const toggleFavorite = useCallback(() => {
    if (!isOwner) return;
    const nextFavorite = !entry.isFavorite;

    bulkAction.mutate(
      {
        entryIds: [entry.id],
        action: {
          type: BulkFavoriteActionDto.type.FAVORITE,
          isFavorite: nextFavorite,
        },
      },
      {
        onSuccess: () => {
          notifications.show({
            message: nextFavorite
              ? t("library.notifications.favoriteAdded")
              : t("library.notifications.favoriteRemoved"),
          });
        },
      },
    );
  }, [bulkAction, entry.id, entry.isFavorite, isOwner, t]);

  const setVisibility = useCallback(
    (visibility: LibraryVisibilityLevel) => {
      if (!isOwner || visibility === entry.visibility) return;

      bulkAction.mutate(
        {
          entryIds: [entry.id],
          action: {
            type: BulkVisibilityActionDto.type.VISIBILITY,
            visibility: visibility as BulkVisibilityActionDto.visibility,
          },
        },
        {
          onSuccess: () => {
            notifications.show({
              message: t("library.notifications.visibilityUpdated"),
            });
          },
        },
      );
    },
    [bulkAction, entry.id, entry.visibility, isOwner, t],
  );

  const openEdit = useCallback(() => setEditOpened(true), []);
  const closeEdit = useCallback(() => setEditOpened(false), []);
  const openChangeCover = useCallback(() => setCoverOpened(true), []);
  const closeChangeCover = useCallback(() => setCoverOpened(false), []);
  const openCollectionPicker = useCallback(
    () => setCollectionPickerOpened(true),
    [],
  );
  const closeCollectionPicker = useCallback(
    () => setCollectionPickerOpened(false),
    [],
  );
  const requestRemove = useCallback(() => setRemoveOpened(true), []);
  const closeRemove = useCallback(() => setRemoveOpened(false), []);

  const openGamePage = useCallback(() => {
    void router.push(`/game/${entry.gameId}`);
  }, [entry.gameId, router]);

  const copyLink = useCallback(async () => {
    const link = getLibraryGameLink(entry.gameId);

    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard is not available");
      }
      await navigator.clipboard.writeText(link);
      notifications.show({ message: t("library.notifications.linkCopied") });
    } catch (error) {
      createErrorNotification(error as Error);
    }
  }, [entry.gameId, t]);

  return {
    entry,
    isOwner,
    isPending: bulkAction.isPending,
    setStatus,
    toggleFavorite,
    setVisibility,
    editOpened,
    openEdit,
    closeEdit,
    coverOpened,
    openChangeCover,
    closeChangeCover,
    collectionPickerOpened,
    openCollectionPicker,
    closeCollectionPicker,
    addToCollections: openCollectionPicker,
    removeOpened,
    requestRemove,
    closeRemove,
    remove: requestRemove,
    openGamePage,
    copyLink,
  };
}
