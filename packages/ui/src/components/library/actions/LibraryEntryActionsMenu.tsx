import { useState, type ReactNode } from "react";
import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconDots } from "@tabler/icons-react";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { LibraryEntryActionDialogs } from "./LibraryEntryActionDialogs";
import { LibraryEntryMenuItems } from "./LibraryEntryMenuItems";
import { LibraryEntryShortcutHost } from "./LibraryEntryShortcutHost";
import { useLibraryEntryActions } from "./useLibraryEntryActions";
import { useLibraryEntryMenuShortcuts } from "./useLibraryEntryMenuShortcuts";

export interface LibraryEntryActionsMenuProps {
  entry: CollectionEntryListItemDto;
  /** Menu target (the card, the ⋯ button or the table row). */
  children?: ReactNode;
  /** Controlled open state; when omitted the menu owns it. */
  opened?: boolean;
  onOpenChange?: (opened: boolean) => void;
}

/**
 * "Menu da capa" (Figma "Menu · contexto"): opens from the ⋯ button, a right
 * click on a cover or the ⋯ of a table row. The menu owns the entry actions
 * and their dialogs (edit, cover, remove, add to collection), so callers only
 * provide the trigger. Visitors get the trigger without the owner menu.
 *
 * Mantine's menu gives arrow-key navigation, Enter to apply and Esc to close.
 */
export function LibraryEntryActionsMenu({
  entry,
  children,
  opened,
  onOpenChange,
}: LibraryEntryActionsMenuProps) {
  const { t } = useTranslation();
  const actions = useLibraryEntryActions(entry);
  const [internalOpened, setInternalOpened] = useState(false);
  const isControlled = opened !== undefined;
  const menuOpened = isControlled ? opened : internalOpened;

  const setMenuOpened = (nextOpened: boolean) => {
    if (!isControlled) setInternalOpened(nextOpened);
    onOpenChange?.(nextOpened);
  };

  // The portaled dropdown keeps focus, so the focused cover/row never sees
  // the `C`/`F`/`E`/`1`–`5` keys the menu prints.
  useLibraryEntryMenuShortcuts({
    actions,
    enabled: menuOpened && actions.isOwner,
    closeMenu: () => setMenuOpened(false),
  });

  if (!actions.isOwner) {
    return <>{children}</>;
  }

  const target = children ?? (
    <button
      type="button"
      aria-label={t("library.cover.more")}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-nav-canvas text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      data-slot="library-cover-more"
    >
      <IconDots size={14} aria-hidden />
    </button>
  );

  return (
    <>
      <Menu
        opened={menuOpened}
        onChange={setMenuOpened}
        position="bottom-end"
        width={260}
        radius="lg"
        shadow="lg"
        withinPortal
        classNames={{
          dropdown: "border border-line-strong bg-nav-raised p-1.5",
          item: "rounded-lg",
          divider: "border-nav-border",
        }}
      >
        <Menu.Target>{target}</Menu.Target>
        <Menu.Dropdown data-slot="library-entry-actions-menu">
          <LibraryEntryMenuItems entry={entry} actions={actions} />
        </Menu.Dropdown>
      </Menu>

      <LibraryEntryActionDialogs entry={entry} actions={actions} />
      <LibraryEntryShortcutHost />
    </>
  );
}
