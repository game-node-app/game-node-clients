// @vitest-environment jsdom
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import {
  CapturesService,
  type CaptureProcessingStatusResponseDto,
  type CaptureUploadAcceptedDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useRefreshFeedWhenCapturesReady } from "../../../../../packages/ui/src/components/captures/hooks/useRefreshFeedWhenCapturesReady";
import { setupDom } from "../mcp/testUtils";

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "user-1" }),
);

let processing: string[] = [];

beforeEach(() => {
  setupDom();
  processing = [];
  vi.spyOn(
    CapturesService,
    "capturesControllerGetProcessingStatusV1",
  ).mockImplementation(
    () =>
      Promise.resolve({
        processing: processing.map((id) => ({ id })),
        failed: [],
        processingCount: processing.length,
        failedCount: 0,
        maxProcessing: 30,
      } as unknown as CaptureProcessingStatusResponseDto) as never,
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("refetches the feed only when a published capture finishes processing", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const { result } = renderHook(() => useRefreshFeedWhenCapturesReady(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  const status = vi.mocked(
    CapturesService.capturesControllerGetProcessingStatusV1,
  );
  expect(status).not.toHaveBeenCalled();

  processing = ["c1"];
  act(() => result.current([{ id: "c1" } as CaptureUploadAcceptedDto]));
  await waitFor(() => expect(status).toHaveBeenCalledTimes(1));
  expect(invalidate).not.toHaveBeenCalled();

  processing = [];
  await waitFor(
    () => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["feed"] }),
    { timeout: 4000 },
  );
  expect(invalidate).toHaveBeenCalledTimes(1);
  const calls = status.mock.calls.length;

  await new Promise((resolve) => setTimeout(resolve, 2300));
  expect(status).toHaveBeenCalledTimes(calls);
}, 10_000);
