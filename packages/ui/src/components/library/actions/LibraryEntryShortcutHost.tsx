import { useEffect, useState } from "react";
import type { LibraryItem } from "#@/components/library/hooks/useLibraryItems";
import { LibraryEntryActionDialogs } from "./LibraryEntryActionDialogs";
import { useLibraryEntryActions } from "./useLibraryEntryActions";

/** Window event emitted by `useLibraryEntryShortcuts` for actions that open UI. */
export const LIBRARY_ENTRY_SHORTCUT_EVENT = "gn-library:entry-shortcut";

export type LibraryEntryShortcutAction = "collection" | "edit";

export interface LibraryEntryShortcutDetail {
  item: LibraryItem;
  action: LibraryEntryShortcutAction;
}

/**
 * Broadcasts a shortcut that needs a dialog. Any mounted
 * `LibraryEntryShortcutHost` may handle it; the first one marks the event as
 * handled so exactly one dialog opens even when several covers are mounted.
 */
export function dispatchLibraryEntryShortcut(
  detail: LibraryEntryShortcutDetail,
) {
  window.dispatchEvent(
    new CustomEvent<LibraryEntryShortcutDetail>(LIBRARY_ENTRY_SHORTCUT_EVENT, {
      detail,
      cancelable: true,
    }),
  );
}

interface ShortcutRequest extends LibraryEntryShortcutDetail {
  nonce: number;
}

/**
 * Opens the dialog of a keyboard shortcut (`C` collection, `E` edit) for the
 * focused cover. Mounted once per cover menu and once per context menu; only
 * the first handler of a given event acts on it.
 */
export function LibraryEntryShortcutHost() {
  const [request, setRequest] = useState<ShortcutRequest | null>(null);

  useEffect(() => {
    const listener = (event: Event) => {
      if (event.defaultPrevented) return;
      const detail = (event as CustomEvent<LibraryEntryShortcutDetail>).detail;
      if (detail?.item?.entry == null) return;

      event.preventDefault();
      setRequest((previous) => ({
        ...detail,
        nonce: (previous?.nonce ?? 0) + 1,
      }));
    };

    window.addEventListener(LIBRARY_ENTRY_SHORTCUT_EVENT, listener);
    return () =>
      window.removeEventListener(LIBRARY_ENTRY_SHORTCUT_EVENT, listener);
  }, []);

  if (request == null) return null;

  return (
    <LibraryEntryShortcutDispatcher
      key={request.nonce}
      item={request.item}
      action={request.action}
    />
  );
}

function LibraryEntryShortcutDispatcher({
  item,
  action,
}: LibraryEntryShortcutDetail) {
  const actions = useLibraryEntryActions(item.entry, {
    initialDialog: action,
  });

  return <LibraryEntryActionDialogs entry={item.entry} actions={actions} />;
}
