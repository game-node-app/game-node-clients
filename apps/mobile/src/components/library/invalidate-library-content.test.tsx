// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { QUERY_STALE_TIME } from "../../../../../packages/ui/src/util/queryDefaults";
import { invalidateLibraryContentQueries } from "../../../../../packages/ui/src/components/library/util/invalidateLibraryContentQueries";

afterEach(cleanup);

/** Same cache defaults as the web and mobile QueryClients. */
function createWebLikeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: QUERY_STALE_TIME,
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
    },
  });
}

function mountQuery(
  client: QueryClient,
  queryKey: unknown[],
  fn: () => number,
) {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useQuery({ queryKey, queryFn: fn }), { wrapper });
}

it("refetches an invalidated library query when its screen mounts again", async () => {
  const client = createWebLikeClient();
  const libraryFn = vi.fn(() => 1);
  const key = ["library", "user-1", "user-1"];

  const first = mountQuery(client, key, libraryFn);
  await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
  // Leave the library screen (e.g. go to the importer).
  first.unmount();

  await invalidateLibraryContentQueries(client);
  // Nothing was mounted, so nothing refetched yet.
  expect(libraryFn).toHaveBeenCalledTimes(1);

  const second = mountQuery(client, key, libraryFn);
  await waitFor(() => expect(libraryFn).toHaveBeenCalledTimes(2));
  second.unmount();
});

it("does not refetch untouched queries on mount", async () => {
  const client = createWebLikeClient();
  const otherFn = vi.fn(() => 1);
  const key = ["daily", "today", "user-1"];

  const first = mountQuery(client, key, otherFn);
  await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
  first.unmount();

  await invalidateLibraryContentQueries(client);

  const second = mountQuery(client, key, otherFn);
  await waitFor(() => expect(second.result.current.isSuccess).toBe(true));
  expect(otherFn).toHaveBeenCalledTimes(1);
  second.unmount();
});

it("covers the library, profile stats and journal domains", async () => {
  const client = createWebLikeClient();
  const keys = [
    ["library"],
    ["collection-entries", "all", "user-1"],
    ["library", "user-1", "user-1"],
    ["collection", "col-1", "user-1"],
    ["profile", "metrics", "user-1", "user-1"],
    ["journal", "overview", "user-1", "user-1"],
    ["importer", "entries", "unprocessed", "steam", true, 0, 20, undefined],
    // Picker counts and suggestions are drawn from library contents.
    ["recommendation", "picker", "count", "user-1", { statuses: ["planned"] }],
  ];
  for (const key of keys) client.setQueryData(key, 1);
  client.setQueryData(["userProfile", "user-1"], 1);

  await invalidateLibraryContentQueries(client);

  for (const key of keys) {
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
  }
  expect(client.getQueryState(["userProfile", "user-1"])?.isInvalidated).toBe(
    false,
  );
});

it("refetches data older than the web stale window on mount, without invalidation", async () => {
  let now = 1_000_000;
  const dateNow = vi.spyOn(Date, "now").mockImplementation(() => now);
  const client = createWebLikeClient();
  const queryFn = vi.fn(() => 1);
  const key = ["journal", "achievements", "obtained", "user-1", "user-1"];

  const first = mountQuery(client, key, queryFn);
  await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
  first.unmount();

  // Back within the window: served from cache.
  now += 30_000;
  const second = mountQuery(client, key, queryFn);
  await waitFor(() => expect(second.result.current.isSuccess).toBe(true));
  expect(queryFn).toHaveBeenCalledTimes(1);
  second.unmount();

  // Past the window (e.g. a background Steam sync finished meanwhile).
  now += 31_000;
  const third = mountQuery(client, key, queryFn);
  await waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2));
  third.unmount();
  dateNow.mockRestore();
});
