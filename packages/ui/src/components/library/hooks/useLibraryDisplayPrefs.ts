import { useCallback, useEffect, useState } from "react";
import {
  LIBRARY_DISPLAY_PREFS_STORAGE_KEYS,
  LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS,
  LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS,
  sanitizeLibraryGridDisplayPrefs,
  sanitizeLibraryTableDisplayPrefs,
  type LibraryCoverDisplayPrefs,
  type LibraryGridDisplayPrefs,
  type LibraryTableDisplayPrefs,
} from "#@/components/library/state/displayPrefs";
import type { LibraryLayout } from "#@/components/library/state/presets";

export type LibraryGridDisplayPatch = Partial<
  Omit<LibraryGridDisplayPrefs, "cover">
> & {
  cover?: Partial<LibraryCoverDisplayPrefs>;
};

export type LibraryTableDisplayPatch = Partial<LibraryTableDisplayPrefs>;

export interface UseLibraryDisplayPrefsResult {
  grid: LibraryGridDisplayPrefs;
  table: LibraryTableDisplayPrefs;
  setGridPrefs: (prefs: LibraryGridDisplayPrefs) => void;
  patchGridPrefs: (patch: LibraryGridDisplayPatch) => void;
  setTablePrefs: (prefs: LibraryTableDisplayPrefs) => void;
  patchTablePrefs: (patch: LibraryTableDisplayPatch) => void;
  /** Restores the defaults of one layout, or of both when omitted. */
  reset: (layout?: LibraryLayout) => void;
}

function readStoredPrefs<T>(
  key: string,
  sanitize: (value: unknown) => T,
  fallback: T,
): T {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return sanitize(JSON.parse(raw));
  } catch {
    // Private mode, disabled storage, malformed JSON: keep the defaults.
    return fallback;
  }
}

function writeStoredPrefs(key: string, value: unknown): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Preferences are an enhancement; failing to persist must never break the screen.
  }
}

function removeStoredPrefs(key: string): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(key);
  } catch {
    // Same as above.
  }
}

/**
 * Display preferences of the library screen: kept on the device, one entry per
 * layout (grid and table), and restorable to the defaults. Reads on the client
 * after mount so SSR renders the defaults and hydration stays stable.
 */
export function useLibraryDisplayPrefs(): UseLibraryDisplayPrefsResult {
  const [grid, setGridState] = useState<LibraryGridDisplayPrefs>(
    LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS,
  );
  const [table, setTableState] = useState<LibraryTableDisplayPrefs>(
    LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS,
  );

  useEffect(() => {
    // Storage is an external store: reading it after mount keeps SSR on the defaults.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate device preferences after mount
    setGridState(
      readStoredPrefs(
        LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid,
        sanitizeLibraryGridDisplayPrefs,
        LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS,
      ),
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate device preferences after mount
    setTableState(
      readStoredPrefs(
        LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.table,
        sanitizeLibraryTableDisplayPrefs,
        LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS,
      ),
    );
  }, []);

  const setGridPrefs = useCallback((prefs: LibraryGridDisplayPrefs) => {
    setGridState(prefs);
    writeStoredPrefs(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid, prefs);
  }, []);

  const patchGridPrefs = useCallback(
    (patch: LibraryGridDisplayPatch) => {
      const next: LibraryGridDisplayPrefs = {
        ...grid,
        ...patch,
        cover: patch.cover ? { ...grid.cover, ...patch.cover } : grid.cover,
      };
      setGridState(next);
      writeStoredPrefs(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid, next);
    },
    [grid],
  );

  const setTablePrefs = useCallback((prefs: LibraryTableDisplayPrefs) => {
    setTableState(prefs);
    writeStoredPrefs(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.table, prefs);
  }, []);

  const patchTablePrefs = useCallback(
    (patch: LibraryTableDisplayPatch) => {
      const next: LibraryTableDisplayPrefs = { ...table, ...patch };
      setTableState(next);
      writeStoredPrefs(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.table, next);
    },
    [table],
  );

  const reset = useCallback((layout?: LibraryLayout) => {
    if (layout == null || layout === "grid") {
      setGridState(LIBRARY_GRID_DISPLAY_PREFS_DEFAULTS);
      removeStoredPrefs(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.grid);
    }
    if (layout == null || layout === "table") {
      setTableState(LIBRARY_TABLE_DISPLAY_PREFS_DEFAULTS);
      removeStoredPrefs(LIBRARY_DISPLAY_PREFS_STORAGE_KEYS.table);
    }
  }, []);

  return {
    grid,
    table,
    setGridPrefs,
    patchGridPrefs,
    setTablePrefs,
    patchTablePrefs,
    reset,
  };
}
