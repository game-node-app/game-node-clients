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
  GameCoverService,
  GameRepositoryService,
  PreferredPlatformService,
  ProfileResponseDto,
  ProfileService,
  ReviewsService,
} from "@repo/wrapper/server";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";
import { GameInfoView } from "../../../../../packages/ui/src/components/game/info/GameInfoView";
import { GameInfoTabs } from "../../../../../packages/ui/src/components/game/info/GameInfoTabs";
import { GameInfoTabValue } from "../../../../../packages/ui/src/components/game/info/GameInfoTabs";
import { setupDom } from "../mcp/testUtils";

const game = {
  id: 42,
  name: "Dishonored 2",
  source: Game.source.MYSQL,
  firstReleaseDate: "2016-11-11T00:00:00.000Z",
  cover: {
    url: "//images.igdb.com/igdb/image/upload/t_cover_big/co42.jpg",
  },
  artworks: [
    {
      url: "//images.igdb.com/igdb/image/upload/t_1080p/art42.jpg",
      width: 1920,
      height: 1080,
    },
  ],
  screenshots: [],
  genres: [
    { id: 12, name: "Shooter" },
    { id: 13, name: "Stealth" },
    { id: 14, name: "Action" },
  ],
  involvedCompanies: [
    {
      developer: true,
      publisher: false,
      company: { name: "Arkane Studios" },
    },
  ],
} as unknown as Game;

const ownEntry = {
  id: "entry-1",
  gameId: game.id,
  libraryUserId: "viewer",
  isFavorite: true,
  status: CollectionEntry.status.PLAYING,
  visibility: CollectionEntry.visibility.PUBLIC,
  collections: [],
  ownedPlatforms: [],
} as unknown as CollectionEntry;

const LinkPresenter = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>
    {children as ReactNode}
  </a>
);

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider language="en">
    <MantineProvider>
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: { queries: { retry: false, retryDelay: 0 } },
          })
        }
      >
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
          {children}
        </UIProvider>
      </QueryClientProvider>
    </MantineProvider>
  </I18nProvider>
);

function mockGamePageServices() {
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindOneByIdV1",
  ).mockResolvedValue(game);
  vi.spyOn(
    ReviewsService,
    "reviewsControllerGetScoreForGameIdV1",
  ).mockResolvedValue({
    median: 4.5,
    distribution: { "1": 4, "2": 6, "3": 18, "4": 38, "5": 62, total: 128 },
  });
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockResolvedValue(ownEntry);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindFavoritesByLibraryIdV1",
  ).mockResolvedValue({ data: [], pagination: {} } as never);
  vi.spyOn(
    PreferredPlatformService,
    "preferredPlatformControllerFindAllByUserIdV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllByGameIdV2",
  ).mockResolvedValue([
    {
      achievements: Array.from({ length: 50 }, (_, index) => ({ index })),
    } as unknown as GameAchievementGroupDto,
  ]);
  vi.spyOn(
    GameCoverService,
    "gameCoverControllerFindOptionsV1",
  ).mockResolvedValue([]);
  vi.spyOn(GameCoverService, "gameCoverControllerFindMineV1").mockResolvedValue(
    {
      coverOptionId: null,
    },
  );
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    customCoverMode: "any",
  } as ProfileResponseDto);
}

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: {
    useSession: () => ({
      data: { user: { id: "viewer" } },
      isPending: false,
    }),
  },
}));

beforeEach(() => {
  setupDom();
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "https://cdn.example.com",
    serverUrl: "https://api.example.com",
    searchUrl: "https://search.example.com",
  });
  mockGamePageServices();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("game page hero", () => {
  it("renders the credit, title, genres, library actions and score", async () => {
    render(<GameInfoView id={42} />, { wrapper });

    expect(await screen.findByText("Arkane Studios · 2016")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Dishonored 2" })).toBeTruthy();
    ["Shooter", "Stealth", "Action"].forEach((genre) =>
      expect(screen.getByText(genre)).toBeTruthy(),
    );

    // Split primary button follows the library state.
    expect(await screen.findByRole("button", { name: "Update" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Remove from your favorites" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Change cover" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Share this game" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Remove from your library" }),
    ).toBeTruthy();

    expect(await screen.findByText("In your library · Playing")).toBeTruthy();
    expect((await screen.findAllByText("4.5")).length).toBeGreaterThan(0);
    expect(screen.getByText("User rating · 128")).toBeTruthy();
  });
});

describe("game page tabs", () => {
  it("renders the five tabs in order with their counts", async () => {
    render(
      <GameInfoTabs
        currentTab={GameInfoTabValue.overview}
        onChange={() => {}}
        gameId={42}
        capturesCount={86}
      >
        <div />
      </GameInfoTabs>,
      { wrapper },
    );

    const tabs = await screen.findAllByRole("tab");

    await waitFor(() =>
      expect(tabs.map((tab) => tab.textContent)).toEqual([
        "Overview",
        "Reviews128",
        "Captures86",
        "Discussion",
        "Achievements50",
      ]),
    );
  });
});
