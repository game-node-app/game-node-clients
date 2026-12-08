// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  GameAchievementGroupDto,
  GameAchievementService,
} from "@repo/wrapper/server";
import { GameInfoAchievementsScreen } from "../../../../../packages/ui/src/components/game/info/achievement/GameInfoAchievementsScreen";

const session: {
  userId: string | undefined;
  connections: { type: string }[];
} = { userId: "owner", connections: [] };

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, args?: Record<string, unknown>) => {
      switch (key) {
        case "game.page.achievements.obtainedOfTotal":
          return `${args?.obtained} de ${args?.total}`;
        case "game.page.achievements.totalCount":
          return `${args?.count} conquistas`;
        case "game.page.achievements.gamerscore":
          return `Gamerscore ${args?.obtained} de ${args?.total}`;
        case "game.page.achievements.ownedByPlayers":
          return `${args?.percent}% dos jogadores`;
        case "game.achievement.obtainedAt":
          return `Obtida em ${args?.date}`;
        default:
          return key;
      }
    },
    i18n: { language: "en", resolvedLanguage: "en" },
  }),
}));
vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => session.userId }),
);
vi.mock(
  "../../../../../packages/ui/src/components/connections/hooks/useOwnUserConnections",
  () => ({
    useOwnUserConnections: () => ({
      data: session.connections,
      isPending: false,
    }),
  }),
);

function achievement(
  source: GameAchievementGroupDto.source,
  externalId: string,
  name: string,
  extra: Record<string, unknown> = {},
) {
  return {
    source,
    externalId,
    externalGameId: 42,
    gameId: 7,
    name,
    description: `${name} description`,
    iconUrl: `https://example.test/${externalId}.png`,
    platformIds: [6],
    ...extra,
  };
}

const steamGroup: GameAchievementGroupDto = {
  source: GameAchievementGroupDto.source._1,
  sourceName: "Steam",
  sourceAbbreviatedName: "Steam",
  iconName: "steam",
  achievements: [
    achievement(
      GameAchievementGroupDto.source._1,
      "steam-1",
      "The Good Doctor",
      {
        steamDetails: { globalPercentage: 72.4 },
      },
    ),
    achievement(GameAchievementGroupDto.source._1, "steam-2", "Clean Hands", {
      steamDetails: { globalPercentage: 6.1 },
    }),
  ],
};

const psnGroup: GameAchievementGroupDto = {
  source: GameAchievementGroupDto.source._36,
  sourceName: "Playstation Store",
  sourceAbbreviatedName: "PSN",
  iconName: "psn",
  achievements: [
    achievement(
      GameAchievementGroupDto.source._36,
      "psn-1",
      "Platinum Trophy",
      {
        psnDetails: { trophyType: "platinum", trophyIcon: "psn_platinum" },
      },
    ),
    achievement(GameAchievementGroupDto.source._36, "psn-2", "Gold Trophy", {
      psnDetails: { trophyType: "gold", trophyIcon: "psn_gold" },
    }),
    achievement(GameAchievementGroupDto.source._36, "psn-3", "Silver Trophy", {
      psnDetails: { trophyType: "silver", trophyIcon: "psn_silver" },
    }),
    achievement(GameAchievementGroupDto.source._36, "psn-4", "Bronze Trophy", {
      psnDetails: { trophyType: "bronze", trophyIcon: "psn_bronze" },
    }),
  ],
};

const xboxGroup: GameAchievementGroupDto = {
  source: GameAchievementGroupDto.source._11,
  sourceName: "Microsoft Store",
  sourceAbbreviatedName: "Xbox",
  iconName: "xbox",
  achievements: [
    achievement(GameAchievementGroupDto.source._11, "xbox-1", "First Steps", {
      xboxDetails: { gamerScore: 100 },
    }),
    achievement(GameAchievementGroupDto.source._11, "xbox-2", "Speedrun", {
      xboxDetails: { gamerScore: 50 },
    }),
  ],
};

const obtained = [
  {
    isObtained: true,
    obtainedAt: "2025-03-02T10:00:00.000Z",
    externalGameId: 42,
    externalId: "steam-1",
    gameId: 7,
    source: 1,
  },
  {
    isObtained: true,
    obtainedAt: "2025-03-10T10:00:00.000Z",
    externalGameId: 42,
    externalId: "psn-2",
    gameId: 7,
    source: 36,
  },
  {
    isObtained: true,
    obtainedAt: "2025-03-11T10:00:00.000Z",
    externalGameId: 42,
    externalId: "psn-4",
    gameId: 7,
    source: 36,
  },
  {
    isObtained: true,
    obtainedAt: "2025-03-12T10:00:00.000Z",
    externalGameId: 42,
    externalId: "xbox-1",
    gameId: 7,
    source: 11,
  },
];

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>
      <MantineProvider>{children}</MantineProvider>
    </QueryClientProvider>
  );
  const utils = render(<GameInfoAchievementsScreen gameId={7} />, { wrapper });
  return { ...utils, client };
}

function progressPanel(container: HTMLElement) {
  return container.querySelector(
    '[data-slot="game-achievement-progress"]',
  ) as HTMLElement;
}

function storeRow(container: HTMLElement, source: number) {
  return container.querySelector(
    `[data-slot="game-achievement-store-progress"][data-source="${source}"]`,
  ) as HTMLElement;
}

beforeEach(() => {
  session.userId = "owner";
  session.connections = [{ type: "steam" }, { type: "psn" }, { type: "xbox" }];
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
  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllByGameIdV2",
  ).mockResolvedValue([steamGroup, psnGroup, xboxGroup]);
  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllObtainedByUserIdAndGameIdV2",
  ).mockResolvedValue(obtained);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("game achievements screen", () => {
  it("starts on the first store and switches stores from the pills", async () => {
    const { container } = setup();

    expect(await screen.findByText("The Good Doctor")).toBeTruthy();
    expect(within(progressPanel(container)).getByText("1 de 2")).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Steam" })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "PlayStation" }));

    expect(await screen.findByText("Platinum Trophy")).toBeTruthy();
    expect(screen.queryByText("The Good Doctor")).toBeNull();
    expect(within(progressPanel(container)).getByText("2 de 4")).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "PlayStation" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(storeRow(container, 36)).toBeTruthy();
  });

  it("filters the selected store's achievements", async () => {
    setup();
    await screen.findByText("Clean Hands");

    fireEvent.click(
      screen.getByRole("button", {
        name: /game\.page\.achievements\.filters\.obtained/,
      }),
    );
    expect(screen.getByText("The Good Doctor")).toBeTruthy();
    expect(screen.queryByText("Clean Hands")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", {
        name: /game\.page\.achievements\.filters\.locked/,
      }),
    );
    expect(screen.queryByText("The Good Doctor")).toBeNull();
    expect(screen.getByText("Clean Hands")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: /game\.page\.achievements\.filters\.all/,
      }),
    );
    expect(screen.getByText("The Good Doctor")).toBeTruthy();
    expect(screen.getByText("Clean Hands")).toBeTruthy();
  });

  it("lists every store in the platform progress panel", async () => {
    const { container } = setup();
    await screen.findByText("The Good Doctor");

    const rows = container.querySelectorAll(
      '[data-slot="game-achievement-store-progress"]',
    );
    expect(rows).toHaveLength(3);

    const psnRow = storeRow(container, 36);
    expect(within(psnRow).getByText("PlayStation")).toBeTruthy();
    expect(within(psnRow).getByText("2 de 4")).toBeTruthy();
    const trophies = Array.from(
      psnRow.querySelectorAll('[data-slot="game-achievement-trophy"]'),
    ).map((element) => element.getAttribute("data-trophy"));
    expect(trophies).toEqual(["platinum", "gold", "silver", "bronze"]);

    const xboxRow = storeRow(container, 11);
    expect(within(xboxRow).getByText("Gamerscore 100 de 150")).toBeTruthy();

    const steamRow = storeRow(container, 1);
    expect(within(steamRow).getByText("1 de 2")).toBeTruthy();
  });

  it("shows the total count and hides personal progress when signed out", async () => {
    session.userId = undefined;
    session.connections = [];
    const { container } = setup();

    expect(
      await screen.findByText("game.page.achievements.availableOn"),
    ).toBeTruthy();
    expect(
      within(progressPanel(container)).getByText("2 conquistas"),
    ).toBeTruthy();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.queryByText(/Obtida em/)).toBeNull();
    // The panel keeps the public catalogue totals, without progress bars.
    expect(storeRow(container, 1)).toBeTruthy();
    expect(storeRow(container, 1).getAttribute("data-linked")).toBeNull();
    // Catalogue and rarity are still public.
    expect(screen.getByText("The Good Doctor")).toBeTruthy();
    expect(screen.getByText("72.4% dos jogadores")).toBeTruthy();
  });

  it("hides the personal progress of stores without a connection", async () => {
    session.connections = [{ type: "steam" }];
    vi.mocked(
      GameAchievementService.gameAchievementV2ControllerFindAllObtainedByUserIdAndGameIdV2,
    ).mockResolvedValue(obtained.filter((item) => item.source !== 11));
    const { container } = setup();
    await screen.findByText("The Good Doctor");

    fireEvent.click(screen.getByRole("button", { name: "Xbox" }));

    expect(
      await screen.findByText("game.page.achievements.availableOn"),
    ).toBeTruthy();
    expect(
      within(progressPanel(container)).getByText("2 conquistas"),
    ).toBeTruthy();
    expect(within(progressPanel(container)).queryByText("1 de 2")).toBeNull();
    // The panel only lists stores whose progress is known.
    expect(storeRow(container, 11)).toBeNull();
    expect(storeRow(container, 1)).toBeTruthy();
  });
});
