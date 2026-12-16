import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import {
  CollectionEntryListItemDto,
  LibrarySummaryResponseDto,
  LibraryView,
} from "@repo/wrapper/server";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useRouter } from "#@/util";
import { HOTKEYS } from "#@/util/hotkeys";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import {
  COLLECTION_LIBRARY_QUERY_DEFAULTS,
  DEFAULT_LIBRARY_QUERY_DEFAULTS,
  getLibraryScope,
  getLibrarySummaryFacets,
  parseLibraryQuery,
  type LibraryQuery,
} from "#@/components/library/state/libraryQuery";
import type { LibraryLayout } from "#@/components/library/state/presets";
import {
  useLibraryBreakpoint,
  type LibraryBreakpoint,
} from "#@/components/library/hooks/useLibraryBreakpoint";
import { useLibraryDisplayPrefs } from "#@/components/library/hooks/useLibraryDisplayPrefs";
import type { UseLibraryDisplayPrefsResult } from "#@/components/library/hooks/useLibraryDisplayPrefs";
import { useLibraryQueryState } from "#@/components/library/hooks/useLibraryQueryState";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { useLibraryViews } from "#@/components/library/hooks/useLibraryViews";
import type { LibraryScope } from "#@/components/library/api/types";

export interface LibrarySelection {
  /** Explicitly selected entry ids. Empty while `allMatching` is used. */
  entryIds: string[];
  /** Every entry matching the current filters is selected (bulk by filters). */
  allMatching: boolean;
}

export const EMPTY_LIBRARY_SELECTION: LibrarySelection = {
  entryIds: [],
  allMatching: false,
};

export interface LibraryContextValue {
  ownerId: string;
  collectionId: string | undefined;
  scope: LibraryScope;
  isOwner: boolean;
  viewerId: string | undefined;

  /** URL-backed navigation state. */
  query: LibraryQuery;
  setQuery: (query: LibraryQuery) => void;
  patchQuery: (patch: Partial<LibraryQuery>) => void;
  resetFilters: () => void;
  /** Applies a saved view's sanitized query and marks it active. */
  applyView: (view: LibraryView) => void;

  /** Library-wide summary without the current filters (sidebar and header). */
  librarySummary: LibrarySummaryResponseDto | undefined;

  /** Multi-selection of entries and its mode. */
  selection: LibrarySelection;
  setSelection: (selection: LibrarySelection) => void;
  selectionMode: boolean;
  setSelectionMode: (enabled: boolean) => void;
  selectedCount: number;
  isEntrySelected: (entryId: string) => boolean;
  toggleSelectedEntry: (entryId: string) => void;
  selectAllMatching: () => void;
  clearSelection: () => void;

  /** Entry shown by the game panel, or null when the panel is closed. */
  panelEntry: CollectionEntryListItemDto | null;
  openPanel: (entry: CollectionEntryListItemDto) => void;
  closePanel: () => void;

  /** Collection reorder mode (only meaningful inside a collection page). */
  reorderMode: boolean;
  setReorderMode: (enabled: boolean) => void;

  displayPrefs: UseLibraryDisplayPrefsResult;
  breakpoint: LibraryBreakpoint;

  /**
   * Leaves the current route instead of patching its query. The entry page
   * reuses the library rail but its URL is not a library listing, so every
   * navigation there must push a real `/library/:userId` href.
   */
  onNavigate?: (href: string) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export interface LibraryProviderProps {
  ownerId: string;
  /** When set, the screen reads that collection instead of the whole library. */
  collectionId?: string;
  /** Starts a collection page in reorder mode (mobile reorder route). */
  initialReorderMode?: boolean;
  /**
   * Navigation override for surfaces that render the library rail outside the
   * listing (the entry page). Receives the full href to navigate to.
   */
  onNavigate?: (href: string) => void;
  /**
   * The saved-view URL defaults only make sense on the library route. Entry
   * pages pass `false` so their own URL is never rewritten.
   */
  applyDefaultView?: boolean;
}

/**
 * Owns the state shared by every part of the library screen: URL query,
 * selection, panel, reorder mode, display preferences, breakpoint and the
 * unfiltered summary used for counts.
 */
export function LibraryProvider({
  ownerId,
  collectionId,
  initialReorderMode = false,
  onNavigate,
  applyDefaultView = true,
  children,
}: PropsWithChildren<LibraryProviderProps>) {
  const router = useRouter();
  const viewerId = useUserId();
  const isOwner = viewerId != null && viewerId === ownerId;

  const defaults = collectionId
    ? COLLECTION_LIBRARY_QUERY_DEFAULTS
    : DEFAULT_LIBRARY_QUERY_DEFAULTS;
  const { query, setQuery, patchQuery, resetFilters, commitQuery } =
    useLibraryQueryState({
      defaultSort: defaults.sort,
      defaultDir: defaults.dir,
    });
  const scope = getLibraryScope(query, collectionId);
  const breakpoint = useLibraryBreakpoint();
  const displayPrefs = useLibraryDisplayPrefs();

  const summaryFacets = useMemo(
    () => getLibrarySummaryFacets({ isOwner, isSignedIn: !!viewerId }),
    [isOwner, viewerId],
  );
  // only the data goes into the context: the query result is a new object every render
  const librarySummary = useLibrarySummary({
    ownerId,
    facets: summaryFacets,
  }).data;
  const viewsQuery = useLibraryViews();

  const applyView = useCallback(
    (view: LibraryView) => {
      const parsed = parseLibraryQuery(new URLSearchParams(view.query));
      commitQuery({ ...parsed, view: view.id });
    },
    [commitQuery],
  );

  // Opening the own library without parameters applies the default view once.
  // The ref snapshots the initial URL so later "All games" navigations do not
  // re-apply it.
  const initialQueryString = useRef(router.query.toString());
  const defaultViewApplied = useRef(false);
  const onlyViewApplied = useRef<string | null>(null);
  const queryString = router.query.toString();
  const views = viewsQuery.data;

  useEffect(() => {
    if (!applyDefaultView || !isOwner || collectionId) return;

    if (initialQueryString.current.length === 0) {
      if (defaultViewApplied.current) return;
      const defaultView = views?.find((view) => view.isDefault);
      if (!defaultView) return;
      defaultViewApplied.current = true;
      applyView(defaultView);
      return;
    }

    // A shared link with only `view=<id>` loads the stored filters.
    const params = new URLSearchParams(queryString);
    const keys = [...params.keys()];
    if (keys.length !== 1 || keys[0] !== "view") return;

    const viewId = params.get("view");
    if (!viewId || onlyViewApplied.current === viewId) return;
    const view = views?.find((candidate) => candidate.id === viewId);
    if (!view) return;
    onlyViewApplied.current = viewId;
    applyView(view);
  }, [applyDefaultView, isOwner, collectionId, queryString, views, applyView]);

  const [selection, setSelection] = useState<LibrarySelection>(
    EMPTY_LIBRARY_SELECTION,
  );
  const [selectionMode, setSelectionModeState] = useState(false);
  const [panelEntry, setPanelEntry] =
    useState<CollectionEntryListItemDto | null>(null);
  const [reorderMode, setReorderMode] = useState(
    initialReorderMode && collectionId != null,
  );

  const setSelectionMode = useCallback((enabled: boolean) => {
    setSelectionModeState(enabled);
    if (!enabled) setSelection(EMPTY_LIBRARY_SELECTION);
  }, []);

  const toggleSelectedEntry = useCallback(
    (entryId: string) => {
      // Checking a cover/row is an explicit selection gesture, like the
      // toolbar's "Select": it must enter the selection mode that reveals the
      // checkboxes and mounts the bulk action bar/header.
      if (!selection.allMatching && !selection.entryIds.includes(entryId)) {
        setSelectionModeState(true);
      }

      setSelection((previous) => {
        // Unchecking one entry out of "all matching" would need the full id list,
        // which the client does not load; the selection stays on all matching.
        if (previous.allMatching) return previous;
        const isSelected = previous.entryIds.includes(entryId);
        return {
          ...previous,
          entryIds: isSelected
            ? previous.entryIds.filter((id) => id !== entryId)
            : [...previous.entryIds, entryId],
        };
      });
    },
    [selection.allMatching, selection.entryIds],
  );

  const isEntrySelected = useCallback(
    (entryId: string) =>
      selection.allMatching || selection.entryIds.includes(entryId),
    [selection],
  );

  const selectAllMatching = useCallback(() => {
    setSelection({ entryIds: [], allMatching: true });
  }, []);

  const clearSelection = useCallback(() => {
    setSelection(EMPTY_LIBRARY_SELECTION);
  }, []);

  const openPanel = useCallback((entry: CollectionEntryListItemDto) => {
    setPanelEntry(entry);
  }, []);
  const closePanel = useCallback(() => setPanelEntry(null), []);

  // Esc closes the quick-edit panel (the panel itself may also be a modal on
  // mobile, which handles the key; this keeps the desktop surface in sync).
  // Register only while the panel is open so pages that wrap the provider
  // without a panel do not claim Escape. TanStack yields Escape to open
  // menus/dialogs and suspends it while an exclusive modal scope is active.
  useHotkey(
    panelEntry != null ? HOTKEYS.library.closePanel : null,
    () => setPanelEntry(null),
    { requireReset: true },
  );

  const value = useMemo<LibraryContextValue>(
    () => ({
      ownerId,
      collectionId,
      scope,
      isOwner,
      viewerId,
      query,
      setQuery,
      patchQuery,
      resetFilters,
      applyView,
      librarySummary,
      selection,
      setSelection,
      selectionMode,
      setSelectionMode,
      selectedCount: selection.entryIds.length,
      isEntrySelected,
      toggleSelectedEntry,
      selectAllMatching,
      clearSelection,
      panelEntry,
      openPanel,
      closePanel,
      reorderMode,
      setReorderMode,
      displayPrefs,
      breakpoint,
      onNavigate,
    }),
    [
      ownerId,
      collectionId,
      scope,
      isOwner,
      viewerId,
      query,
      setQuery,
      patchQuery,
      resetFilters,
      applyView,
      librarySummary,
      selection,
      selectionMode,
      setSelectionMode,
      isEntrySelected,
      toggleSelectedEntry,
      selectAllMatching,
      clearSelection,
      panelEntry,
      openPanel,
      closePanel,
      reorderMode,
      displayPrefs,
      breakpoint,
      onNavigate,
    ],
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary(): LibraryContextValue {
  const context = useContext(LibraryContext);
  if (context == null) {
    throw new Error("useLibrary must be used inside a LibraryProvider");
  }
  return context;
}

/**
 * The library state when there is a `LibraryProvider`, or `null` outside one.
 * Lets shared entry actions (cover menu, quick actions sheet) open the
 * quick-edit panel when they are inside the library screen and fall back to
 * their own dialogs elsewhere (profile, game page, standalone lists).
 */
export function useLibraryOptional(): LibraryContextValue | null {
  return useContext(LibraryContext);
}

/** Display preferences of the active layout, with the resolver for it. */
export function useLibraryLayoutDisplayPrefs(
  layout?: LibraryLayout,
):
  | UseLibraryDisplayPrefsResult["grid"]
  | UseLibraryDisplayPrefsResult["table"] {
  const { query, displayPrefs } = useLibrary();
  return (layout ?? query.layout) === "table"
    ? displayPrefs.table
    : displayPrefs.grid;
}
