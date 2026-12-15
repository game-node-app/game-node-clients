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
  within,
} from "@testing-library/react";
import {
  CollectionsEntriesService,
  GuildAccessResponseDto,
  GuildService,
  type GuildContractDto,
  type GuildOverviewResponseDto,
  type LibrarySummaryResponseDto,
} from "@repo/wrapper/server";
import type { ComponentProps, ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import guildClasses from "../../../../../packages/ui/src/components/guild/guild.module.css";
import { HomeV5Guild } from "../../../../../packages/ui/src/components/home/v5/guild/HomeV5Guild";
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

const PUBLIC_ACCESS = {
  mode: GuildAccessResponseDto.mode.PUBLIC,
  hasAccess: false,
} as GuildAccessResponseDto;

const SUPPORTERS_ACCESS = {
  mode: GuildAccessResponseDto.mode.SUPPORTERS,
  hasAccess: true,
} as GuildAccessResponseDto;

const SUPPORTERS_DENIED = {
  mode: GuildAccessResponseDto.mode.SUPPORTERS,
  hasAccess: false,
} as GuildAccessResponseDto;

function makeOverview(
  overrides: Partial<GuildOverviewResponseDto> = {},
): GuildOverviewResponseDto {
  return {
    license: {}, // unused by the card
    activeContracts: [],
    yearGoal: null,
    counts: { boardCount: 0, acceptedCount: 0, completedCount: 0 },
    weekStart: "2026-12-14",
    nextRefreshAt: "2026-12-21T03:00:00.000Z",
    lina: {
      trigger: "default",
      pose: "neutral",
      context: {},
      hasUnseenBoard: false,
    },
    passport: {},
    activeChain: null,
    activeBountiesCount: 0,
    ...overrides,
  } as unknown as GuildOverviewResponseDto;
}

function makeContract(
  overrides: Record<string, unknown> = {},
): GuildContractDto {
  return {
    id: "contract-1",
    boardEntryId: "board-1",
    eventId: null,
    category: "library",
    templateKey: "field_vigil",
    rank: "B",
    xpReward: 120,
    sealsReward: 0,
    objectiveType: "log_playtime",
    criteria: {},
    bonusObjective: null,
    bonusCompleted: false,
    extendedCount: 0,
    chainProgressId: null,
    targetGameId: null,
    targetGame: null,
    progressCurrent: 168,
    progressTarget: 240,
    status: "active",
    playtimeProgress: null,
    reward: null,
    event: null,
    claimPayload: null,
    acceptedAt: "2026-12-14T12:00:00.000Z",
    readyAt: null,
    claimedAt: null,
    expiresAt: null,
    createdAt: "2026-12-14T12:00:00.000Z",
    updatedAt: "2026-12-14T12:00:00.000Z",
    ...overrides,
  } as GuildContractDto;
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

function linaPose(container: HTMLElement): string | null {
  return (
    container.querySelector("[data-pose]")?.getAttribute("data-pose") ?? null
  );
}

beforeEach(() => {
  mocks.userId = undefined;
  mocks.push.mockClear();
  stubBrowser();
  vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue(
    PUBLIC_ACCESS,
  );
  vi.spyOn(GuildService, "guildControllerGetOverviewV1").mockResolvedValue(
    makeOverview(),
  );
  vi.spyOn(GuildService, "guildControllerClaimContractV1").mockResolvedValue(
    {} as never,
  );
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 10 } as LibrarySummaryResponseDto);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("HomeV5Guild", () => {
  it("renders the visitor card with fixed translations and never reads the overview for guests", async () => {
    renderScreen(<HomeV5Guild layout="web" />);

    const card = await screen.findByRole("region", {
      name: "Guilda dos Aventureiros",
    });

    expect(card).toHaveAttribute("data-gn-artwork");
    expect(card).toHaveAttribute("data-state", "visitor");
    expect(screen.getByText("Guilda dos Aventureiros")).toBeInTheDocument();
    expect(screen.getByText("Vigília de Campo")).toBeInTheDocument();
    expect(screen.getByText("+120 XP")).toBeInTheDocument();
    expect(screen.getByText("Crítica Rápida")).toBeInTheDocument();
    expect(screen.getByText("+80 XP")).toBeInTheDocument();
    expect(screen.getByText("Jogue 4 horas nesta semana.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Conhecer a Guilda ▸" }),
    ).toHaveAttribute("href", "/guild");
    expect(screen.queryAllByRole("progressbar")).toHaveLength(0);

    const lina = screen.getByAltText("Lina");
    expect(lina).toHaveAttribute("width", "48");
    expect(lina).toHaveAttribute("height", "51");
    const poseRoot = card.querySelector('[data-pose="neutral"]');
    expect(poseRoot?.className).toContain(guildClasses.animBreatheSmall);
    expect(GuildService.guildControllerGetOverviewV1).not.toHaveBeenCalled();
  });

  it("hides the visitor card during the supporters phase", async () => {
    vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue(
      SUPPORTERS_DENIED,
    );

    renderScreen(<HomeV5Guild layout="web" />);

    await waitFor(() =>
      expect(GuildService.guildControllerGetAccessV1).toHaveBeenCalled(),
    );
    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Guilda dos Aventureiros" }),
      ).toBeNull();
    });
    expect(GuildService.guildControllerGetOverviewV1).not.toHaveBeenCalled();
  });

  it("shows the first visit with the first-shelf achievement bar and happy Lina", async () => {
    mocks.userId = "user-1";
    vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue(
      SUPPORTERS_ACCESS,
    );
    vi.spyOn(
      CollectionsEntriesService,
      "librarySummaryControllerFindSummaryV1",
    ).mockResolvedValue({ total: 2 } as LibrarySummaryResponseDto);

    const { container } = renderScreen(<HomeV5Guild layout="web" />);

    const card = await screen.findByRole("region", {
      name: "Guilda dos Aventureiros",
    });
    expect(card).toHaveAttribute("data-state", "firstVisit");
    expect(screen.getByText("Primeira estante")).toBeInTheDocument();
    expect(
      screen.getByText("Adicione 5 jogos à sua estante."),
    ).toBeInTheDocument();
    expect(screen.getByText("2 / 5")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", {
        name: "Progresso da Primeira estante",
      }),
    ).toHaveAttribute("aria-valuenow", "4");
    expect(
      screen.getByRole("link", { name: "Conhecer a Guilda ▸" }),
    ).toHaveAttribute("href", "/guild");
    expect(linaPose(container)).toBe("happy");
    expect(GuildService.guildControllerGetOverviewV1).not.toHaveBeenCalled();
  });

  it("shows ready orders first with the stamp and the Entregar claim action", async () => {
    mocks.userId = "user-1";
    vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue(
      SUPPORTERS_ACCESS,
    );
    vi.spyOn(GuildService, "guildControllerGetOverviewV1").mockResolvedValue(
      makeOverview({
        activeContracts: [
          makeContract({
            id: "active-1",
            templateKey: "field_vigil",
            status: "active",
            progressCurrent: 168,
            progressTarget: 240,
            xpReward: 120,
          }),
          makeContract({
            id: "ready-1",
            templateKey: "quick_take",
            objectiveType: "write_review",
            status: "ready_to_claim",
            progressCurrent: 1,
            progressTarget: 1,
            xpReward: 80,
            readyAt: "2026-12-14T12:00:00.000Z",
          }),
        ],
        lina: {
          trigger: "contract_ready_to_claim",
          pose: "happy",
          context: {},
          hasUnseenBoard: false,
        },
      } as unknown as GuildOverviewResponseDto),
    );

    const { container } = renderScreen(<HomeV5Guild layout="web" />);

    const card = await screen.findByRole("region", {
      name: "Guilda dos Aventureiros",
    });
    expect(card).toHaveAttribute("data-state", "ready");
    expect(linaPose(container)).toBe("happy");
    expect(screen.getByText("PRONTO")).toBeInTheDocument();

    const readyOrder = screen
      .getByText("Crítica Rápida")
      .closest("[data-contract-ready]") as HTMLElement;
    expect(readyOrder).toHaveAttribute("data-contract-ready", "true");
    expect(within(readyOrder).getByText("+80 XP")).toBeInTheDocument();

    expect(screen.getByText("Vigília de Campo")).toBeInTheDocument();
    expect(screen.getByText("Jogue 4 horas nesta semana.")).toBeInTheDocument();
    expect(screen.getByText("+120 XP")).toBeInTheDocument();
    expect(screen.getByText("2,8 / 4 h")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "7",
    );
    expect(
      screen.getByRole("link", { name: "Abrir a Taverna ▸" }),
    ).toHaveAttribute("href", "/guild");

    fireEvent.click(
      within(readyOrder).getByRole("button", { name: "Entregar" }),
    );
    await waitFor(() =>
      expect(GuildService.guildControllerClaimContractV1).toHaveBeenCalledWith(
        "ready-1",
      ),
    );
  });

  it("shows at most two active contracts with their bars", async () => {
    mocks.userId = "user-1";
    vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue(
      SUPPORTERS_ACCESS,
    );
    vi.spyOn(GuildService, "guildControllerGetOverviewV1").mockResolvedValue(
      makeOverview({
        activeContracts: [
          makeContract({ id: "a-1", templateKey: "field_vigil" }),
          makeContract({
            id: "a-2",
            templateKey: "quick_take",
            objectiveType: "write_review",
            progressCurrent: 0,
            progressTarget: 1,
            xpReward: 80,
          }),
          makeContract({ id: "a-3", templateKey: "forgotten_relic" }),
        ],
      }),
    );

    renderScreen(<HomeV5Guild layout="web" />);

    const card = await screen.findByRole("region", {
      name: "Guilda dos Aventureiros",
    });
    expect(card).toHaveAttribute("data-state", "active");
    expect(card.querySelectorAll("[data-contract-id]")).toHaveLength(2);
    expect(screen.queryByText("PRONTO")).toBeNull();
    expect(screen.getByText("0 / 1")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir a Taverna ▸" }),
    ).toHaveAttribute("href", "/guild");
  });

  it("shows the refreshed board parchment when there is no contract", async () => {
    mocks.userId = "user-1";
    vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue(
      SUPPORTERS_ACCESS,
    );

    const { container } = renderScreen(<HomeV5Guild layout="mobile" />);

    const card = await screen.findByRole("region", {
      name: "Guilda dos Aventureiros",
    });
    expect(card).toHaveAttribute("data-state", "none");
    expect(linaPose(container)).toBe("neutral");
    expect(screen.getByText("Quadro atualizado")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Tem pedidos novos esta semana. Escolha um para começar.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver os pedidos ▸" }),
    ).toHaveAttribute("href", "/guild");
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("hides signed-in users without Guild access", async () => {
    mocks.userId = "user-1";
    vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue(
      SUPPORTERS_DENIED,
    );

    renderScreen(<HomeV5Guild layout="web" />);

    await waitFor(() =>
      expect(GuildService.guildControllerGetAccessV1).toHaveBeenCalled(),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("region", { name: "Guilda dos Aventureiros" }),
      ).toBeNull(),
    );
    expect(GuildService.guildControllerGetOverviewV1).not.toHaveBeenCalled();
  });
});
