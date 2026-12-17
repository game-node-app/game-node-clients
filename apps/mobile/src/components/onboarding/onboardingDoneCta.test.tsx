// @vitest-environment jsdom
import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { DoneStep } from "../../../../../packages/ui/src/components/onboarding/steps/DoneStep";
import { useIonRouterWrapper } from "../general/hooks/useIonRouterWrapper";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  goBack: vi.fn(),
}));

vi.mock("@ionic/react", () => ({
  useIonRouter: () => ({
    routeInfo: { pathname: "/wizard/init", search: "" },
    push: mocks.push,
    goBack: mocks.goBack,
  }),
}));

vi.mock("react-router", () => ({
  useLocation: () => ({ search: "" }),
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      key === "onboarding.done.dailyCta"
        ? `Daily #${options?.number as number}`
        : key,
  }),
  useI18nContext: () => ({ language: "en" }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/achievement/hooks/useAllObtainedAchievements",
  () => ({ useAllObtainedAchievements: () => ({ data: [] }) }),
);

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "user-1" }),
);

vi.mock(
  "../../../../../packages/ui/src/components/daily/hooks/useDailyToday",
  () => ({ useDailyToday: () => ({ data: { puzzles: [{ number: 43 }] } }) }),
);

vi.mock(
  "../../../../../packages/ui/src/components/general/avatar/UserAvatar",
  () => ({ UserAvatar: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/library/hooks/useLibrarySummary",
  () => ({ useLibrarySummary: () => ({ data: undefined }) }),
);

vi.mock(
  "../../../../../packages/ui/src/components/profile/hooks/useUserProfile",
  () => ({ useUserProfile: () => ({ data: undefined }) }),
);

vi.mock(
  "../../../../../packages/ui/src/components/onboarding/context/OnboardingProvider",
  () => ({
    useOnboarding: () => ({
      completion: null,
      profilePreview: { username: "Nina" },
      covers: [],
      isCompact: false,
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/onboarding/done/CopyableAddress",
  () => ({ CopyableAddress: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/onboarding/done/useXpCountUp",
  () => ({ useXpCountUp: (target: number | null) => target ?? 0 }),
);

vi.mock(
  "../../../../../packages/ui/src/components/onboarding/primitives/MilestoneBanner",
  () => ({ MilestoneBanner: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/onboarding/primitives/PlayerPassport",
  () => ({
    PlayerPassport: ({ footer }: { footer?: React.ReactNode }) => (
      <div>{footer}</div>
    ),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/onboarding/primitives/StickyActionBar",
  () => ({
    StickyActionBar: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/onboarding/share/ShareShelfCardModal",
  () => ({ ShareShelfCardModal: () => null }),
);

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/wizard/init");
  mocks.push.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
});

describe("onboarding done daily CTA", () => {
  it("opens the daily home through the mobile tab-aware router", async () => {
    render(
      <MantineProvider>
        <UIProvider hooks={{ useRouter: useIonRouterWrapper }}>
          <DoneStep />
        </UIProvider>
      </MantineProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Daily #43" }));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        "/home/daily",
        undefined,
        undefined,
      ),
    );
    expect(mocks.push).not.toHaveBeenCalledWith(
      "/daily",
      expect.anything(),
      expect.anything(),
    );
  });

  it("passes the relative /daily path so the web router still opens /daily", async () => {
    const push = vi.fn(async () => {});
    render(
      <MantineProvider>
        <UIProvider
          hooks={{
            useRouter: () => ({
              pathname: "/wizard/init",
              back: vi.fn(),
              push,
              query: new URLSearchParams(),
            }),
          }}
        >
          <DoneStep />
        </UIProvider>
      </MantineProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Daily #43" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/daily"));
  });
});
