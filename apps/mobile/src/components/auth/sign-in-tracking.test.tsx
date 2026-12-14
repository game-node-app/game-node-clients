// @vitest-environment jsdom
import React, { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { SignInScreen } from "../../../../../packages/ui/src/components/auth/sign-in/SignInScreen";
import {
  PENDING_SIGN_IN_STORAGE_KEY,
  PENDING_SIGN_IN_TTL_MS,
  rememberPendingSignIn,
  takePendingSignIn,
} from "../../../../../packages/ui/src/components/auth/pendingSignIn";
import { useTrackSignIn } from "../../../../../packages/ui/src/components/auth/hooks/useTrackSignIn";
import {
  setAnalyticsSink,
  type AnalyticsEventMap,
} from "../../../../../packages/ui/src/util/analytics";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { renderMcp, setupDom } from "../mcp/testUtils";

const mocks = vi.hoisted(() => ({
  session: null as unknown,
  isPending: false,
  push: vi.fn(),
  social: vi.fn(),
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: {
    useSession: () => ({ data: mocks.session, isPending: mocks.isPending }),
    signIn: { social: mocks.social },
  },
}));
vi.mock(
  "../../../../../packages/ui/src/components/general/GameNodeLogo",
  () => ({ GameNodeLogo: () => null }),
);

type TrackedEvent = {
  name: keyof AnalyticsEventMap;
  properties: unknown;
};

let events: TrackedEvent[] = [];

function sessionWith({
  id = "session-1",
  userCreatedAt,
  sessionCreatedAt,
}: {
  id?: string;
  userCreatedAt: unknown;
  sessionCreatedAt: unknown;
}) {
  return {
    session: { id, createdAt: sessionCreatedAt },
    user: { id: "user-1", createdAt: userCreatedAt },
  };
}

function TrackSignIn() {
  useTrackSignIn();
  return null;
}

function renderTracking(session: unknown, isPending = false) {
  mocks.session = session;
  mocks.isPending = isPending;
  return render(<TrackSignIn />);
}

function storedPending() {
  return window.localStorage.getItem(PENDING_SIGN_IN_STORAGE_KEY);
}

beforeEach(() => {
  setupDom();
  vi.clearAllMocks();
  window.localStorage.clear();
  mocks.session = null;
  mocks.isPending = false;
  mocks.social.mockResolvedValue({ error: null });
  events = [];
  setAnalyticsSink((name, properties) => {
    events.push({ name, properties });
  });
});

afterEach(() => {
  cleanup();
  setAnalyticsSink(null);
  window.localStorage.clear();
});

describe("pending sign-in record", () => {
  it("stores the provider when a sign-in button is pressed", async () => {
    renderMcp(
      <UIProvider
        hooks={{
          useRouter: () => ({
            pathname: "/auth",
            query: new URLSearchParams(),
            push: mocks.push,
            back: vi.fn(),
          }),
        }}
      >
        <SignInScreen />
      </UIProvider>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /continue with discord/i }),
    );

    await waitFor(() => expect(mocks.social).toHaveBeenCalledTimes(1));
    const stored = JSON.parse(storedPending() ?? "null");
    expect(stored).toEqual({
      method: "discord",
      startedAt: expect.any(Number),
    });
  });

  it("takes and removes a valid record", () => {
    const startedAt = Date.now() - 1000;
    rememberPendingSignIn("google", startedAt);

    expect(takePendingSignIn()).toEqual({ method: "google", startedAt });
    expect(storedPending()).toBeNull();
    expect(takePendingSignIn()).toBeNull();
  });

  it("clears expired, malformed and unknown-provider records", () => {
    const invalid = [
      JSON.stringify({
        method: "google",
        startedAt: Date.now() - PENDING_SIGN_IN_TTL_MS - 1,
      }),
      JSON.stringify({ method: "steam", startedAt: Date.now() }),
      JSON.stringify({ method: "google", startedAt: "yesterday" }),
      "{not-json",
      "",
    ];
    for (const raw of invalid) {
      window.localStorage.setItem(PENDING_SIGN_IN_STORAGE_KEY, raw);
      expect(takePendingSignIn()).toBeNull();
      expect(storedPending()).toBeNull();
    }
  });
});

describe("useTrackSignIn", () => {
  it("emits signed_up for a new account", () => {
    rememberPendingSignIn("google");
    renderTracking(
      sessionWith({
        userCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
        sessionCreatedAt: new Date("2026-01-01T10:00:30.000Z"),
      }),
    );

    expect(events).toEqual([
      { name: "user_signed_up", properties: { method: "google" } },
    ]);
  });

  it("emits signed_in for an existing account", () => {
    rememberPendingSignIn("discord");
    renderTracking(
      sessionWith({
        userCreatedAt: new Date("2025-06-01T10:00:00.000Z"),
        sessionCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
      }),
    );

    expect(events).toEqual([
      { name: "user_signed_in", properties: { method: "discord" } },
    ]);
  });

  it("emits nothing without a pending record", () => {
    renderTracking(
      sessionWith({
        userCreatedAt: new Date("2025-06-01T10:00:00.000Z"),
        sessionCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
      }),
    );

    expect(events).toEqual([]);
  });

  it("ignores and clears an expired record", () => {
    window.localStorage.setItem(
      PENDING_SIGN_IN_STORAGE_KEY,
      JSON.stringify({
        method: "google",
        startedAt: Date.now() - PENDING_SIGN_IN_TTL_MS - 1,
      }),
    );
    renderTracking(
      sessionWith({
        userCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
        sessionCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
      }),
    );

    expect(events).toEqual([]);
    expect(storedPending()).toBeNull();
  });

  it.each(["not-json", JSON.stringify({ method: "steam" }), ""])(
    "ignores and clears the malformed record %j",
    (raw) => {
      window.localStorage.setItem(PENDING_SIGN_IN_STORAGE_KEY, raw);
      renderTracking(
        sessionWith({
          userCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
          sessionCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
        }),
      );

      expect(events).toEqual([]);
      expect(storedPending()).toBeNull();
    },
  );

  it.each([
    ["Date", (iso: string) => new Date(iso)],
    ["string", (iso: string) => iso],
  ])("reads %s server timestamps", (_label, toTimestamp) => {
    rememberPendingSignIn("twitter");
    const first = renderTracking(
      sessionWith({
        id: "new-session",
        userCreatedAt: toTimestamp("2026-01-01T10:00:00.000Z"),
        sessionCreatedAt: toTimestamp("2026-01-01T10:00:10.000Z"),
      }),
    );
    expect(events).toEqual([
      { name: "user_signed_up", properties: { method: "twitter" } },
    ]);
    first.unmount();

    events = [];
    rememberPendingSignIn("twitter");
    renderTracking(
      sessionWith({
        id: "existing-session",
        userCreatedAt: toTimestamp("2024-01-01T10:00:00.000Z"),
        sessionCreatedAt: toTimestamp("2026-01-01T10:00:10.000Z"),
      }),
    );
    expect(events).toEqual([
      { name: "user_signed_in", properties: { method: "twitter" } },
    ]);
  });

  it("emits signed_in when a server timestamp is invalid", () => {
    rememberPendingSignIn("google");
    renderTracking(
      sessionWith({
        userCreatedAt: "not-a-date",
        sessionCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
      }),
    );

    expect(events).toEqual([
      { name: "user_signed_in", properties: { method: "google" } },
    ]);
  });

  it("does not duplicate on rerender, remount or StrictMode", () => {
    rememberPendingSignIn("google");
    const session = sessionWith({
      userCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
      sessionCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
    });
    mocks.session = session;
    const view = render(
      <StrictMode>
        <TrackSignIn />
      </StrictMode>,
    );
    expect(events).toHaveLength(1);

    view.rerender(
      <StrictMode>
        <TrackSignIn />
      </StrictMode>,
    );
    expect(events).toHaveLength(1);
    view.unmount();

    render(
      <StrictMode>
        <TrackSignIn />
      </StrictMode>,
    );
    expect(events).toHaveLength(1);
  });

  it("does not let the same session id consume a new record", () => {
    const existing = sessionWith({
      id: "old-session",
      userCreatedAt: new Date("2024-01-01T10:00:00.000Z"),
      sessionCreatedAt: new Date("2026-01-01T10:00:00.000Z"),
    });
    const view = renderTracking(existing);
    expect(events).toEqual([]);

    rememberPendingSignIn("google");
    view.rerender(<TrackSignIn />);
    expect(events).toEqual([]);
    expect(storedPending()).not.toBeNull();

    mocks.session = sessionWith({
      id: "new-session",
      userCreatedAt: new Date("2024-01-01T10:00:00.000Z"),
      sessionCreatedAt: new Date("2026-01-01T10:05:00.000Z"),
    });
    view.rerender(<TrackSignIn />);
    expect(events).toEqual([
      { name: "user_signed_in", properties: { method: "google" } },
    ]);
    expect(storedPending()).toBeNull();
  });
});
