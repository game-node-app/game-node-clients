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
import { arrayMove } from "@dnd-kit/sortable";
import { notifications } from "@mantine/notifications";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { fetchLibraryEntries } from "#@/components/library/api/libraryApi";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useSaveCollectionOrder } from "#@/components/library/hooks/useSaveCollectionOrder";

/**
 * Server page size of the collection reorder read. The collection listing
 * accepts up to 1,000 entries per page; every page is loaded before the mode
 * allows saving, because the PUT needs every current entry id.
 */
export const COLLECTION_REORDER_PAGE_SIZE = 1000;

interface ReorderState {
  /** Working order while the owner moves entries. */
  items: CollectionEntryListItemDto[];
  /** Older orders, most recent last, for "Desfazer". */
  history: CollectionEntryListItemDto[][];
}

export interface CollectionReorderController {
  /** Every entry of the collection in the current working order. */
  items: CollectionEntryListItemDto[];
  /** True while the full collection order is being read. */
  isLoading: boolean;
  /** True when the collection order could not be read. */
  isError: boolean;
  /** True while the complete order is being saved. */
  isSaving: boolean;
  /** "Desfazer" is enabled only after at least one move. */
  canUndo: boolean;
  /** Moves one entry to a 0-based position (drag and drop). */
  moveEntry: (entryId: string, targetIndex: number) => void;
  /** Moves one entry by `delta` positions (Alt + arrows). */
  moveEntryBy: (entryId: string, delta: -1 | 1) => void;
  /** Reverts the last move. */
  undo: () => void;
  /** Sends the complete ordered id list and leaves reorder mode on success. */
  save: () => void;
  /** Retries the collection order read. */
  retry: () => void;
}

const LibraryCollectionReorderContext =
  createContext<CollectionReorderController | null>(null);

/**
 * Shared state of the W6 reorder mode: the full collection order (all pages,
 * `orderBy[userCustom]=ASC`), the working order with its undo stack, and the
 * complete-order PUT. Mounted once around the collection page shell so the
 * banner, the grid and the toolbar "Concluir" act on the same order.
 */
export function LibraryCollectionReorderProvider({
  children,
}: PropsWithChildren) {
  const { t } = useTranslation();
  const { ownerId, collectionId, reorderMode, setReorderMode } = useLibrary();
  const viewerId = useUserId();
  const [state, setState] = useState<ReorderState | null>(null);
  const serverSignature = useRef<string | null>(null);

  const query = useInfiniteQuery({
    queryKey: [
      "library",
      "collection-reorder",
      collectionId ?? null,
      ownerId,
      viewerId ?? null,
    ],
    queryFn: ({ pageParam }) =>
      fetchLibraryEntries({
        scope: "collection",
        ownerId,
        collectionId,
        request: {
          orderBy: { userCustom: "ASC" },
          offset: pageParam,
          limit: COLLECTION_REORDER_PAGE_SIZE,
        },
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.pagination?.hasNextPage
        ? lastPageParam + COLLECTION_REORDER_PAGE_SIZE
        : undefined,
    enabled: reorderMode && collectionId != null && !!ownerId,
  });

  const {
    data: pagesData,
    isSuccess: querySucceeded,
    isError: queryFailed,
    isPending: queryPending,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = query;

  const serverEntries = useMemo(
    () => pagesData?.pages.flatMap((page) => page.data) ?? [],
    [pagesData],
  );
  const allLoaded = querySucceeded && !hasNextPage;
  const signature = useMemo(
    () => serverEntries.map((entry) => entry.id).join("|"),
    [serverEntries],
  );

  // The mode reads every page up front, not on scroll: the save needs the full list.
  useEffect(() => {
    if (!reorderMode || queryFailed || !hasNextPage || isFetchingNextPage) {
      return;
    }
    void fetchNextPage();
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    queryFailed,
    reorderMode,
  ]);

  // Start from the server order once every page is loaded, and follow it again
  // after a conflict reload. Local moves are kept while the signature is stable.
  useEffect(() => {
    if (!reorderMode || !allLoaded) return;
    if (serverSignature.current === signature) return;
    serverSignature.current = signature;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the loaded server order
    setState(null);
  }, [allLoaded, reorderMode, signature]);

  // Leaving the mode discards the local moves of the session.
  useEffect(() => {
    if (reorderMode) return;
    serverSignature.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the reorder session
    setState(null);
  }, [reorderMode]);

  const items = state?.items ?? serverEntries;

  const moveTo = useCallback(
    (entryId: string, resolveTarget: (index: number) => number) => {
      setState((previous) => {
        const base = previous?.items ?? serverEntries;
        const from = base.findIndex((entry) => entry.id === entryId);
        if (from < 0) return previous;

        const target = resolveTarget(from);
        if (target < 0 || target >= base.length || target === from) {
          return previous;
        }

        return {
          items: arrayMove(base, from, target),
          history: [...(previous?.history ?? []), base],
        };
      });
    },
    [serverEntries],
  );

  const moveEntry = useCallback(
    (entryId: string, targetIndex: number) =>
      moveTo(entryId, () => targetIndex),
    [moveTo],
  );

  const moveEntryBy = useCallback(
    (entryId: string, delta: -1 | 1) =>
      moveTo(entryId, (index) => index + delta),
    [moveTo],
  );

  const undo = useCallback(() => {
    setState((previous) => {
      if (!previous || previous.history.length === 0) return previous;
      return {
        items: previous.history[previous.history.length - 1],
        history: previous.history.slice(0, -1),
      };
    });
  }, []);

  const {
    mutate: saveOrder,
    isPending: isSaving,
    isSuccess: saveSucceeded,
    isConflict,
    reset: resetSaveOrder,
    resetConflict,
  } = useSaveCollectionOrder();

  const save = useCallback(() => {
    if (collectionId == null || !allLoaded || isSaving) return;
    saveOrder({
      collectionId,
      entryIds: items.map((entry) => entry.id),
    });
  }, [allLoaded, collectionId, isSaving, items, saveOrder]);

  useEffect(() => {
    if (!saveSucceeded) return;
    resetSaveOrder();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clear the saved session
    setState(null);
    serverSignature.current = null;
    setReorderMode(false);
  }, [saveSucceeded, resetSaveOrder, setReorderMode]);

  useEffect(() => {
    if (!isConflict) return;
    notifications.show({
      color: "yellow",
      message: t("library.reorder.conflict"),
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reload the server order after a conflict
    setState(null);
    // useSaveCollectionOrder already invalidates the library queries; the
    // active reorder read refetches and the effect above adopts its order.
    resetConflict();
  }, [isConflict, resetConflict, t]);

  const value = useMemo<CollectionReorderController>(
    () => ({
      items,
      isLoading: reorderMode && (queryPending || (!allLoaded && !queryFailed)),
      isError: reorderMode && queryFailed,
      isSaving,
      canUndo: (state?.history.length ?? 0) > 0,
      moveEntry,
      moveEntryBy,
      undo,
      save,
      retry: () => void refetch(),
    }),
    [
      items,
      reorderMode,
      queryPending,
      queryFailed,
      refetch,
      allLoaded,
      isSaving,
      state?.history.length,
      moveEntry,
      moveEntryBy,
      undo,
      save,
    ],
  );

  return (
    <LibraryCollectionReorderContext.Provider value={value}>
      {children}
    </LibraryCollectionReorderContext.Provider>
  );
}

/** Reorder controller; throws outside a collection page shell. */
export function useCollectionReorder(): CollectionReorderController {
  const context = useContext(LibraryCollectionReorderContext);
  if (context == null) {
    throw new Error(
      "useCollectionReorder must be used inside a LibraryCollectionReorderProvider",
    );
  }
  return context;
}

/** Reorder controller, or null where reorder mode is not available. */
export function useOptionalCollectionReorder(): CollectionReorderController | null {
  return useContext(LibraryCollectionReorderContext);
}
