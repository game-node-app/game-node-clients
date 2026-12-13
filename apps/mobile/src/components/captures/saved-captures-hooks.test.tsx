// @vitest-environment jsdom
import type { PropsWithChildren, ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  CaptureResponseDto,
  PaginatedSavedCapturesResponseDto,
} from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { capturesKeys } from "../../../../../packages/ui/src/components/captures/hooks/captureQueryKeys";
import {
  useToggleCaptureSaveMutation,
  type ToggleCaptureSaveVariables,
} from "../../../../../packages/ui/src/components/captures/hooks/useCaptureMutations";
import { useSavedCaptures } from "../../../../../packages/ui/src/components/captures/hooks/useSavedCaptures";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";

const state = vi.hoisted(() => ({
  viewerId: "viewer-1" as string | undefined,
}));

const push = vi.hoisted(() => vi.fn<(...args: [string]) => Promise<void>>());
const showNotification = vi.hoisted(() => vi.fn());
const hideNotification = vi.hoisted(() => vi.fn());

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({
    useUserId: () => state.viewerId,
  }),
);

vi.mock("@mantine/notifications", () => ({
  notifications: { show: showNotification, hide: hideNotification },
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) =>
      (
        ({
          "captures.saved.savedToast": "Saved to your captures",
          "captures.saved.viewSaved": "View saved",
        }) as Record<string, string>
      )[key] ?? key,
  }),
}));

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity },
      mutations: { retry: false },
    },
  });
}

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={client}>
        <MantineProvider>
          <UIProvider
            hooks={{
              useRouter: () => ({
                pathname: "/captures",
                asPath: "/captures",
                back: vi.fn(),
                push,
                query: new URLSearchParams(),
              }),
            }}
          >
            {children}
          </UIProvider>
        </MantineProvider>
      </QueryClientProvider>
    );
  };
}

function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "author-1",
    storageKey: "captures/one.png",
    imageUrl: "https://cdn.test/captures/one.png",
    originalFilename: "one.png",
    originalFormat: "png",
    mimeType: "image/png",
    sizeBytes: 1024,
    width: 1920,
    height: 1080,
    moments: [],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: "public" as CaptureResponseDto["visibility"],
    source: "upload" as CaptureResponseDto["source"],
    likesCount: 12,
    commentsCount: 3,
    savesCount: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 1, name: "Outer Wilds", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    ...overrides,
  };
}

function savedPage(
  data: CaptureResponseDto[],
  nextCursor: string | null = null,
  hasNextPage = false,
): PaginatedSavedCapturesResponseDto {
  return { data, nextCursor, hasNextPage };
}

beforeEach(() => {
  state.viewerId = "viewer-1";
  push.mockClear();
  showNotification.mockClear();
  hideNotification.mockClear();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useSavedCaptures", () => {
  it("pages with the returned cursor until hasNextPage is false", async () => {
    const first = makeCapture({ id: "saved-1" });
    const second = makeCapture({ id: "saved-2" });
    const spy = vi
      .spyOn(CapturesService, "capturesControllerFindSavedV1")
      .mockResolvedValueOnce(savedPage([first], "cursor-2", true))
      .mockResolvedValueOnce(savedPage([second]));

    const client = createClient();
    const { result } = renderHook(() => useSavedCaptures({ limit: 24 }), {
      wrapper: wrapperFor(client),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.queryKey).toEqual([
      "captures",
      "saved",
      "viewer-1",
      { limit: 24 },
    ]);
    expect(result.current.data?.pages[0]?.data).toEqual([first]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(undefined, 24);

    await act(async () => {
      await result.current.fetchNextPage();
    });

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(result.current.data?.pages[1]?.data).toEqual([second]);
    expect(spy).toHaveBeenLastCalledWith("cursor-2", 24);
    expect(result.current.hasNextPage).toBe(false);
  });

  it("stays disabled until there is a signed-in viewer", async () => {
    state.viewerId = undefined;
    const spy = vi.spyOn(CapturesService, "capturesControllerFindSavedV1");

    const { result } = renderHook(() => useSavedCaptures(), {
      wrapper: wrapperFor(createClient()),
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("useToggleCaptureSaveMutation", () => {
  it("flips only isSavedByViewer in every cached shape and never touches savesCount", async () => {
    const capture = makeCapture({ savesCount: null });
    const feedCapture = makeCapture({ id: capture.id, savesCount: null });
    const albumCapture = makeCapture({ id: capture.id, savesCount: null });
    const showcaseCapture = makeCapture({ id: capture.id, savesCount: null });
    const client = createClient();

    const feedKey = capturesKeys.feed("all", "viewer-1");
    const listKey = capturesKeys.userList("author-1", "viewer-1", {
      limit: 24,
    });
    const detailKey = capturesKeys.detail(capture.id, "viewer-1");
    const showcaseKey = capturesKeys.showcase("author-1", "viewer-1");
    const albumKey = capturesKeys.albumDetail("album-1", "viewer-1");

    client.setQueryData(feedKey, {
      pages: [
        {
          groups: [{ id: "group-1", captures: [feedCapture] }],
        },
      ],
      pageParams: [null],
    });
    client.setQueryData(listKey, {
      pages: [{ data: [capture], nextCursor: null, hasNextPage: false }],
      pageParams: [null],
    });
    client.setQueryData(detailKey, capture);
    client.setQueryData(showcaseKey, {
      slots: [{ position: 0, capture: showcaseCapture, crop: null }],
    });
    client.setQueryData(albumKey, {
      items: [
        {
          id: "item-1",
          albumId: "album-1",
          captureId: capture.id,
          position: 0,
          capture: albumCapture,
        },
      ],
    });

    vi.spyOn(CapturesService, "capturesControllerSaveV1").mockResolvedValue({
      isSavedByViewer: true,
    });

    const { result } = renderHook(
      () => useToggleCaptureSaveMutation({ notifyOnSave: false }),
      { wrapper: wrapperFor(client) },
    );

    await act(async () => {
      await result.current.mutateAsync({ captureId: capture.id, saved: true });
    });

    const isSaved = (value: unknown) => {
      if (Array.isArray(value)) return value.every(isSaved);
      if (value === null || typeof value !== "object") return true;
      const record = value as Record<string, unknown>;
      if (record.id === capture.id && "isSavedByViewer" in record) {
        return record.isSavedByViewer === true && record.savesCount === null;
      }
      return Object.values(record).every(isSaved);
    };

    expect(isSaved(client.getQueryData(feedKey))).toBe(true);
    expect(isSaved(client.getQueryData(listKey))).toBe(true);
    expect(isSaved(client.getQueryData(detailKey))).toBe(true);
    expect(isSaved(client.getQueryData(showcaseKey))).toBe(true);
    expect(isSaved(client.getQueryData(albumKey))).toBe(true);
  });

  it("removes the capture from every saved-list page when unsaving", async () => {
    const capture = makeCapture({ isSavedByViewer: true });
    const other = makeCapture({ id: "saved-2", isSavedByViewer: true });
    const client = createClient();
    const savedKey = capturesKeys.saved("viewer-1", 24);
    const detailKey = capturesKeys.detail(capture.id, "viewer-1");

    client.setQueryData(savedKey, {
      pages: [
        savedPage([capture, other], "cursor-2", true),
        savedPage([capture]),
      ],
      pageParams: [null, "cursor-2"],
    });
    client.setQueryData(detailKey, capture);

    vi.spyOn(CapturesService, "capturesControllerUnsaveV1").mockResolvedValue({
      isSavedByViewer: false,
    });

    const { result } = renderHook(() => useToggleCaptureSaveMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await result.current.mutateAsync({ captureId: capture.id, saved: false });
    });

    const pages = client.getQueryData<{
      pages: Array<{ data: CaptureResponseDto[] }>;
    }>(savedKey)?.pages;

    expect(pages?.[0]?.data.map((entry) => entry.id)).toEqual([other.id]);
    expect(pages?.[1]?.data).toEqual([]);
    expect(
      client.getQueryData<CaptureResponseDto>(detailKey)?.isSavedByViewer,
    ).toBe(false);
  });

  it("rolls back the flag and the saved-list removal when the request fails", async () => {
    const capture = makeCapture({ isSavedByViewer: true });
    const client = createClient();
    const savedKey = capturesKeys.saved("viewer-1", 24);
    const detailKey = capturesKeys.detail(capture.id, "viewer-1");

    client.setQueryData(savedKey, {
      pages: [savedPage([capture])],
      pageParams: [null],
    });
    client.setQueryData(detailKey, capture);

    vi.spyOn(CapturesService, "capturesControllerUnsaveV1").mockRejectedValue(
      new Error("network down"),
    );
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useToggleCaptureSaveMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          captureId: capture.id,
          saved: false,
        } satisfies ToggleCaptureSaveVariables),
      ).rejects.toThrow("network down");
    });

    const pages = client.getQueryData<{
      pages: Array<{ data: CaptureResponseDto[] }>;
    }>(savedKey)?.pages;

    expect(pages?.[0]?.data.map((entry) => entry.id)).toEqual([capture.id]);
    expect(
      client.getQueryData<CaptureResponseDto>(detailKey)?.isSavedByViewer,
    ).toBe(true);
    expect(showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ color: "red" }),
    );
    consoleSpy.mockRestore();
  });

  it("shows the saved toast with a View saved action only when saving", async () => {
    const client = createClient();
    vi.spyOn(CapturesService, "capturesControllerSaveV1").mockResolvedValue({
      isSavedByViewer: true,
    });
    vi.spyOn(CapturesService, "capturesControllerUnsaveV1").mockResolvedValue({
      isSavedByViewer: false,
    });

    const { result } = renderHook(() => useToggleCaptureSaveMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await result.current.mutateAsync({ captureId: "capture-1", saved: true });
    });

    expect(showNotification).toHaveBeenCalledTimes(1);

    const message = showNotification.mock.calls[0]?.[0]?.message as ReactNode;
    render(<MantineProvider>{message}</MantineProvider>);
    expect(screen.getByText("Saved to your captures")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "View saved" }));
    expect(push).toHaveBeenCalledWith("/captures/saved");

    await act(async () => {
      await result.current.mutateAsync({
        captureId: "capture-1",
        saved: false,
      });
    });

    // Unsaving never toasts; only the save above did.
    expect(showNotification).toHaveBeenCalledTimes(1);
  });

  it("dismisses the saved toast before navigating to the saved list", async () => {
    const client = createClient();
    vi.spyOn(CapturesService, "capturesControllerSaveV1").mockResolvedValue({
      isSavedByViewer: true,
    });

    const { result } = renderHook(() => useToggleCaptureSaveMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await result.current.mutateAsync({ captureId: "capture-1", saved: true });
    });

    expect(showNotification).toHaveBeenCalledTimes(1);

    const notification = showNotification.mock.calls[0]?.[0] as {
      id?: string;
      message: ReactNode;
    };
    expect(notification.id).toEqual(expect.any(String));
    expect(notification.id).toBeTruthy();

    render(<MantineProvider>{notification.message}</MantineProvider>);
    fireEvent.click(screen.getByRole("button", { name: "View saved" }));

    expect(hideNotification).toHaveBeenCalledWith(notification.id);
    expect(push).toHaveBeenCalledWith("/captures/saved");
    // Hiding first keeps the toast from sitting over the saved grid.
    expect(hideNotification.mock.invocationCallOrder[0]).toBeLessThan(
      push.mock.invocationCallOrder[0],
    );
  });

  it("does not toast when notifyOnSave is disabled", async () => {
    vi.spyOn(CapturesService, "capturesControllerSaveV1").mockResolvedValue({
      isSavedByViewer: true,
    });

    const { result } = renderHook(
      () => useToggleCaptureSaveMutation({ notifyOnSave: false }),
      { wrapper: wrapperFor(createClient()) },
    );

    await act(async () => {
      await result.current.mutateAsync({ captureId: "capture-1", saved: true });
    });

    expect(showNotification).not.toHaveBeenCalled();
  });
});
