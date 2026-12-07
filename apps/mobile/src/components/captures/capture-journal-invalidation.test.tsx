// @vitest-environment jsdom
import type { PropsWithChildren } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import {
  BulkCaptureActionDto,
  CapturesService,
  UpdateCaptureDto,
} from "@repo/wrapper/server";
import {
  invalidateAllCaptureQueries,
  invalidateCaptureContentQueries,
} from "../../../../../packages/ui/src/components/captures/hooks/captureQueryKeys";
import {
  useBulkCaptureActionMutation,
  useDeleteCaptureMutation,
  useFlagCaptureSpoilerMutation,
  useToggleCaptureLikeMutation,
  useUpdateCaptureMutation,
  useUploadCaptureMutation,
} from "../../../../../packages/ui/src/components/captures/hooks/useCaptureMutations";

vi.mock("@mantine/notifications", () => ({
  notifications: { show: vi.fn() },
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  useI18nContext: () => ({ language: "en" }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

/** True when any invalidation targets the `["journal"]` prefix. */
function journalWasInvalidated(spy: { mock: { calls: unknown[][] } }): boolean {
  return spy.mock.calls.some((call) => {
    const filters = call[0] as { queryKey?: readonly unknown[] } | undefined;
    return filters?.queryKey?.[0] === "journal";
  });
}

const capture = { id: "capture-1" } as CaptureResponseDto;

describe("capture writes and the Journal playlog", () => {
  it("the content helper drops the Journal; the plain helper does not", () => {
    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");

    invalidateAllCaptureQueries(client);
    expect(journalWasInvalidated(invalidateSpy)).toBe(false);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["captures"] });

    invalidateSpy.mockClear();
    invalidateCaptureContentQueries(client);
    expect(journalWasInvalidated(invalidateSpy)).toBe(true);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["captures"] });
  });

  it("does not invalidate anything per asynchronous upload", async () => {
    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");

    class FakeXMLHttpRequest {
      upload = { onprogress: null as ((event: unknown) => void) | null };
      status = 202;
      statusText = "Accepted";
      responseText = JSON.stringify({
        id: "capture-1",
        processingStatus: "processing",
        originalFilename: "radiance.webp",
        sizeBytes: 7,
      });
      withCredentials = false;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      ontimeout: (() => void) | null = null;

      open = vi.fn();
      setRequestHeader = vi.fn();
      abort = vi.fn();
      send = vi.fn(() => this.onload?.());
    }

    vi.stubGlobal("XMLHttpRequest", FakeXMLHttpRequest);

    const { result } = renderHook(() => useUploadCaptureMutation(), {
      wrapper: wrapperFor(client),
    });

    const accepted = await act(async () =>
      result.current.mutateAsync({
        file: new File(["capture"], "radiance.webp", {
          type: "image/webp",
        }),
        gameId: 42,
      }),
    );

    expect(accepted.id).toBe("capture-1");
    expect(accepted.processingStatus).toBe("processing");
    // Processing is asynchronous: the queue batches the invalidations once
    // captures are actually ready, never per upload.
    expect(invalidateSpy).not.toHaveBeenCalled();
  });

  it("invalidates the Journal after an edit", async () => {
    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    vi.spyOn(CapturesService, "capturesControllerUpdateV1").mockResolvedValue(
      capture,
    );

    const { result } = renderHook(() => useUpdateCaptureMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await result.current.mutateAsync({
        captureId: capture.id,
        update: {
          caption: "Novo título",
          visibility: UpdateCaptureDto.visibility.PUBLIC,
        },
      });
    });

    expect(journalWasInvalidated(invalidateSpy)).toBe(true);
  });

  it("invalidates the Journal after a delete", async () => {
    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    vi.spyOn(CapturesService, "capturesControllerRemoveV1").mockResolvedValue(
      undefined,
    );

    const { result } = renderHook(() => useDeleteCaptureMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await result.current.mutateAsync({ captureId: capture.id });
    });

    expect(journalWasInvalidated(invalidateSpy)).toBe(true);
  });

  it("invalidates the Journal for bulk edits but not for album updates", async () => {
    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    vi.spyOn(
      CapturesService,
      "capturesControllerBulkActionV1",
    ).mockResolvedValue({ affectedCount: 1 });

    const { result } = renderHook(() => useBulkCaptureActionMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await result.current.mutateAsync({
        captureIds: [capture.id],
        action: BulkCaptureActionDto.action.SET_VISIBILITY,
        visibility: BulkCaptureActionDto.visibility.PRIVATE,
      });
    });

    expect(journalWasInvalidated(invalidateSpy)).toBe(true);

    invalidateSpy.mockClear();

    await act(async () => {
      await result.current.mutateAsync({
        captureIds: [capture.id],
        action: BulkCaptureActionDto.action.ADD_TO_ALBUM,
        albumId: "album-1",
      });
    });

    expect(journalWasInvalidated(invalidateSpy)).toBe(false);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["captures"] });
  });

  it("invalidates the Journal when a spoiler flag changes", async () => {
    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    vi.spyOn(
      CapturesService,
      "capturesControllerFlagSpoilerV1",
    ).mockResolvedValue({
      communitySpoilerFlags: 1,
      hasViewerFlaggedSpoiler: true,
    });

    const { result } = renderHook(() => useFlagCaptureSpoilerMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await result.current.mutateAsync({ captureId: capture.id });
    });

    expect(journalWasInvalidated(invalidateSpy)).toBe(true);
  });

  it("keeps the Journal untouched when a capture is liked", async () => {
    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    vi.spyOn(CapturesService, "capturesControllerLikeV1").mockResolvedValue({
      likesCount: 4,
      isLikedByViewer: true,
    });

    const { result } = renderHook(() => useToggleCaptureLikeMutation(), {
      wrapper: wrapperFor(client),
    });

    await act(async () => {
      await result.current.mutateAsync({ captureId: capture.id, liked: true });
    });

    await waitFor(() =>
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["captures"] }),
    );
    expect(journalWasInvalidated(invalidateSpy)).toBe(false);
  });
});
