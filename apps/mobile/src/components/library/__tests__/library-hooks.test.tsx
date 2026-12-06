// @vitest-environment jsdom
import React from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CollectionEntriesPaginatedResponseDto,
  CollectionEntry,
  CollectionEntryListItemDto,
  CollectionsEntriesService,
  Game,
  GameRepositoryService,
} from "@repo/wrapper/server";
import { useLibraryEntries } from "../../../../../../packages/ui/src/components/library/hooks/useLibraryEntries";
import { useLibraryItems } from "../../../../../../packages/ui/src/components/library/hooks/useLibraryItems";
import { useOwnEntriesForGames } from "../../../../../../packages/ui/src/components/library/hooks/useOwnEntriesForGames";
import { useLibrarySummary } from "../../../../../../packages/ui/src/components/library/hooks/useLibrarySummary";
import { createLibraryQuery } from "../../../../../../packages/ui/src/components/library/state/libraryQuery";

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "viewer-1" }),
);

const coverRequestMock = vi.hoisted(() =>
  vi.fn(() => ({ fields: {}, keyPart: undefined })),
);

vi.mock(
  "../../../../../../packages/ui/src/components/game/hooks/useGameCoverRequest",
  () => ({
    useGameCoverRequest: coverRequestMock,
  }),
);

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return Wrapper;
}

function page(
  offset: number,
  hasNextPage: boolean,
): CollectionEntriesPaginatedResponseDto {
  return {
    data: [
      { id: `entry-${offset}`, gameId: offset } as CollectionEntryListItemDto,
    ],
    pagination: {
      totalItems: 60,
      totalPages: 2,
      hasNextPage,
    },
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("requests the second page with offset 30 and changes the key with filters", async () => {
  const findSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindAllByLibraryIdV1",
    )
    .mockResolvedValueOnce(page(0, true))
    .mockResolvedValueOnce(page(30, false));

  const query = createLibraryQuery();
  const { result, rerender } = renderHook(
    ({ status }: { status: "playing" | undefined }) =>
      useLibraryEntries({
        ownerId: "owner-1",
        query: status ? { ...query, status: [status] } : query,
      }),
    {
      wrapper: createWrapper(),
      initialProps: { status: undefined as "playing" | undefined },
    },
  );

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.totalItems).toBe(60);
  expect(findSpy.mock.calls[0][25]).toBe(0);
  expect(findSpy.mock.calls[0][26]).toBe(30);

  const firstKey = JSON.stringify(result.current.queryKey);

  await act(async () => {
    await result.current.fetchNextPage();
  });
  await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));

  expect(findSpy.mock.calls[1][25]).toBe(30);
  expect(findSpy.mock.calls[1][26]).toBe(30);
  expect(result.current.entries).toHaveLength(2);

  rerender({ status: "playing" });
  expect(JSON.stringify(result.current.queryKey)).not.toBe(firstKey);
  expect(result.current.queryKey[2]).toBe("library");
  expect(result.current.queryKey[3]).toBe("owner-1");
  expect(result.current.queryKey[6]).toBe("viewer-1");
});

it("uses the favorites scope when the query says so", async () => {
  const favoritesSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindFavoritesByLibraryIdV1",
    )
    .mockResolvedValue(page(0, false));
  const librarySpy = vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindAllByLibraryIdV1",
  );

  const { result } = renderHook(
    () =>
      useLibraryEntries({
        ownerId: "owner-1",
        query: { ...createLibraryQuery(), scope: "favorites" },
      }),
    { wrapper: createWrapper() },
  );

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(librarySpy).not.toHaveBeenCalled();
  expect(favoritesSpy).toHaveBeenCalled();
  expect(result.current.queryKey[2]).toBe("favorites");
});

it("pairs entries with games read with cover, genres and companies", async () => {
  const findAllSpy = vi
    .spyOn(GameRepositoryService, "gameRepositoryControllerFindAllByIdsV1")
    .mockResolvedValue([
      { id: 1, name: "Game 1" },
      { id: 2, name: "Game 2" },
    ] as unknown as Game[]);

  const entries = [
    { id: "entry-1", gameId: 1 },
    { id: "entry-2", gameId: 2 },
  ] as unknown as CollectionEntryListItemDto[];

  const { result } = renderHook(() => useLibraryItems(entries, "owner-1"), {
    wrapper: createWrapper(),
  });

  await waitFor(() => expect(result.current.items[1].game).toBeDefined());

  expect(coverRequestMock).toHaveBeenCalledWith(true, {
    ownerUserId: "owner-1",
  });
  expect(findAllSpy).toHaveBeenCalledWith({
    gameIds: [1, 2],
    relations: {
      cover: true,
      genres: true,
      involvedCompanies: { company: true },
    },
  });
  expect(result.current.items.map((item) => item.game?.name)).toEqual([
    "Game 1",
    "Game 2",
  ]);
  expect(result.current.items[0].entry.id).toBe("entry-1");
});

it("reads the viewer's own entries for a page of games", async () => {
  const ownSpy = vi
    .spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindOwnEntriesByGameIdsV1",
    )
    .mockResolvedValue([
      { id: "own-1", gameId: 1 } as CollectionEntry,
      { id: "own-2", gameId: 3 } as CollectionEntry,
    ]);

  const { result } = renderHook(() => useOwnEntriesForGames([3, 1, 3]), {
    wrapper: createWrapper(),
  });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(ownSpy).toHaveBeenCalledWith({ gameIds: [1, 3] });
  expect(result.current.entriesByGameId.get(3)?.id).toBe("own-2");
});

it("reads more games one page at a time, keeping pages already read", async () => {
  const findAllSpy = vi
    .spyOn(GameRepositoryService, "gameRepositoryControllerFindAllByIdsV1")
    .mockImplementation(
      ({ gameIds }) =>
        Promise.resolve(
          gameIds.map((id) => ({ id, name: `Game ${id}` })),
        ) as unknown as ReturnType<
          typeof GameRepositoryService.gameRepositoryControllerFindAllByIdsV1
        >,
    );
  const entriesFor = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: `entry-${index}`,
      gameId: index + 1,
    })) as unknown as CollectionEntryListItemDto[];

  const { result, rerender } = renderHook(
    ({ entries }) => useLibraryItems(entries, "owner-1"),
    { wrapper: createWrapper(), initialProps: { entries: entriesFor(30) } },
  );
  await waitFor(() => expect(result.current.items[29].game).toBeDefined());
  expect(findAllSpy).toHaveBeenCalledTimes(1);

  rerender({ entries: entriesFor(60) });
  await waitFor(() => expect(result.current.items[59].game).toBeDefined());

  expect(findAllSpy).toHaveBeenCalledTimes(2);
  expect(findAllSpy.mock.calls[1][0].gameIds).toEqual(
    Array.from({ length: 30 }, (_, index) => index + 31),
  );
});

it("asks the summary for filtered total/facets and changes the key with filters", async () => {
  const summarySpy = vi
    .spyOn(CollectionsEntriesService, "librarySummaryControllerFindSummaryV1")
    .mockResolvedValue({ total: 41 });

  const { result, rerender } = renderHook(
    ({ status }: { status: "playing" | "finished" }) =>
      useLibrarySummary({
        ownerId: "owner-1",
        filters: { status: [status], match: "all" },
        facets: ["platforms", "statuses"],
      }),
    { wrapper: createWrapper(), initialProps: { status: "playing" } },
  );

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.total).toBe(41);

  const firstKey = JSON.stringify(result.current.queryKey);
  expect(summarySpy.mock.calls[0][2]).toEqual(["playing"]);
  expect(summarySpy.mock.calls[0][22]).toEqual(["platforms", "statuses"]);

  rerender({ status: "finished" });
  await waitFor(() =>
    expect(JSON.stringify(result.current.queryKey)).not.toBe(firstKey),
  );
  expect(result.current.queryKey[2]).toBe("owner-1");
  expect(result.current.queryKey[5]).toBe("viewer-1");
});
