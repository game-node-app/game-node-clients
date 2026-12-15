// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider, type SupportedLanguage } from "@repo/locales";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  AchievementsService,
  ConnectionsService,
  OnboardingService,
} from "@repo/wrapper/server";
import type { ComponentProps, ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeV5ContextualShortcut } from "../../../../../packages/ui/src/components/home/v5/shortcut/HomeV5ContextualShortcut";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";

const mocks = vi.hoisted(() => ({
  userId: undefined as string | undefined,
  push: vi.fn(async () => {}),
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => mocks.userId }),
);
vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
}));
vi.mock("@mantine/notifications", () => ({
  notifications: { show: vi.fn() },
}));

const router = {
  pathname: "/home",
  asPath: "/home",
  back: vi.fn(),
  push: mocks.push,
  query: new URLSearchParams(),
};

const MockLink = ({ children, ...props }: ComponentProps<"a">) => (
  <a {...props}>{children}</a>
);

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
}

function renderScreen(ui: ReactElement, language: SupportedLanguage = "pt-BR") {
  return render(
    <I18nProvider language={language}>
      <MantineProvider>
        <QueryClientProvider client={createClient()}>
          <UIProvider
            presenters={{ Link: MockLink }}
            hooks={{ useRouter: () => router }}
          >
            {ui}
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );
}

function stubBrowser() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
}

const CATALOG_ACHIEVEMENT = {
  id: "photographer",
  isHidden: false,
  name: "Fotógrafo",
  description: "Publique capturas",
  category: 0,
  criteria: null,
  metric: "reviews_written",
  icon: null,
  event: null,
  startsAt: null,
  endsAt: null,
  tiers: [],
};

function seedOnboarding(status: string, step: string) {
  return {
    status,
    step,
    focusModes: [],
    completedAt: null,
  } as never;
}

beforeEach(() => {
  mocks.userId = undefined;
  mocks.push.mockClear();
  stubBrowser();
  localStorage.clear();
  vi.spyOn(
    OnboardingService,
    "onboardingControllerFindStateV1",
  ).mockResolvedValue(seedOnboarding("completed", "done"));
  vi.spyOn(
    ConnectionsService,
    "connectionsControllerFindOwnV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    AchievementsService,
    "achievementsV2ControllerGetProgressV2",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    AchievementsService,
    "achievementsV2ControllerGetAchievementsV2",
  ).mockResolvedValue({
    data: [CATALOG_ACHIEVEMENT],
    pagination: { totalItems: 1, totalPages: 1, hasNextPage: false },
  } as never);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("HomeV5ContextualShortcut", () => {
  it("renders nothing for visitors without calling signed-in reads", async () => {
    const { container } = renderScreen(
      <HomeV5ContextualShortcut layout="web" />,
    );

    expect(
      container.querySelector('[data-slot="home-v5-contextual-shortcut"]'),
    ).toBeNull();
    expect(
      OnboardingService.onboardingControllerFindStateV1,
    ).not.toHaveBeenCalled();
    expect(
      ConnectionsService.connectionsControllerFindOwnV1,
    ).not.toHaveBeenCalled();
    expect(
      AchievementsService.achievementsV2ControllerGetProgressV2,
    ).not.toHaveBeenCalled();
  });

  it("shows the onboarding card for the step where the person stopped and opens the wizard absolutely", async () => {
    mocks.userId = "user-1";
    vi.spyOn(
      OnboardingService,
      "onboardingControllerFindStateV1",
    ).mockResolvedValue(seedOnboarding("in_progress", "identity"));

    renderScreen(<HomeV5ContextualShortcut layout="mobile" />);

    const title = await screen.findByText("Termine seu perfil");
    expect(
      screen.getByText("Faltam o avatar e o endereço"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Continue de onde parou"),
    ).not.toBeInTheDocument();

    const card = title.closest('[data-slot="home-v5-contextual-shortcut"]');
    expect(card?.getAttribute("data-kind")).toBe("onboarding");
    expect(card?.querySelector("svg")).not.toBeNull();

    fireEvent.click(card as HTMLElement);
    expect(mocks.push).toHaveBeenCalledWith("/wizard/init", {
      absolute: true,
    });
  });

  it("writes step-specific copy for other onboarding steps", async () => {
    mocks.userId = "user-1";
    vi.spyOn(
      OnboardingService,
      "onboardingControllerFindStateV1",
    ).mockResolvedValue(seedOnboarding("not_started", "stores"));

    renderScreen(<HomeV5ContextualShortcut layout="web" />);

    expect(await screen.findByText("Conecte suas lojas")).toBeInTheDocument();
    expect(
      screen.getByText("Importe seus jogos automaticamente"),
    ).toBeInTheDocument();
  });

  it("lets a dismissed onboarding fall through to the import shortcut and sums waiting games", async () => {
    mocks.userId = "user-1";
    localStorage.setItem("gn-onboarding-resume-card:user-1", "1");
    vi.spyOn(
      OnboardingService,
      "onboardingControllerFindStateV1",
    ).mockResolvedValue(seedOnboarding("skipped", "games"));
    vi.spyOn(
      ConnectionsService,
      "connectionsControllerFindOwnV1",
    ).mockResolvedValue([
      { unprocessedCount: 4 },
      { unprocessedCount: 0 },
      { unprocessedCount: 2 },
    ] as never);
    vi.spyOn(
      AchievementsService,
      "achievementsV2ControllerGetProgressV2",
    ).mockResolvedValue([
      {
        achievementId: "photographer",
        value: 23,
        nextThreshold: 25,
        tier: 0,
        obtainedTiers: [],
      },
    ] as never);

    renderScreen(<HomeV5ContextualShortcut layout="web" />);

    const link = await screen.findByRole("link", {
      name: /6 jogos esperando você/,
    });
    expect(link).toHaveAttribute("href", "/importer");
    expect(screen.queryByText("Quase lá: Fotógrafo")).toBeNull();
    expect(screen.queryByText("Termine seu perfil")).toBeNull();
  });

  it("falls back to the almost-there achievement with its metric unit", async () => {
    mocks.userId = "user-1";
    vi.spyOn(
      AchievementsService,
      "achievementsV2ControllerGetProgressV2",
    ).mockResolvedValue([
      {
        achievementId: "photographer",
        value: 23,
        nextThreshold: 25,
        tier: 0,
        obtainedTiers: [],
      },
    ] as never);

    renderScreen(<HomeV5ContextualShortcut layout="web" />);

    const title = await screen.findByText("Quase lá: Fotógrafo");
    expect(screen.getByText("23 de 25 reviews")).toBeInTheDocument();

    const link = title.closest('[data-slot="home-v5-contextual-shortcut"]');
    expect(link?.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/achievements/user-1");
  });

  it("renders nothing when no shortcut qualifies", async () => {
    mocks.userId = "user-1";
    vi.spyOn(
      AchievementsService,
      "achievementsV2ControllerGetProgressV2",
    ).mockResolvedValue([
      {
        achievementId: "photographer",
        value: 8,
        nextThreshold: 10,
        tier: 0,
        obtainedTiers: [],
      },
    ] as never);

    const { container } = renderScreen(
      <HomeV5ContextualShortcut layout="web" />,
    );

    await waitFor(() =>
      expect(
        AchievementsService.achievementsV2ControllerGetProgressV2,
      ).toHaveBeenCalled(),
    );
    await waitFor(() =>
      expect(
        container.querySelector('[data-slot="home-v5-contextual-shortcut"]'),
      ).toBeNull(),
    );
  });
});
