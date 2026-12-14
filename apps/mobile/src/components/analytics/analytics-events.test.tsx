// @vitest-environment jsdom
import React, { StrictMode, useEffect } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  setAnalyticsSink,
  trackEvent,
} from "../../../../../packages/ui/src/util/analytics";
import { PostHogProvider } from "../../../../../packages/analytics/src/PostHogProvider";

const mocks = vi.hoisted(() => ({
  init: vi.fn(),
  register: vi.fn(),
  capture: vi.fn(),
  identify: vi.fn(),
  set_config: vi.fn(),
  stopSessionRecording: vi.fn(),
  startSessionRecording: vi.fn(),
}));

const uiMocks = vi.hoisted(() => ({
  userId: undefined as string | undefined,
  profile: undefined as { username: string; createdAt: string } | undefined,
}));

vi.mock("posthog-js", () => ({ default: mocks }));
vi.mock("posthog-js/react", () => ({
  PostHogProvider: ({ children }: React.PropsWithChildren) => children,
}));
vi.mock("@repo/ui", async () => {
  const analytics = await import(
    "../../../../../packages/ui/src/util/analytics"
  );
  return {
    setAnalyticsSink: analytics.setAnalyticsSink,
    useTrackSignIn: () => {},
    useUserId: () => uiMocks.userId,
    useUserProfile: () => ({ data: uiMocks.profile }),
  };
});

function TrackOnMount() {
  useEffect(() => {
    trackEvent("game_added", {
      game_id: 12,
      status: "playing",
      surface: "quick_add",
    });
  }, []);
  return null;
}

function renderProvider(
  children?: React.ReactNode,
  props: { posthogKey?: string; posthogHost?: string } = {},
) {
  return render(
    <PostHogProvider
      appName="test"
      posthogKey={props.posthogKey ?? "test"}
      posthogHost={props.posthogHost ?? "https://example.test"}
    >
      {children}
    </PostHogProvider>,
  );
}

beforeEach(() => {
  window.history.replaceState({}, "", "/home");
  uiMocks.userId = undefined;
  uiMocks.profile = undefined;
  for (const mock of Object.values(mocks)) mock.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  // Drain any buffered events left by tests without a sink.
  setAnalyticsSink(() => {});
  setAnalyticsSink(null);
  window.history.replaceState({}, "", "/home");
});

describe("product analytics emitter", () => {
  it("buffers events before a sink and flushes them in order with their original time", () => {
    trackEvent("user_signed_in", { method: "steam" });
    trackEvent("checkout_started", { interval: "yearly" });
    trackEvent("daily_completed", {
      puzzle_id: 7,
      kind: "daily",
      mode: "normal",
      result: "won",
      attempts: 3,
      used_hint: false,
      is_guest: true,
    });
    const received: Array<{
      name: string;
      properties: unknown;
      timestamp: Date;
    }> = [];
    setAnalyticsSink((name, properties, timestamp) => {
      received.push({ name, properties, timestamp });
    });
    expect(received.map((event) => event.name)).toEqual([
      "user_signed_in",
      "checkout_started",
      "daily_completed",
    ]);
    expect(received[0].properties).toEqual({ method: "steam" });
    expect(received[1].properties).toEqual({ interval: "yearly" });
    for (const event of received) {
      expect(event.timestamp).toBeInstanceOf(Date);
    }
  });

  it("keeps only the newest buffered events", () => {
    for (let index = 0; index < 25; index++) {
      trackEvent("game_added", {
        game_id: index,
        status: "playing",
        surface: "quick_add",
      });
    }
    const received: number[] = [];
    setAnalyticsSink((_name, properties) => {
      received.push((properties as { game_id: number }).game_id);
    });
    expect(received).toHaveLength(20);
    expect(received[0]).toBe(5);
    expect(received[19]).toBe(24);
  });

  it("swallows a throwing sink", () => {
    setAnalyticsSink(() => {
      throw new Error("sink failed");
    });
    expect(() =>
      trackEvent("user_signed_in", { method: "password" }),
    ).not.toThrow();
    setAnalyticsSink(null);
    trackEvent("user_signed_in", { method: "steam" });
    expect(() =>
      setAnalyticsSink(() => {
        throw new Error("flush failed");
      }),
    ).not.toThrow();
  });
});

describe("PostHog product events", () => {
  it("captures an event on a public page", () => {
    renderProvider();
    act(() => {
      trackEvent("checkout_started", { interval: "monthly" });
    });
    expect(mocks.capture).toHaveBeenCalledTimes(1);
    expect(mocks.capture).toHaveBeenCalledWith(
      "checkout_started",
      { interval: "monthly" },
      { timestamp: expect.any(Date) },
    );
  });

  it("holds events and identify on /auth and releases them in order after leaving", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/auth");
    uiMocks.userId = "user-1";
    uiMocks.profile = { username: "player", createdAt: "2024-01-01" };
    renderProvider(<TrackOnMount />);
    expect(mocks.capture).not.toHaveBeenCalled();
    expect(mocks.identify).not.toHaveBeenCalled();

    window.history.replaceState({}, "", "/home");
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(mocks.capture).toHaveBeenCalledTimes(1);
    expect(mocks.capture.mock.calls[0][0]).toBe("game_added");
    expect(mocks.identify).toHaveBeenCalledTimes(1);
    expect(mocks.identify).toHaveBeenCalledWith("user-1", {
      username: "player",
      id: "user-1",
      joined_at: "2024-01-01",
    });
    expect(mocks.capture.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.identify.mock.invocationCallOrder[0],
    );
  });

  it("does not identify a user who signed out while identify was queued", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/auth");
    uiMocks.userId = "user-1";
    uiMocks.profile = { username: "player", createdAt: "2024-01-01" };
    const { rerender } = renderProvider();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    uiMocks.userId = undefined;
    uiMocks.profile = undefined;
    rerender(
      <PostHogProvider
        appName="test"
        posthogKey="test"
        posthogHost="https://example.test"
      />,
    );
    warn.mockRestore();

    window.history.replaceState({}, "", "/home");
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(mocks.identify).not.toHaveBeenCalled();
  });

  it("registers no sink without a PostHog key", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderProvider(undefined, { posthogKey: "", posthogHost: "" });
    act(() => {
      trackEvent("user_signed_up", { method: "steam" });
    });
    warn.mockRestore();
    expect(mocks.capture).not.toHaveBeenCalled();
  });

  it("does not duplicate captures on StrictMode double effects or remount", () => {
    trackEvent("checkout_started", { interval: "monthly" });
    const first = render(
      <StrictMode>
        <PostHogProvider
          appName="test"
          posthogKey="test"
          posthogHost="https://example.test"
        />
      </StrictMode>,
    );
    expect(mocks.capture).toHaveBeenCalledTimes(1);
    first.unmount();

    render(
      <StrictMode>
        <PostHogProvider
          appName="test"
          posthogKey="test"
          posthogHost="https://example.test"
        />
      </StrictMode>,
    );
    expect(mocks.capture).toHaveBeenCalledTimes(1);
  });
});
