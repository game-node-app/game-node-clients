// @vitest-environment jsdom
import React from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  ApiError,
  BulkStatusActionDto,
  CollectionsEntriesOrderingService,
  CollectionsEntriesService,
  LibraryViewsService,
} from "@repo/wrapper/server";
import {
  useCreateLibraryViewMutation,
  useDeleteLibraryViewMutation,
  useSaveLibraryViewOrderMutation,
  useUpdateLibraryViewMutation,
} from "../../../../../../packages/ui/src/components/library/hooks/useLibraryViews";
import { useLibraryBulkAction } from "../../../../../../packages/ui/src/components/library/hooks/useLibraryBulkAction";
import { useSaveCollectionOrder } from "../../../../../../packages/ui/src/components/library/hooks/useSaveCollectionOrder";

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "viewer-1" }),
);

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function createWrapper(client: QueryClient) {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return Wrapper;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("creates, updates, reorders and deletes saved views invalidating the views key", async () => {
  const client = createClient();
  const created = {
    id: "view-1",
    name: "PC",
    query: "platformIds=6",
    showInSidebar: true,
    isDefault: false,
    position: 0,
  };
  const createSpy = vi
    .spyOn(LibraryViewsService, "libraryViewsControllerCreateV1")
    .mockResolvedValue(created as never);
  const updateSpy = vi
    .spyOn(LibraryViewsService, "libraryViewsControllerUpdateV1")
    .mockResolvedValue(created as never);
  const deleteSpy = vi
    .spyOn(LibraryViewsService, "libraryViewsControllerDeleteV1")
    .mockResolvedValue(undefined);
  const orderSpy = vi
    .spyOn(LibraryViewsService, "libraryViewsControllerSaveOrderV1")
    .mockResolvedValue(undefined);

  const { result } = renderHook(
    () => ({
      create: useCreateLibraryViewMutation(),
      update: useUpdateLibraryViewMutation(),
      remove: useDeleteLibraryViewMutation(),
      saveOrder: useSaveLibraryViewOrderMutation(),
    }),
    { wrapper: createWrapper(client) },
  );

  client.setQueryData(["library", "views"], []);

  await act(async () => {
    await result.current.create.mutateAsync({
      name: "PC",
      query: "platformIds=6",
    });
    await result.current.update.mutateAsync({
      id: "view-1",
      dto: { name: "PC · 10 h" },
    });
    await result.current.remove.mutateAsync("view-1");
    await result.current.saveOrder.mutateAsync(["view-2", "view-1"]);
  });

  expect(createSpy).toHaveBeenCalledWith({
    name: "PC",
    query: "platformIds=6",
  });
  expect(updateSpy).toHaveBeenCalledWith("view-1", { name: "PC · 10 h" });
  expect(deleteSpy).toHaveBeenCalledWith("view-1");
  expect(orderSpy).toHaveBeenCalledWith({ viewIds: ["view-2", "view-1"] });
  expect(client.getQueryState(["library", "views"])?.isInvalidated).toBe(true);
});

it("applies a bulk action and invalidates the library root", async () => {
  const client = createClient();
  const bulkSpy = vi
    .spyOn(CollectionsEntriesService, "collectionsEntriesBulkControllerApplyV1")
    .mockResolvedValue({ changed: 3 });

  const { result } = renderHook(() => useLibraryBulkAction(), {
    wrapper: createWrapper(client),
  });

  client.setQueryData(["library"], 1);
  client.setQueryData(["library", "entries", "library", "owner-1"], 1);

  await act(async () => {
    await result.current.mutateAsync({
      entryIds: ["entry-1", "entry-2", "entry-3"],
      action: {
        type: BulkStatusActionDto.type.STATUS,
        status: BulkStatusActionDto.status.FINISHED,
      },
    });
  });

  expect(bulkSpy).toHaveBeenCalledWith({
    entryIds: ["entry-1", "entry-2", "entry-3"],
    action: {
      type: BulkStatusActionDto.type.STATUS,
      status: BulkStatusActionDto.status.FINISHED,
    },
  });
  expect(client.getQueryState(["library"])?.isInvalidated).toBe(true);
  expect(
    client.getQueryState(["library", "entries", "library", "owner-1"])
      ?.isInvalidated,
  ).toBe(true);
  await waitFor(() => expect(result.current.data).toEqual({ changed: 3 }));
});

it("saves the complete collection order with a PUT", async () => {
  const client = createClient();
  const orderSpy = vi
    .spyOn(
      CollectionsEntriesOrderingService,
      "collectionsOrderingControllerSaveCollectionOrderV1",
    )
    .mockResolvedValue(undefined);

  const { result } = renderHook(() => useSaveCollectionOrder(), {
    wrapper: createWrapper(client),
  });

  await act(async () => {
    await result.current.mutateAsync({
      collectionId: "collection-1",
      entryIds: ["entry-3", "entry-1", "entry-2"],
    });
  });

  expect(orderSpy).toHaveBeenCalledWith("collection-1", {
    entryIds: ["entry-3", "entry-1", "entry-2"],
  });
  expect(result.current.isConflict).toBe(false);
});

it("flags a 409 conflict and reloads the server order", async () => {
  const client = createClient();
  const conflict = new ApiError(
    {} as never,
    { url: "", status: 409, statusText: "Conflict", body: null } as never,
    "conflict",
  );
  vi.spyOn(
    CollectionsEntriesOrderingService,
    "collectionsOrderingControllerSaveCollectionOrderV1",
  ).mockRejectedValue(conflict);

  const { result } = renderHook(() => useSaveCollectionOrder(), {
    wrapper: createWrapper(client),
  });
  client.setQueryData(["library"], 1);

  await act(async () => {
    await result.current
      .mutateAsync({ collectionId: "collection-1", entryIds: ["entry-1"] })
      .catch(() => undefined);
  });

  await waitFor(() => expect(result.current.isConflict).toBe(true));
  expect(client.getQueryState(["library"])?.isInvalidated).toBe(true);
});
