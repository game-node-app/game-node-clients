import { useTranslation } from "@repo/locales";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { CollectionEntryEditModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryEditModal";
import { useGame } from "#@/components/game/hooks/useGame";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { GameCoverPickerModal } from "#@/components/game/info/GameCoverPickerModal";
import { Modal } from "#@/util";
import { LibraryAddToCollectionPicker } from "./LibraryAddToCollectionPicker";
import { LibraryRemoveEntriesModal } from "./LibraryRemoveEntriesModal";
import type { LibraryEntryActions } from "./useLibraryEntryActions";

export interface LibraryEntryActionDialogsProps {
  entry: CollectionEntryListItemDto;
  actions: LibraryEntryActions;
  /**
   * Called after a successful removal, so a host (the mobile sheet, for
   * example) can close itself once the entry is gone.
   */
  onRemoved?: (changed: number) => void;
}

/**
 * Dialogs opened by the entry actions: edit entry, change cover, remove with
 * confirmation and the add-to-collection picker. The component that calls
 * `useLibraryEntryActions` renders this once; visibility comes from the hook
 * so the same dialogs work from the cover menu, quick actions and shortcuts.
 */
export function LibraryEntryActionDialogs({
  entry,
  actions,
  onRemoved,
}: LibraryEntryActionDialogsProps) {
  const { t } = useTranslation();

  return (
    <>
      {actions.editOpened ? (
        <CollectionEntryEditModal
          opened
          onClose={actions.closeEdit}
          gameId={entry.gameId}
        />
      ) : null}

      {actions.coverOpened ? (
        <LibraryEntryCoverDialog
          gameId={entry.gameId}
          onClose={actions.closeChangeCover}
        />
      ) : null}

      <LibraryRemoveEntriesModal
        entryIds={[entry.id]}
        opened={actions.removeOpened}
        onClose={actions.closeRemove}
        onRemoved={onRemoved}
      />

      <Modal
        opened={actions.collectionPickerOpened}
        onClose={actions.closeCollectionPicker}
        title={t("library.actions.addToCollection")}
        centered
        size="sm"
      >
        <LibraryAddToCollectionPicker
          entryIds={[entry.id]}
          entries={[entry]}
          onClose={actions.closeCollectionPicker}
          className="border-0 bg-transparent p-0 shadow-none"
        />
      </Modal>
    </>
  );
}

interface LibraryEntryCoverDialogProps {
  gameId: number;
  onClose: () => void;
}

/**
 * Game read and cover picker are only mounted while the dialog is open: the
 * read personalizes covers with the viewer session, which is needless work for
 * every closed card menu.
 */
function LibraryEntryCoverDialog({
  gameId,
  onClose,
}: LibraryEntryCoverDialogProps) {
  const gameQuery = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO);

  if (!gameQuery.data) return null;

  return (
    <GameCoverPickerModal opened onClose={onClose} game={gameQuery.data} />
  );
}
