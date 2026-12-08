// @vitest-environment jsdom
import React from "react";
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@repo/locales";
import {
  CollectionEntry,
  CollectionsEntriesService,
  Game,
  GameAchievementGroupDto,
  GameAchievementService,
  GameRelatedGamesResponseDto,
  GameRepositoryService,
  PlaytimeService,
  PlaytimeTtbService,
  ReviewsService,
  UserPlaytime,
} from "@repo/wrapper/server";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";
import { GameInfoOverviewScreen } from "../../../../../packages/ui/src/components/game/info/overview/GameInfoOverviewScreen";
import { GameInfoTabValue } from "../../../../../packages/ui/src/components/game/info/GameInfoTabs";
import { setupDom } from "../mcp/testUtils";

const session = vi.hoisted(() => ({
  user: { id: "viewer" } as { id: string } | null,
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: {
    useSession: () => ({
      data: session.user ? { user: session.user } : null,
      isPending: false,
    }),
  },
}));

const game = {
  id: 42,
  name: "Dishonored 2",
  source: Game.source.MYSQL,
  summary:
    "Dishonored 2 is a first-person action game and the sequel to Dishonored.",
  firstReleaseDate: "2016-11-11T00:00:00.000Z",
  cover: {
    url: "//images.igdb.com/igdb/image/upload/t_cover_big/co42.jpg",
  },
  screenshots: Array.from({ length: 4 }, (_, index) => ({
    url: `//images.igdb.com/igdb/image/upload/t_screenshot_big/sc${index}.jpg`,
  })),
  platforms: [
    { id: 1, name: "PC (Microsoft Windows)", abbreviation: "PC" },
    { id: 2, name: "PlayStation 4", abbreviation: "PS4" },
    { id: 3, name: "Xbox One", abbreviation: "XONE" },
  ],
  involvedCompanies: [
    {
      developer: true,
      publisher: false,
      company: { name: "Arkane Studios" },
    },
    {
      developer: false,
      publisher: true,
      company: { name: "Bethesda Softworks" },
    },
  ],
  genres: [],
  artworks: [],
} as unknown as Game;

const relatedGames = {
  similarGames: [
    {
      id: 100,
      name: "Elden Ring",
      cover: {
        url: "//images.igdb.com/igdb/image/upload/t_cover_big/co100.jpg",
      },
    },
  ],
  dlcs: [],
  dlcOf: [],
  expansions: [],
  expansionOf: [],
  expandedGames: [],
  expandedGameOf: [],
  remakes: [],
  remakeOf: [],
  remasters: [],
  remasterOf: [],
} as unknown as GameRelatedGamesResponseDto;

const ownEntry = {
  id: "entry-1",
  gameId: game.id,
  libraryUserId: "viewer",
  isFavorite: false,
  status: CollectionEntry.status.PLAYING,
  visibility: CollectionEntry.visibility.PUBLIC,
  collections: [],
  ownedPlatforms: [],
} as unknown as CollectionEntry;

const playtime = [
  {
    id: 1,
    gameId: game.id,
    profileUserId: "viewer",
    source: UserPlaytime.source.STEAM,
    totalPlaytimeSeconds: 20 * 3600,
    recentPlaytimeSeconds: 4 * 3600,
    lastPlayedDate: "2024-11-12T12:00:00.000Z",
    firstPlayedDate: "2024-01-01T00:00:00.000Z",
    platformId: 1,
    platform: { id: 1, name: "PC (Microsoft Windows)", abbreviation: "PC" },
  },
] as unknown as UserPlaytime[];

const achievementGroup = {
  source: GameAchievementGroupDto.source._1,
  sourceName: "Steam",
  sourceAbbreviatedName: "Steam",
  iconName: "steam",
  achievements: [
    {
      name: "Clean Hands",
      description: "Complete the game without killing anyone.",
      externalId: "ach-1",
      source: GameAchievementGroupDto.source._1,
      externalGameId: 42,
      gameId: game.id,
      iconUrl: "https://cdn.example.com/achievement-1.jpg",
      platformIds: [1],
      steamDetails: { globalPercentage: 9.8 },
    },
    {
      name: "Ghost",
      description: "Complete the game without being detected.",
      externalId: "ach-2",
      source: GameAchievementGroupDto.source._1,
      externalGameId: 42,
      gameId: game.id,
      iconUrl: "https://cdn.example.com/achievement-2.jpg",
      platformIds: [1],
      steamDetails: { globalPercentage: 14.2 },
    },
  ],
} as unknown as GameAchievementGroupDto;

function mockGameOverviewServices() {
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindOneByIdV1",
  ).mockResolvedValue(game);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetRelatedGamesV1",
  ).mockResolvedValue(relatedGames);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetIconNamesForPlatformAbbreviationsV1",
  ).mockResolvedValue(["windows", "ps4", "xone"]);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetExternalStoresForGameIdV1",
  ).mockResolvedValue([
    {
      id: 1,
      storeName: "Steam",
      icon: "steam",
      url: "https://store.steampowered.com/app/1",
    },
  ] as never);
  vi.spyOn(
    ReviewsService,
    "reviewsControllerGetScoreForGameIdV1",
  ).mockResolvedValue({
    median: 4.5,
    distribution: { "1": 4, "2": 6, "3": 18, "4": 38, "5": 62, total: 128 },
  });
  vi.spyOn(
    ReviewsService,
    "reviewsControllerFindOneByUserIdAndGameIdV1",
  ).mockResolvedValue(null as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockResolvedValue(ownEntry);
  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllByGameIdV2",
  ).mockResolvedValue([achievementGroup]);
  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllObtainedByUserIdAndGameIdV2",
  ).mockResolvedValue([
    {
      externalId: "ach-1",
      source: GameAchievementGroupDto.source._1,
      isObtained: true,
      obtainedAt: "2024-01-02T00:00:00.000Z",
      gameId: game.id,
      externalGameId: 42,
    },
  ]);
  vi.spyOn(
    PlaytimeService,
    "playtimeControllerFindAllByUserIdAndGameIdV1",
  ).mockResolvedValue(playtime);
  vi.spyOn(
    PlaytimeTtbService,
    "timeToBeatControllerFindOneForGameIdV1",
  ).mockResolvedValue({
    id: 1,
    gameId: game.id,
    main: 46 * 3600,
    mainPlusSides: 96 * 3600,
    completionist: 179 * 3600,
    submitCount: 13,
  } as never);
}

const LinkPresenter = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>
    {children as ReactNode}
  </a>
);

function renderOverviewScreen(
  props: Partial<React.ComponentProps<typeof GameInfoOverviewScreen>> = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  return render(
    <I18nProvider language="en">
      <MantineProvider>
        <QueryClientProvider client={client}>
          <UIProvider
            hooks={{
              useRouter: () => ({
                pathname: "/game/42",
                back: vi.fn(),
                push: async () => {},
                query: new URLSearchParams(),
              }),
            }}
            presenters={{ Link: LinkPresenter }}
          >
            <GameInfoOverviewScreen gameId={42} {...props} />
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );
}

beforeEach(() => {
  session.user = { id: "viewer" };
  setupDom();
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "https://cdn.example.com",
    serverUrl: "https://api.example.com",
    searchUrl: "https://search.example.com",
  });
  mockGameOverviewServices();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const MOBILE_SECTION_ORDER = [
  "overview-summary",
  "overview-screenshots",
  "overview-time-to-beat",
  "overview-details",
  "overview-rating",
  "overview-progress",
  "overview-playtime",
  "overview-achievements",
  "overview-similar-games",
];

/** Reads the `order-N` utility that decides the mobile flex order. */
function mobileOrderOf(slot: string) {
  const element = document.querySelector(`[data-slot="${slot}"]`);
  const match = element?.className.match(/(?:^|\s)order-(\d+)(?:\s|$)/);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
}

describe("game overview tab", () => {
  it("renders every section with real data", async () => {
    renderOverviewScreen();

    // Summary
    expect(await screen.findByText("Summary")).toBeTruthy();
    expect(
      screen.getByText(
        "Dishonored 2 is a first-person action game and the sequel to Dishonored.",
      ),
    ).toBeTruthy();

    // Screenshots (3 previews, "View all" opens the carousel)
    expect(screen.getByText("Screenshots")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Open screenshot 1" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Open screenshot 3" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Open screenshot 4" }),
    ).toBeNull();

    // Details
    expect(screen.getByText("Details")).toBeTruthy();
    expect(screen.getByText("Launch date")).toBeTruthy();
    expect(screen.getByText("11/11/2016")).toBeTruthy();
    expect(screen.getByText("Arkane Studios")).toBeTruthy();
    expect(screen.getByText("Bethesda Softworks")).toBeTruthy();
    expect(screen.getByText("Where to play")).toBeTruthy();
    // Short platform labels of the design, not the full IGDB names.
    expect(screen.getByText("PC")).toBeTruthy();
    expect(screen.getByText("PS4")).toBeTruthy();
    expect(screen.getByText("Xbox One")).toBeTruthy();
    expect(screen.queryByText("PC (Microsoft Windows)")).toBeNull();
    expect(screen.getByText("Where to buy")).toBeTruthy();

    // User rating and time to beat
    expect(screen.getByText("User ratings")).toBeTruthy();
    expect(screen.getByText("Time to beat")).toBeTruthy();
    expect(screen.getByText("46 h")).toBeTruthy();
    expect(screen.getByText("179 h")).toBeTruthy();
    expect(screen.getByText("Based on 13 submissions to IGDB.")).toBeTruthy();

    // Progress: only "added" is done (30 of 30 + 75 + 30 XP)
    expect(await screen.findByText("Your progress")).toBeTruthy();
    expect(screen.getByText("30 of 135 XP")).toBeTruthy();

    // Play sessions
    expect(await screen.findByText("Your play sessions")).toBeTruthy();
    expect(screen.getByText("20 h")).toBeTruthy();
    expect(screen.getByText("Total time")).toBeTruthy();
    expect(screen.getByText("4 h")).toBeTruthy();
    expect(screen.getByText("Last 2 weeks")).toBeTruthy();
    expect(screen.getByText("12/11")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add Session" })).toBeTruthy();

    // Achievements: store progress and the rarest obtained achievement
    expect(await screen.findByText("1 of 2")).toBeTruthy();
    expect(screen.getByText("Clean Hands")).toBeTruthy();
    expect(screen.getByText("Rare · 9.8% of players")).toBeTruthy();
    expect(screen.queryByText("Ghost")).toBeNull();

    // Similar games
    expect(await screen.findByText("Similar games")).toBeTruthy();
    expect(screen.getByAltText("Elden Ring")).toBeTruthy();
  });

  it("follows the mobile section order of the design", async () => {
    renderOverviewScreen();

    // Wait for the panels fed by every async source (game, achievements,
    // playtime) so their `order-*` classes are in the DOM.
    await screen.findByText("Summary");
    await screen.findByText("Time to beat");
    await screen.findByText("1 of 2");

    const sorted = [...MOBILE_SECTION_ORDER].sort(
      (a, b) => mobileOrderOf(a) - mobileOrderOf(b),
    );
    expect(sorted).toEqual(MOBILE_SECTION_ORDER);

    // The two-column layout dissolves below `lg` so the order utilities apply.
    expect(
      document
        .querySelector('[data-slot="game-tab-layout"]')
        ?.getAttribute("data-flatten-on-mobile"),
    ).toBe("true");
  });

  it("switches to the achievements tab from 'View all'", async () => {
    const onNavigate = vi.fn();
    renderOverviewScreen({ onNavigate });

    const achievements = await screen.findByText("1 of 2");
    const block = achievements.closest('[data-slot="overview-achievements"]');
    expect(block).not.toBeNull();

    const viewAll = within(block as HTMLElement).getByRole("button", {
      name: "View all",
    });
    viewAll.click();

    expect(onNavigate).toHaveBeenCalledWith(GameInfoTabValue.achievements);
  });

  it("shows one achievement progress row per store, most progress first", async () => {
    const xboxGroup = {
      source: GameAchievementGroupDto.source._11,
      sourceName: "Microsoft Store",
      sourceAbbreviatedName: "Microsoft",
      iconName: "xbox",
      achievements: [
        {
          name: "Xbox Only",
          externalId: "xbox-1",
          source: GameAchievementGroupDto.source._11,
          externalGameId: 99,
          gameId: game.id,
          iconUrl: "https://cdn.example.com/xbox-1.jpg",
          platformIds: [1],
        },
      ],
    } as unknown as GameAchievementGroupDto;
    // The API lists Xbox first; the viewer only has Steam progress.
    vi.spyOn(
      GameAchievementService,
      "gameAchievementV2ControllerFindAllByGameIdV2",
    ).mockResolvedValue([xboxGroup, achievementGroup]);

    renderOverviewScreen();

    expect(await screen.findByText("0 of 1")).toBeTruthy();
    const rows = document.querySelectorAll(
      '[data-slot="overview-achievement-store"]',
    );
    expect(rows).toHaveLength(2);
    expect(within(rows[0] as HTMLElement).getByText("Steam")).toBeTruthy();
    expect(within(rows[0] as HTMLElement).getByText("1 of 2")).toBeTruthy();
    expect(
      within(rows[1] as HTMLElement).getByText("Microsoft Store"),
    ).toBeTruthy();
  });

  it("hides the personal panels for signed-out visitors", async () => {
    session.user = null;
    renderOverviewScreen();

    expect(await screen.findByText("Summary")).toBeTruthy();
    expect(screen.getByText("Details")).toBeTruthy();
    expect(screen.getByText("User ratings")).toBeTruthy();

    expect(screen.queryByText("Your progress")).toBeNull();
    expect(screen.queryByText("Your play sessions")).toBeNull();
    expect(screen.queryByText("1 of 2")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add Session" })).toBeNull();
  });
});
