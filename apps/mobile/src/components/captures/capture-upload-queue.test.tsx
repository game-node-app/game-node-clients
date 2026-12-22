// @vitest-environment jsdom
import {
  StrictMode,
  useEffect,
  useRef,
  type PropsWithChildren,
} from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  render,
  renderHook,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CaptureProcessingStatusResponseDto } from "@repo/wrapper/server";
import {
  CaptureProcessingItemDto,
  CaptureUploadAcceptedDto,
  CapturesService,
  DetectedCaptureFileDto,
  type CancelablePromise,
  type DetectCaptureContextResponseDto,
} from "@repo/wrapper/server";
import type { CapturePublishOutcome } from "../../../../../packages/ui/src/components/captures/upload/captureUploadTypes";
import { useCaptureUploadQueue } from "../../../../../packages/ui/src/components/captures/upload/useCaptureUploadQueue";
import { createCaptureContentInvalidationThrottle } from "../../../../../packages/ui/src/components/captures/util/captureContentInvalidation";
import {
  getTrackedCaptureIdsSeenBy,
  settleTrackedCaptureIds,
} from "../../../../../packages/ui/src/components/captures/util/captureProcessingTracker";
import { capturesKeys } from "../../../../../packages/ui/src/components/captures/hooks/captureQueryKeys";

const { useSession } = vi.hoisted(() => ({
  useSession: vi.fn(),
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@mantine/notifications", () => ({
  notifications: { show: vi.fn() },
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  useI18nContext: () => ({ language: "en" }),
}));

const USER_ID = "user-1";

class FakeXMLHttpRequest {
  static instances: FakeXMLHttpRequest[] = [];

  upload = {
    onprogress: null as ((event: unknown) => void) | null,
  };
  status = 0;
  statusText = "";
  responseText = "";
  withCredentials = false;
  filename = "";
  settled = false;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  ontimeout: (() => void) | null = null;

  open = vi.fn();
  setRequestHeader = vi.fn();
  abort = vi.fn();
  send = vi.fn((formData: FormData) => {
    const file = formData.get("file");

    this.filename = file instanceof File ? file.name : "";
    FakeXMLHttpRequest.instances.push(this);
  });

  static reset() {
    FakeXMLHttpRequest.instances = [];
  }

  static inFlight() {
    return FakeXMLHttpRequest.instances.filter((instance) => !instance.settled);
  }
}

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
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

function createFiles(count: number): File[] {
  return Array.from(
    { length: count },
    (_, index) =>
      new File([`capture-${index}`], `capture-${index}.png`, {
        type: "image/png",
      }),
  );
}

function processingResponse(
  overrides: Partial<CaptureProcessingStatusResponseDto> = {},
): CaptureProcessingStatusResponseDto {
  return {
    processing: [],
    failed: [],
    processingCount: 0,
    failedCount: 0,
    maxProcessing: 30,
    ...overrides,
  };
}

function acceptedDto(id: string): CaptureUploadAcceptedDto {
  return {
    id,
    processingStatus: CaptureUploadAcceptedDto.processingStatus.PROCESSING,
    originalFilename: null,
    sizeBytes: 8,
  };
}

async function completeUpload(
  xhr: FakeXMLHttpRequest,
  body: unknown,
  status = 202,
) {
  await act(async () => {
    xhr.settled = true;
    xhr.status = status;
    xhr.statusText = status === 202 ? "Accepted" : "Error";
    xhr.responseText = JSON.stringify(body);
    xhr.onload?.();
    await Promise.resolve();
  });
}

async function acceptUpload(xhr: FakeXMLHttpRequest, id: string) {
  await completeUpload(xhr, acceptedDto(id));
}

function capturesInvalidations(spy: { mock: { calls: unknown[][] } }): number {
  return spy.mock.calls.filter((call) => {
    const filters = call[0] as { queryKey?: readonly unknown[] } | undefined;

    return (
      filters?.queryKey?.length === 1 && filters.queryKey[0] === "captures"
    );
  }).length;
}

async function renderReadyQueue(fileCount: number) {
  const client = createClient();
  const { result } = renderHook(() => useCaptureUploadQueue(), {
    wrapper: wrapperFor(client),
  });

  await act(async () => {
    result.current.addFiles(createFiles(fileCount), "upload");
  });

  await waitFor(() =>
    expect(result.current.items.every((item) => item.status === "ready")).toBe(
      true,
    ),
  );

  return { client, result };
}

function startPublish(result: {
  current: ReturnType<typeof useCaptureUploadQueue>;
}): Promise<CapturePublishOutcome> {
  let outcome!: Promise<CapturePublishOutcome>;

  act(() => {
    outcome = result.current.publishSelected();
  });

  return outcome;
}

beforeEach(() => {
  useSession.mockReturnValue({
    data: { user: { id: USER_ID } },
    isPending: false,
  });

  FakeXMLHttpRequest.reset();
  vi.stubGlobal("XMLHttpRequest", FakeXMLHttpRequest);

  vi.spyOn(
    CapturesService,
    "capturesControllerDetectContextV1",
  ).mockImplementation(
    (body) =>
      Promise.resolve({
        files: body.filenames.map(
          (filename): DetectedCaptureFileDto => ({
            filename,
            gameId: 42,
            gameName: "Hollow Knight",
            gameCoverUrl: null,
            platformLabel: null,
            capturedAt: null,
            playtimeMinutes: null,
            achievementName: null,
            detectionMethod:
              DetectedCaptureFileDto.detectionMethod.STEAM_FILENAME,
          }),
        ),
        quickSuggestions: [],
      } satisfies DetectCaptureContextResponseDto) as unknown as CancelablePromise<DetectCaptureContextResponseDto>,
  );

  vi.spyOn(CapturesService, "capturesControllerGetQuotaV1").mockResolvedValue({
    usedBytes: 0,
    limitBytes: 1024,
    totalCaptures: 0,
    isSupporter: false,
  });

  vi.spyOn(
    CapturesService,
    "capturesControllerGetProcessingStatusV1",
  ).mockResolvedValue(processingResponse());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("capture upload queue pool", () => {
  it("keeps at most three uploads in flight", async () => {
    const { result } = await renderReadyQueue(6);
    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(3));
    expect(FakeXMLHttpRequest.inFlight()).toHaveLength(3);

    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(4));
    expect(FakeXMLHttpRequest.inFlight().length).toBeLessThanOrEqual(3);

    await acceptUpload(FakeXMLHttpRequest.instances[1], "capture-1");
    await acceptUpload(FakeXMLHttpRequest.instances[3], "capture-3");
    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(6));
    expect(FakeXMLHttpRequest.inFlight().length).toBeLessThanOrEqual(3);

    await acceptUpload(FakeXMLHttpRequest.instances[2], "capture-2");
    await acceptUpload(FakeXMLHttpRequest.instances[4], "capture-4");
    await acceptUpload(FakeXMLHttpRequest.instances[5], "capture-5");

    const published = await outcome;

    expect(published.published).toHaveLength(6);
    expect(published.failed).toHaveLength(0);
    expect(published.quotaBlocked).toBe(false);

    // The gallery banner announces the whole batch even if it mounts after
    // some captures were already processed.
    const trackedIds = getTrackedCaptureIdsSeenBy(USER_ID, Date.now() + 1);
    expect(new Set(trackedIds)).toEqual(
      new Set(Array.from({ length: 6 }, (_, index) => `capture-${index}`)),
    );
    settleTrackedCaptureIds(USER_ID, trackedIds);

    // The first poll can start in the same millisecond as the last accept and
    // is skipped; the 2 s interval then confirms every capture is ready.
    await waitFor(
      () =>
        expect(
          result.current.items.every((item) => item.status === "published"),
        ).toBe(true),
      { timeout: 6000 },
    );
  });

  it("pauses the pool on the processing backlog and resumes when it catches up", async () => {
    let status = processingResponse({
      processingCount: 30,
      maxProcessing: 30,
    });
    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );
    processingSpy.mockImplementation(
      () =>
        Promise.resolve(
          status,
        ) as unknown as CancelablePromise<CaptureProcessingStatusResponseDto>,
    );

    const { client, result } = await renderReadyQueue(4);
    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(3));

    await completeUpload(
      FakeXMLHttpRequest.instances[0],
      {
        statusCode: 429,
        code: "CAPTURE_PROCESSING_BACKLOG",
        message: "Processing backlog is full.",
        processingCount: 30,
        maxProcessing: 30,
        retryAfterSeconds: 60,
      },
      429,
    );

    await acceptUpload(FakeXMLHttpRequest.instances[1], "capture-1");
    await acceptUpload(FakeXMLHttpRequest.instances[2], "capture-2");

    await waitFor(() =>
      expect(
        result.current.items.some((item) => item.status === "waiting"),
      ).toBe(true),
    );

    // The fourth upload must not start while the backlog is full.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(FakeXMLHttpRequest.instances).toHaveLength(3);

    // The poll still reports a full queue: stay paused.
    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(FakeXMLHttpRequest.instances).toHaveLength(3);

    // Processing caught up: the paused item is retried automatically.
    status = processingResponse({ processingCount: 10, maxProcessing: 30 });

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    // The paused item is retried and the fourth item starts: two new requests.
    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(5));

    await acceptUpload(FakeXMLHttpRequest.instances[3], "capture-3");
    await acceptUpload(FakeXMLHttpRequest.instances[4], "capture-0");

    const published = await outcome;

    expect(published.published).toHaveLength(4);
    expect(published.failed).toHaveLength(0);
    expect(result.current.items.some((item) => item.status === "waiting")).toBe(
      false,
    );
  });
});

describe("capture upload queue processing poll", () => {
  it("maps processing to published and failed entries to failed", async () => {
    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      processingResponse({
        processing: [
          {
            id: "capture-0",
            originalFilename: "capture-0.png",
            gameId: 42,
            processingStatus:
              CaptureProcessingItemDto.processingStatus.PROCESSING,
            processingError: null,
            createdAt: "2026-01-01T00:00:00.000Z",
          },
          {
            id: "capture-1",
            originalFilename: "capture-1.png",
            gameId: 42,
            processingStatus:
              CaptureProcessingItemDto.processingStatus.PROCESSING,
            processingError: null,
            createdAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        failed: [
          {
            id: "capture-2",
            originalFilename: "capture-2.png",
            gameId: 42,
            processingStatus: CaptureProcessingItemDto.processingStatus.FAILED,
            processingError:
              CaptureProcessingItemDto.processingError.INVALID_IMAGE,
            createdAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        processingCount: 2,
        failedCount: 1,
      }),
    );

    const { client, result } = await renderReadyQueue(3);
    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(3));

    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    await acceptUpload(FakeXMLHttpRequest.instances[1], "capture-1");
    await acceptUpload(FakeXMLHttpRequest.instances[2], "capture-2");

    await outcome;

    await waitFor(() =>
      expect(
        result.current.items.filter((item) => item.status === "processing"),
      ).toHaveLength(2),
    );

    const failedItem = result.current.items.find(
      (item) => item.status === "failed",
    );

    expect(failedItem?.errorMessage).toBe(
      "captures.upload.processingErrorInvalidImage",
    );

    processingSpy.mockResolvedValue(processingResponse());

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() =>
      expect(
        result.current.items
          .filter((item) => item.status === "processing")
          .map((item) => item.captureId),
      ).toEqual([]),
    );
    expect(
      result.current.items.filter((item) => item.status === "published"),
    ).toHaveLength(2);
  });

  it("does not invalidate the capture lists per upload", async () => {
    const accepted: string[] = [];
    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockImplementation(
      () =>
        Promise.resolve(
          processingResponse({
            processing: accepted.map(
              (id): CaptureProcessingItemDto => ({
                id,
                originalFilename: null,
                gameId: 42,
                processingStatus:
                  CaptureProcessingItemDto.processingStatus.PROCESSING,
                processingError: null,
                createdAt: "2026-01-01T00:00:00.000Z",
              }),
            ),
            processingCount: accepted.length,
          }),
        ) as unknown as CancelablePromise<CaptureProcessingStatusResponseDto>,
    );

    const { client, result } = await renderReadyQueue(4);
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(3));

    // Register the ids before the response so a processing poll that lands
    // right after the accept sees them as still processing.
    accepted.push("capture-0");
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    accepted.push("capture-1");
    await acceptUpload(FakeXMLHttpRequest.instances[1], "capture-1");
    accepted.push("capture-2");
    await acceptUpload(FakeXMLHttpRequest.instances[2], "capture-2");

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(4));

    accepted.push("capture-3");
    await acceptUpload(FakeXMLHttpRequest.instances[3], "capture-3");

    await outcome;

    // Nothing is ready yet, so no content invalidation ran.
    expect(capturesInvalidations(invalidateSpy)).toBe(0);

    processingSpy.mockResolvedValue(processingResponse());

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() =>
      expect(
        result.current.items.every((item) => item.status === "published"),
      ).toBe(true),
    );

    // One throttled invalidation for the whole batch, never one per upload.
    await waitFor(() =>
      expect(capturesInvalidations(invalidateSpy)).toBeGreaterThan(0),
    );
    expect(capturesInvalidations(invalidateSpy)).toBeLessThanOrEqual(2);
  });
});

describe("capture upload queue retries", () => {
  it("removes a capture that failed during processing before uploading it again", async () => {
    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      processingResponse({
        failed: [
          {
            id: "capture-0",
            originalFilename: "capture-0.png",
            gameId: 42,
            processingStatus: CaptureProcessingItemDto.processingStatus.FAILED,
            processingError:
              CaptureProcessingItemDto.processingError.PROCESSING_FAILED,
            createdAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        failedCount: 1,
      }),
    );

    const removeSpy = vi
      .spyOn(CapturesService, "capturesControllerRemoveV1")
      .mockResolvedValue(undefined);

    const { result } = await renderReadyQueue(1);
    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(1));
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    await outcome;

    await waitFor(() => expect(result.current.items[0]?.status).toBe("failed"));

    processingSpy.mockResolvedValue(processingResponse());

    let retryOutcome!: Promise<CapturePublishOutcome>;

    act(() => {
      retryOutcome = result.current.retryFailed();
    });

    await waitFor(() => expect(removeSpy).toHaveBeenCalledWith("capture-0"));
    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(2));

    await acceptUpload(FakeXMLHttpRequest.instances[1], "capture-1");

    const retried = await retryOutcome;

    expect(retried.published).toHaveLength(1);
    expect(removeSpy).toHaveBeenCalledTimes(1);
  });
});

describe("capture upload queue preview URLs", () => {
  it("keeps seeded previews alive through StrictMode remount and revokes them on unmount", async () => {
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    let nextUrl = 0;
    const createObjectURL = vi.fn(() => `blob:preview-${++nextUrl}`);
    const revokeObjectURL = vi.fn();

    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectURL,
      configurable: true,
      writable: true,
    });

    try {
      let latest: ReturnType<typeof useCaptureUploadQueue> | null = null;

      function SeededQueue() {
        const queue = useCaptureUploadQueue();
        latest = queue;
        const seededRef = useRef(false);

        useEffect(() => {
          if (seededRef.current) return;
          seededRef.current = true;
          queue.addFiles(createFiles(1), "upload");
        }, [queue]);

        return null;
      }

      const { unmount } = render(
        <StrictMode>
          <QueryClientProvider client={createClient()}>
            <SeededQueue />
          </QueryClientProvider>
        </StrictMode>,
      );

      await waitFor(() => expect(latest?.items).toHaveLength(1));

      const previewUrl = latest!.items[0]!.previewUrl;
      expect(previewUrl).toBe("blob:preview-1");
      expect(revokeObjectURL).not.toHaveBeenCalledWith(previewUrl);

      unmount();
      await Promise.resolve();
      expect(revokeObjectURL).toHaveBeenCalledWith(previewUrl);
    } finally {
      Object.defineProperty(URL, "createObjectURL", {
        value: originalCreate,
        configurable: true,
        writable: true,
      });
      Object.defineProperty(URL, "revokeObjectURL", {
        value: originalRevoke,
        configurable: true,
        writable: true,
      });
    }
  });
});

describe("capture upload queue lifecycle and edits", () => {
  function processingEntry(id: string): CaptureProcessingItemDto {
    return {
      id,
      originalFilename: null,
      gameId: 42,
      processingStatus: CaptureProcessingItemDto.processingStatus.PROCESSING,
      processingError: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    };
  }

  it("tracks publishedTotal once and auto-removes published rows after one second", async () => {
    const { client, result } = await renderReadyQueue(1);
    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(1));
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    await outcome;

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() =>
      expect(result.current.items[0]?.status).toBe("published"),
    );

    expect(result.current.publishedTotal).toBe(1);
    expect(result.current.publishedCount).toBe(1);

    const publishedItem = result.current.items[0];

    // Published rows leave the selection/batch while they wait to be removed.
    expect(publishedItem?.selected).toBe(false);
    expect(result.current.selectedItems).toHaveLength(0);

    act(() => {
      result.current.toggleSelected(publishedItem.localId);
    });
    expect(result.current.items[0]?.selected).toBe(false);

    act(() => {
      result.current.selectAll(false);
    });
    expect(result.current.items[0]?.selected).toBe(false);

    act(() => {
      result.current.applyToSelected({ isSpoiler: true });
    });
    expect(result.current.items[0]?.isSpoiler).toBe(false);

    await waitFor(() => expect(result.current.items).toHaveLength(0), {
      timeout: 3000,
    });
    expect(result.current.publishedTotal).toBe(1);
    expect(result.current.publishedCount).toBe(0);

    act(() => {
      result.current.reset();
    });
    expect(result.current.publishedTotal).toBe(0);
  });

  it("keeps published rows while a failed item is present", async () => {
    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      processingResponse({
        failed: [
          {
            id: "capture-1",
            originalFilename: "capture-1.png",
            gameId: 42,
            processingStatus: CaptureProcessingItemDto.processingStatus.FAILED,
            processingError:
              CaptureProcessingItemDto.processingError.PROCESSING_FAILED,
            createdAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        failedCount: 1,
      }),
    );

    const { client, result } = await renderReadyQueue(2);
    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(2));
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    await acceptUpload(FakeXMLHttpRequest.instances[1], "capture-1");
    await outcome;

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() => {
      expect(
        result.current.items.filter((item) => item.status === "published"),
      ).toHaveLength(1);
      expect(result.current.failedItems).toHaveLength(1);
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1100));
    });

    expect(
      result.current.items.filter((item) => item.status === "published"),
    ).toHaveLength(1);
    expect(result.current.publishedTotal).toBe(1);
    expect(result.current.failedItems).toHaveLength(1);
  });

  it("keeps published rows while another item is still processing", async () => {
    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      processingResponse({
        processing: [processingEntry("capture-1")],
        processingCount: 1,
      }),
    );

    const { client, result } = await renderReadyQueue(2);
    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(2));
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    await acceptUpload(FakeXMLHttpRequest.instances[1], "capture-1");
    await outcome;

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() => {
      expect(
        result.current.items.filter((item) => item.status === "published"),
      ).toHaveLength(1);
      expect(
        result.current.items.filter((item) => item.status === "processing"),
      ).toHaveLength(1);
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1100));
    });

    expect(
      result.current.items.filter((item) => item.status === "published"),
    ).toHaveLength(1);
    expect(
      result.current.items.filter((item) => item.status === "processing"),
    ).toHaveLength(1);
    expect(result.current.publishedTotal).toBe(1);

    processingSpy.mockResolvedValue(processingResponse());

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() => expect(result.current.publishedTotal).toBe(2));
    await waitFor(() => expect(result.current.items).toHaveLength(0), {
      timeout: 3000,
    });
  });

  it("applyToSelected only patches selected editable rows", async () => {
    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      processingResponse({
        processing: [processingEntry("capture-1")],
        processingCount: 1,
      }),
    );

    const { client, result } = await renderReadyQueue(3);
    const [ready0, ready1, ready2] = result.current.items;

    act(() => {
      result.current.toggleSelected(ready2.localId);
    });
    expect(
      result.current.items.find((item) => item.localId === ready2.localId)
        ?.selected,
    ).toBe(false);

    const outcome = startPublish(result);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(2));
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    await acceptUpload(FakeXMLHttpRequest.instances[1], "capture-1");
    await outcome;

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() => {
      expect(
        result.current.items.find((item) => item.localId === ready0.localId)
          ?.status,
      ).toBe("published");
      expect(
        result.current.items.find((item) => item.localId === ready1.localId)
          ?.status,
      ).toBe("processing");
    });

    act(() => {
      result.current.applyToSelected({ isSpoiler: true });
    });

    expect(
      result.current.items.find((item) => item.localId === ready0.localId)
        ?.isSpoiler,
    ).toBe(false);
    expect(
      result.current.items.find((item) => item.localId === ready1.localId)
        ?.isSpoiler,
    ).toBe(false);
    expect(
      result.current.items.find((item) => item.localId === ready2.localId)
        ?.isSpoiler,
    ).toBe(false);

    act(() => {
      result.current.toggleSelected(ready2.localId);
      result.current.applyToSelected({
        isSpoiler: true,
        visibility: "private",
      });
    });

    expect(
      result.current.items.find((item) => item.localId === ready0.localId)
        ?.isSpoiler,
    ).toBe(false);
    expect(
      result.current.items.find((item) => item.localId === ready1.localId)
        ?.isSpoiler,
    ).toBe(false);
    const edited = result.current.items.find(
      (item) => item.localId === ready2.localId,
    );
    expect(edited?.isSpoiler).toBe(true);
    expect(edited?.visibility).toBe("private");

    act(() => {
      result.current.toggleSelected(ready0.localId);
      result.current.toggleSelected(ready1.localId);
    });
    expect(
      result.current.items.find((item) => item.localId === ready0.localId)
        ?.selected,
    ).toBe(false);
    expect(
      result.current.items.find((item) => item.localId === ready1.localId)
        ?.selected,
    ).toBe(true);

    act(() => {
      result.current.selectAll(false);
    });
    expect(
      result.current.items.find((item) => item.localId === ready0.localId)
        ?.selected,
    ).toBe(false);
    expect(
      result.current.items.find((item) => item.localId === ready1.localId)
        ?.selected,
    ).toBe(true);
    expect(
      result.current.items.find((item) => item.localId === ready2.localId)
        ?.selected,
    ).toBe(false);
  });
});

describe("capture content invalidation throttle", () => {
  it("runs on the leading edge and at most once per five seconds", () => {
    vi.useFakeTimers();

    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    const throttle = createCaptureContentInvalidationThrottle(client);

    throttle.request();
    expect(capturesInvalidations(invalidateSpy)).toBe(1);

    throttle.request();
    throttle.request();
    expect(capturesInvalidations(invalidateSpy)).toBe(1);

    vi.advanceTimersByTime(4999);
    expect(capturesInvalidations(invalidateSpy)).toBe(1);

    vi.advanceTimersByTime(1);
    expect(capturesInvalidations(invalidateSpy)).toBe(2);

    throttle.dispose();
  });
});
