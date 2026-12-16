import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconBookmarkPlus,
  IconCopy,
  IconExternalLink,
  IconPencil,
  IconPhoto,
  IconStar,
  IconStarFilled,
  IconTrash,
} from "@tabler/icons-react";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { useLibraryOptional } from "#@/components/library/context/LibraryContext";
import { HOTKEYS } from "#@/util/hotkeys";
import { LibraryShortcutHint } from "./LibraryStatusMenuItems";
import { LibraryStatusSubmenu } from "./LibraryStatusSubmenu";
import { LibraryVisibilitySubmenu } from "./LibraryVisibilitySubmenu";
import type { LibraryEntryActions } from "./useLibraryEntryActions";

export interface LibraryEntryMenuItemsProps {
  entry: CollectionEntryListItemDto;
  actions: LibraryEntryActions;
}

/**
 * Items of the cover/context menu (Figma "Menu da capa"), shared by the ⋯
 * button, the right-click menu and the table row menu:
 * status and visibility submenus, add to collection (`C`), favorite (`F`),
 * quick edit (`E`), change cover, open game page, copy link and remove.
 */
export function LibraryEntryMenuItems({
  entry,
  actions,
}: LibraryEntryMenuItemsProps) {
  const { t } = useTranslation();
  const library = useLibraryOptional();
  const isFavorite = entry.isFavorite;

  // Inside the library the explicit "Quick edit" opens the game panel; other
  // surfaces (profile lists, game page) keep the standalone edit dialog.
  const openQuickEdit = () => {
    if (library != null) {
      library.openPanel(entry);
      return;
    }
    actions.openEdit();
  };

  return (
    <>
      <LibraryStatusSubmenu
        value={entry.status}
        onSelect={actions.setStatus}
        disabled={actions.isPending}
      />

      <Menu.Item
        leftSection={<IconBookmarkPlus size={16} />}
        rightSection={
          <LibraryShortcutHint>
            {HOTKEYS.library.addToCollection}
          </LibraryShortcutHint>
        }
        onClick={actions.openCollectionPicker}
        data-slot="library-entry-menu-collection"
      >
        {t("library.actions.addToCollection")}
      </Menu.Item>

      <Menu.Item
        leftSection={
          isFavorite ? <IconStarFilled size={16} /> : <IconStar size={16} />
        }
        rightSection={
          <LibraryShortcutHint>
            {HOTKEYS.library.toggleFavorite}
          </LibraryShortcutHint>
        }
        onClick={actions.toggleFavorite}
        disabled={actions.isPending}
        data-slot="library-entry-menu-favorite"
      >
        {isFavorite
          ? t("library.actions.removeFromFavorites")
          : t("library.actions.addToFavorites")}
      </Menu.Item>

      <Menu.Divider />

      <Menu.Item
        leftSection={<IconPencil size={16} />}
        rightSection={
          <LibraryShortcutHint>{HOTKEYS.library.quickEdit}</LibraryShortcutHint>
        }
        onClick={openQuickEdit}
        data-slot="library-entry-menu-edit"
      >
        {t("library.actions.quickEdit")}
      </Menu.Item>

      <Menu.Item
        leftSection={<IconPhoto size={16} />}
        onClick={actions.openChangeCover}
        data-slot="library-entry-menu-cover"
      >
        {t("library.actions.changeCover")}
      </Menu.Item>

      <LibraryVisibilitySubmenu
        value={entry.visibility}
        onSelect={actions.setVisibility}
        disabled={actions.isPending}
      />

      <Menu.Divider />

      <Menu.Item
        leftSection={<IconExternalLink size={16} />}
        onClick={actions.openGamePage}
        data-slot="library-entry-menu-open"
      >
        {t("library.actions.openGamePage")}
      </Menu.Item>

      <Menu.Item
        leftSection={<IconCopy size={16} />}
        onClick={() => {
          void actions.copyLink();
        }}
        data-slot="library-entry-menu-copy"
      >
        {t("library.actions.copyLink")}
      </Menu.Item>

      <Menu.Divider />

      <Menu.Item
        leftSection={<IconTrash size={16} />}
        onClick={actions.requestRemove}
        className="text-status-danger-text hover:bg-status-danger-text/10"
        data-slot="library-entry-menu-remove"
      >
        {t("library.actions.remove")}
      </Menu.Item>
    </>
  );
}
