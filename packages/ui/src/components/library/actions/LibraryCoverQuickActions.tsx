import { useState, type MouseEvent } from "react";
import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconBookmarkPlus,
  IconChevronDown,
  IconPlus,
} from "@tabler/icons-react";
import type { LibraryItem } from "#@/components/library/hooks/useLibraryItems";
import { getLibraryStatusLabelKey } from "#@/components/library/primitives/types";
import type { LibraryEntryStatus } from "#@/components/library/state";
import { cn } from "#@/util";
import { LibraryEntryActionsMenu } from "./LibraryEntryActionsMenu";
import { dispatchLibraryEntryShortcut } from "./LibraryEntryShortcutHost";
import { LibraryStatusMenuItems } from "./LibraryStatusMenuItems";
import { useLibraryEntryActions } from "./useLibraryEntryActions";
import { useLibraryEntryMenuShortcuts } from "./useLibraryEntryMenuShortcuts";

export interface LibraryCoverQuickActionsProps {
  item: LibraryItem;
}

const iconButtonClassName =
  "inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-nav-canvas text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

/** The status dropdown only prints the `1`–`5` hints. */
const STATUS_SHORTCUTS = ["status"] as const;

/**
 * Hover quick actions shown inside `LibraryCoverCard`'s `quickActions` slot
 * (Figma "Capa · hover"): the current status as a dropdown, add to collection
 * and the ⋯ cover menu. Owner only; the grid renders it when display prefs
 * enable quick actions.
 */
export function LibraryCoverQuickActions({
  item,
}: LibraryCoverQuickActionsProps) {
  const { t } = useTranslation();
  const actions = useLibraryEntryActions(item.entry);
  const [statusMenuOpened, setStatusMenuOpened] = useState(false);

  // The status dropdown only prints the `1`–`5` hints; its dialogs live on
  // the ⋯ menu, so the other shortcuts are left to `LibraryEntryActionsMenu`.
  useLibraryEntryMenuShortcuts({
    actions,
    enabled: statusMenuOpened && actions.isOwner,
    closeMenu: () => setStatusMenuOpened(false),
    shortcuts: STATUS_SHORTCUTS,
  });

  if (!actions.isOwner) return null;

  const stop = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
  };

  return (
    <div
      className="flex w-full min-w-0 items-center gap-1"
      onClick={stop}
      data-slot="library-cover-quick-actions-content"
    >
      <Menu
        opened={statusMenuOpened}
        onChange={setStatusMenuOpened}
        position="top-start"
        width={210}
        radius="lg"
        withinPortal
        classNames={{
          dropdown: "border border-line-strong bg-nav-raised p-1.5",
          item: "rounded-lg",
        }}
      >
        <Menu.Target>
          <button
            type="button"
            aria-label={t("library.cover.statusMenu", {
              title: item.game?.name ?? item.entry.game.name,
            })}
            className="inline-flex h-7 min-w-0 flex-1 items-center gap-1 rounded-md bg-nav-canvas px-2 text-xs font-semibold text-nav-text"
            data-slot="library-cover-status-button"
          >
            <span className="min-w-0 truncate">
              {t(`library.status.${item.entry.status}`)}
            </span>
            <span className="flex-1" />
            <IconChevronDown
              size={12}
              aria-hidden
              className="shrink-0 text-nav-muted"
            />
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <LibraryStatusMenuItems
            value={item.entry.status}
            onSelect={actions.setStatus}
          />
        </Menu.Dropdown>
      </Menu>

      <button
        type="button"
        aria-label={t("library.cover.addToCollection")}
        onClick={() =>
          dispatchLibraryEntryShortcut({ item, action: "collection" })
        }
        className={iconButtonClassName}
        data-slot="library-cover-quick-collection"
      >
        <IconBookmarkPlus size={14} aria-hidden />
      </button>

      <LibraryEntryActionsMenu entry={item.entry} />
    </div>
  );
}

export interface LibraryVisitorCoverActionsProps {
  /** Viewer's own status; `null` when the game is not in their library. */
  status: LibraryEntryStatus | null;
  /** Changes the viewer's own entry status (Figma "Na sua: …"). */
  onStatusChange?: (status: LibraryEntryStatus) => void;
  /** Opens the add flow when the viewer does not own the game yet. */
  onAddToLibrary?: () => void;
}

const visitorButtonClassName =
  "inline-flex h-7 w-full min-w-0 items-center gap-1 rounded-md bg-media-scrim/80 px-2 text-xs font-medium text-media-text transition-colors hover:bg-media-scrim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

const visitorMenuClassNames = {
  dropdown: "border border-line-strong bg-nav-raised p-1.5",
  item: "rounded-lg",
} as const;

/**
 * Visitor overlay of a cover (Figma W5): the viewer's own status as a dropdown
 * ("Na sua: Concluído") or, when the game is not in the viewer's library, the
 * "+ Adicionar" affordance. The card decides when the overlay is visible
 * (hover, keyboard focus or a touch device).
 */
export function LibraryVisitorCoverActions({
  status,
  onStatusChange,
  onAddToLibrary,
}: LibraryVisitorCoverActionsProps) {
  const { t } = useTranslation();

  if (status != null && onStatusChange) {
    return (
      <Menu
        position="top-start"
        width={210}
        radius="lg"
        withinPortal
        classNames={visitorMenuClassNames}
      >
        <Menu.Target>
          <button
            type="button"
            className={visitorButtonClassName}
            data-slot="library-cover-visitor-status"
          >
            <span className="min-w-0 truncate">
              {t("library.cover.yourStatus", {
                status: t(getLibraryStatusLabelKey(status)),
              })}
            </span>
            <span className="flex-1" />
            <IconChevronDown
              size={12}
              aria-hidden
              className="shrink-0 text-media-text"
            />
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <LibraryStatusMenuItems
            value={status}
            onSelect={onStatusChange}
            showShortcuts={false}
          />
        </Menu.Dropdown>
      </Menu>
    );
  }

  if (status == null && onAddToLibrary) {
    return (
      <button
        type="button"
        onClick={onAddToLibrary}
        className={cn(visitorButtonClassName, "font-semibold")}
        data-slot="library-cover-visitor-add"
      >
        <IconPlus size={14} aria-hidden />
        {t("library.cover.addToLibrary")}
      </button>
    );
  }

  return null;
}
