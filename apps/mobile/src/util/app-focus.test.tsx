// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import {
  focusManager,
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { QUERY_STALE_TIME } from "../../../../packages/ui/src/util/queryDefaults";

const appListeners: ((state: { isActive: boolean }) => void)[] = [];

vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => true },
}));
vi.mock("@capacitor/app", () => ({
  App: {
    addListener: (
      _event: string,
      listener: (state: { isActive: boolean }) => void,
    ) => {
      appListeners.push(listener);
      return Promise.resolve({ remove: () => Promise.resolve() });
    },
  },
}));

import { markRestoredQueriesStale, setupAppFocusManager } from "./appFocus";

/** Same lifecycle defaults as `apps/mobile/src/App.tsx`. */
function createAppLikeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: QUERY_STALE_TIME,
        refetchOnWindowFocus: true,
        refetchOnMount: true,
        gcTime: Infinity,
      },
    },
  });
}

function setAppActive(isActive: boolean) {
  for (const listener of appListeners) listener({ isActive });
}

function wrapperFor(client: QueryClient) {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return Wrapper;
}

let now = 1_000_000;

beforeEach(() => {
  appListeners.length = 0;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  setupAppFocusManager();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  focusManager.setFocused(undefined);
});

function mountLibraryQuery(client: QueryClient, queryFn: () => number) {
  return renderHook(
    () => useQuery({ queryKey: ["library", "user-1"], queryFn }),
    { wrapper: wrapperFor(client) },
  );
}

it("refetches mounted queries when the app comes back with stale data", async () => {
  const client = createAppLikeClient();
  const queryFn = vi.fn(() => 1);
  const { result } = mountLibraryQuery(client, queryFn);
  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  setAppActive(false);
  now += QUERY_STALE_TIME;
  setAppActive(true);

  await waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2));
});

it("keeps fresh data on a quick trip to another app", async () => {
  const client = createAppLikeClient();
  const queryFn = vi.fn(() => 1);
  const { result } = mountLibraryQuery(client, queryFn);
  await waitFor(() => expect(result.current.isSuccess).toBe(true));

  setAppActive(false);
  now += 5_000;
  setAppActive(true);

  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(queryFn).toHaveBeenCalledTimes(1);
});

it("flags restored queries, even with staleTime Infinity, without fetching", async () => {
  const client = createAppLikeClient();
  client.setQueryData(["playtime", "user", "user-1"], 10);
  const queryFn = vi.fn(() => 20);

  await markRestoredQueriesStale(client);
  expect(queryFn).not.toHaveBeenCalled();

  const { result } = renderHook(
    () =>
      useQuery({
        queryKey: ["playtime", "user", "user-1"],
        queryFn,
        staleTime: Infinity,
      }),
    { wrapper: wrapperFor(client) },
  );

  // Restored value first, then the fresh one.
  expect(result.current.data).toBe(10);
  await waitFor(() => expect(result.current.data).toBe(20));
  expect(queryFn).toHaveBeenCalledTimes(1);
});
