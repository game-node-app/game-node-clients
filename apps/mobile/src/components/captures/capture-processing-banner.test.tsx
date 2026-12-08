// @vitest-environment jsdom
import type { PropsWithChildren } from "react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CaptureProcessingStatusResponseDto } from "@repo/wrapper/server";
import {
  CaptureProcessingItemDto,
  CapturesService,
} from "@repo/wrapper/server";
import { CaptureProcessingBanner } from "../../../../../packages/ui/src/components/captures/gallery/CaptureProcessingBanner";
import { capturesKeys } from "../../../../../packages/ui/src/components/captures/hooks/captureQueryKeys";
import {
  getTrackedCaptureIdsSeenBy,
  trackAcceptedCaptureIds,
} from "../../../../../packages/ui/src/components/captures/util/captureProcessingTracker";

const { useSession, notificationsShow } = vi.hoisted(() => ({
  useSession: vi.fn(),
  notificationsShow: vi.fn(),
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@mantine/notifications", () => ({
  notifications: { show: notificationsShow },
}));

vi.mock("@repo/locales", () => ({
  useI18nContext: () => ({ language: "en" }),
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values?.count != null ? `${key}:${values.count}` : key,
  }),
}));

const USER_ID = "user-1";

const processingItem = (
  id: string,
  filename: string,
): CaptureProcessingItemDto => ({
  id,
  originalFilename: filename,
  gameId: 42,
  processingStatus: CaptureProcessingItemDto.processingStatus.PROCESSING,
  processingError: null,
  createdAt: "2026-01-01T00:00:00.000Z",
});

const failedItem = (
  id: string,
  filename: string,
): CaptureProcessingItemDto => ({
  id,
  originalFilename: filename,
  gameId: null,
  processingStatus: CaptureProcessingItemDto.processingStatus.FAILED,
  processingError: CaptureProcessingItemDto.processingError.PROCESSING_FAILED,
  createdAt: "2026-01-01T00:00:00.000Z",
});

function statusResponse(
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

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
}

function renderBanner(client: QueryClient) {
  const Wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>
      <MantineProvider>{children}</MantineProvider>
    </QueryClientProvider>
  );

  return render(<CaptureProcessingBanner />, { wrapper: Wrapper });
}

beforeEach(() => {
  useSession.mockReturnValue({
    data: { user: { id: USER_ID } },
    isPending: false,
  });
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("CaptureProcessingBanner", () => {
  it("renders the processing and failed counts and dismisses failed captures", async () => {
    vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    ).mockResolvedValue(
      statusResponse({
        processing: [
          processingItem("processing-1", "dusk.png"),
          processingItem("processing-2", "ruins.png"),
        ],
        failed: [failedItem("failed-1", "broken.png")],
        processingCount: 2,
        failedCount: 1,
      }),
    );

    const removeSpy = vi
      .spyOn(CapturesService, "capturesControllerRemoveV1")
      .mockResolvedValue(undefined);

    const client = createClient();

    renderBanner(client);

    await waitFor(() =>
      expect(screen.getByText("captures.processing.title:2")).toBeTruthy(),
    );
    expect(screen.getByText("captures.processing.failedTitle:1")).toBeTruthy();

    fireEvent.click(screen.getByText("captures.processing.showFiles"));
    expect(screen.getByText("broken.png")).toBeTruthy();

    fireEvent.click(screen.getByText("captures.processing.dismiss"));

    await waitFor(() => expect(removeSpy).toHaveBeenCalledWith("failed-1"));
  });

  it("renders nothing when nothing is processing", async () => {
    vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    ).mockResolvedValue(statusResponse());

    const client = createClient();
    const { container } = renderBanner(client);

    await waitFor(() =>
      expect(
        CapturesService.capturesControllerGetProcessingStatusV1,
      ).toHaveBeenCalled(),
    );

    expect(container.querySelector(".mantine-Paper-root")).toBeNull();
  });

  it("notifies and refreshes the gallery when processing drains", async () => {
    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      statusResponse({
        processing: [
          processingItem("processing-1", "dusk.png"),
          processingItem("processing-2", "ruins.png"),
        ],
        processingCount: 2,
      }),
    );

    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");

    renderBanner(client);

    await waitFor(() =>
      expect(screen.getByText("captures.processing.title:2")).toBeTruthy(),
    );

    processingSpy.mockResolvedValue(statusResponse());

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() =>
      expect(notificationsShow).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "captures.processing.readyNotification:2",
        }),
      ),
    );

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["captures"] });
  });

  it("counts captures the upload queue accepted before the banner mounted", async () => {
    const trackedIds = Array.from(
      { length: 13 },
      (_, index) => `accepted-${index}`,
    );

    trackAcceptedCaptureIds(USER_ID, trackedIds, Date.now() - 60_000);

    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      statusResponse({
        processing: trackedIds
          .slice(0, 8)
          .map((id, index) => processingItem(id, `shot-${index}.png`)),
        processingCount: 8,
      }),
    );

    const client = createClient();

    renderBanner(client);

    await waitFor(() =>
      expect(screen.getByText("captures.processing.title:8")).toBeTruthy(),
    );

    processingSpy.mockResolvedValue(statusResponse());

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() =>
      expect(notificationsShow).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "captures.processing.readyNotification:13",
        }),
      ),
    );
  });

  it("does not count accepted captures that failed as ready", async () => {
    const trackedIds = Array.from(
      { length: 5 },
      (_, index) => `accepted-failed-${index}`,
    );

    trackAcceptedCaptureIds(USER_ID, trackedIds, Date.now() - 60_000);

    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      statusResponse({
        processing: trackedIds.map((id, index) =>
          processingItem(id, `shot-${index}.png`),
        ),
        processingCount: trackedIds.length,
      }),
    );

    const client = createClient();

    renderBanner(client);

    await waitFor(() =>
      expect(
        screen.getByText(`captures.processing.title:${trackedIds.length}`),
      ).toBeTruthy(),
    );

    processingSpy.mockResolvedValue(
      statusResponse({
        failed: [failedItem(trackedIds[0], "broken.png")],
        failedCount: 1,
      }),
    );

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(USER_ID),
      });
    });

    await waitFor(() =>
      expect(notificationsShow).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "captures.processing.readyNotification:4",
        }),
      ),
    );
  });

  it("does not offset a new failure with a dismissed old one", async () => {
    const OLD_FAILURE_USER = "user-with-old-failure";

    useSession.mockReturnValue({
      data: { user: { id: OLD_FAILURE_USER } },
      isPending: false,
    });

    const processingSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );

    processingSpy.mockResolvedValue(
      statusResponse({
        processing: [processingItem("new-1", "dusk.png")],
        failed: [failedItem("old-1", "broken.png")],
        processingCount: 1,
        failedCount: 1,
      }),
    );

    const removeSpy = vi
      .spyOn(CapturesService, "capturesControllerRemoveV1")
      .mockResolvedValue(undefined);

    const client = createClient();

    renderBanner(client);

    await waitFor(() =>
      expect(
        screen.getByText("captures.processing.failedTitle:1"),
      ).toBeTruthy(),
    );

    // The owner dismisses the old failure while the batch keeps running.
    fireEvent.click(screen.getByText("captures.processing.dismiss"));

    await waitFor(() => expect(removeSpy).toHaveBeenCalledWith("old-1"));

    processingSpy.mockResolvedValue(
      statusResponse({
        processing: [processingItem("new-1", "dusk.png")],
        processingCount: 1,
      }),
    );

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(OLD_FAILURE_USER),
      });
    });

    await waitFor(() =>
      expect(
        screen.queryByText("captures.processing.failedTitle:1"),
      ).toBeNull(),
    );

    // The remaining capture fails: nothing succeeded, so nothing is "ready".
    processingSpy.mockResolvedValue(
      statusResponse({
        failed: [failedItem("new-1", "dusk.png")],
        failedCount: 1,
      }),
    );

    await act(async () => {
      await client.invalidateQueries({
        queryKey: capturesKeys.processing(OLD_FAILURE_USER),
      });
    });

    await waitFor(() =>
      expect(
        screen.getByText("captures.processing.failedTitle:1"),
      ).toBeTruthy(),
    );

    expect(notificationsShow).not.toHaveBeenCalled();
  });

  it("drops accepted captures quietly when the batch already finished", async () => {
    trackAcceptedCaptureIds(
      USER_ID,
      ["finished-before-mount"],
      Date.now() - 60_000,
    );

    vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    ).mockResolvedValue(statusResponse());

    renderBanner(createClient());

    await waitFor(() =>
      expect(getTrackedCaptureIdsSeenBy(USER_ID, Date.now())).toEqual([]),
    );

    expect(notificationsShow).not.toHaveBeenCalled();
  });
});
