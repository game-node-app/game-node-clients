// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HotkeyManager } from "@tanstack/react-hotkeys";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MantineProvider } from "@mantine/core";
import {
  CaptureResponseDto,
  CapturesService,
  CollectionEntry,
  CollectionEntryListItemDto,
  CollectionsEntriesService,
  Game,
  GameAchievementGroupDto,
  GameAchievementService,
  GameRelatedGamesResponseDto,
  GameRepositoryService,
  JournalPlaylogEntryDto,
  JournalPlaylogGroupDto,
  JournalService,
  LibrariesService,
  LibraryView,
  LibraryViewsService,
  PlaytimeService,
  ProfileResponseDto,
  ProfileService,
  Review,
  ReviewsService,
  StatisticsService,
  UserCumulativePlaytimeDto,
} from "@repo/wrapper/server";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { UIHookRegistry } from "../../../../../packages/ui/src/context/registry";
import { CollectionEntryDetailView } from "../../../../../packages/ui/src/components/collection/collection-entry/detail/CollectionEntryDetailView";
import { saveLibraryEntryNavContext } from "../../../../../packages/ui/src/components/library/state/libraryEntryNavigation";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";

const auth = vi.hoisted(() => ({
  userId: "owner-1" as string | undefined,
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => auth.userId }),
);

const messages: Record<string, string> = {
  "library.cover.hours": "{{hours}} h",
  "library.entryPage.position": "{{current}} de {{total}}",
  "library.entryPage.ownerLibrary": "Biblioteca de {{username}}",
  "library.entryPage.franchise.title": "Da franquia {{name}}",
  "library.entryPage.franchise.viewAll": "Ver franquia",
  "library.entryPage.franchise.viewAllMobile": "Ver todas",
  "library.entryPage.comparison.title": "Você e {{username}}",
  "library.entryPage.achievements.progress": "{{obtained}} de {{total}}",
  "library.entryPage.achievements.ownerTitle": "Conquistas de {{username}}",
  "library.entryPage.mobile.played": "jogadas",
  "library.entryPage.mobile.playedBy": "jogadas por {{username}}",
  "library.entryPage.mobile.yourRating": "sua nota",
  "library.entryPage.mobile.ownerRating": "nota de {{username}}",
  "library.entryPage.mobile.achievements": "conquistas",
  "library.entryPage.mobile.tabs.summary": "Resumo",
  "library.entryPage.mobile.tabs.journal": "Diário",
  "library.entryPage.mobile.tabs.achievements": "Conquistas",
  "library.entryPage.journal.captureTitle": "Adicionou {{count}} capturas",
  "library.entryPage.journal.captureSubtitle": "Captura de {{game}}",
  "library.entryPage.journal.captureMore": "mais {{count}} capturas",
  "captures.common.unknownGame": "Nenhum jogo vinculado",
  "captures.common.close": "Fechar",
  "captures.viewer.position": "{{current}} de {{total}}",
  "captures.moments.landscape": "Paisagem",
};

function interpolate(template: string, values?: Record<string, unknown>) {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, name: string) =>
    values?.[name] != null ? String(values[name]) : "",
  );
}

vi.mock("@repo/locales", () => ({
  useI18nContext: () => ({ language: "pt-BR" }),
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      interpolate(messages[key] ?? key, values),
    i18n: { language: "en", resolvedLanguage: "en" },
  }),
}));

const MockLink = ({
  href,
  children,
  ...rest
}: React.ComponentProps<"a"> & { href?: string }) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

const push = vi.fn(async () => {});

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
  const router = {
    pathname: "/library/owner-1/collection/entry/entry-1",
    asPath: "/library/owner-1/collection/entry/entry-1",
    query: new URLSearchParams(),
    back: vi.fn(),
    push,
  };
  const hooks = { useRouter: () => router } as unknown as UIHookRegistry;

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <UIProvider presenters={{ Link: MockLink }} hooks={hooks}>
        <QueryClientProvider client={client}>
          <MantineProvider>{children}</MantineProvider>
        </QueryClientProvider>
      </UIProvider>
    );
  };
}

function mockViewport(breakpoint: "desktop" | "mobile") {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches:
      breakpoint === "mobile"
        ? query.includes("max-width: 47.99em") ||
          query.includes("max-width: 48em")
        : query.includes("min-width: 80em"),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

const IGDB_COVER =
  "https://images.igdb.com/igdb/image/upload/t_cover_big/elden.jpg";

function makeGame(id: number, name: string, year = 2022): Game {
  return {
    id,
    name,
    firstReleaseDate: `${year}-02-25T00:00:00.000Z`,
    genres: [{ id: 12, name: "RPG de ação" }],
    involvedCompanies: [
      { developer: true, company: { id: 1, name: "FromSoftware" } },
    ],
    platforms: [
      {
        id: 6,
        name: "PC (Microsoft Windows)",
        abbreviation: "PC",
      },
    ],
    screenshots: [],
    cover: { url: IGDB_COVER },
  } as unknown as Game;
}

const game = makeGame(1029, "Elden Ring");
const dlc = makeGame(2001, "Shadow of the Erdtree", 2024);
const expansion = makeGame(2002, "The Ringed City", 2017);
const franchises = [
  makeGame(2003, "Dark Souls III", 2016),
  makeGame(2004, "Dark Souls: Remastered", 2018),
  makeGame(2005, "Demon's Souls", 2020),
  makeGame(2006, "Elden Ring Nightreign", 2025),
];

const ownerPlatform = {
  id: 6,
  name: "PC (Microsoft Windows)",
  abbreviation: "PC",
} as never;

function makeEntry(overrides: Partial<CollectionEntry> = {}): CollectionEntry {
  return {
    id: "entry-1",
    gameId: 1029,
    game,
    libraryUserId: "owner-1",
    library: {} as never,
    collections: [
      {
        id: "collection-1",
        name: "Soulslike",
        libraryUserId: "owner-1",
      } as never,
    ],
    collectionsMap: [],
    ownedPlatforms: [ownerPlatform],
    isFavorite: true,
    status: CollectionEntry.status.FINISHED,
    visibility: CollectionEntry.visibility.PUBLIC,
    startedAt: "2022-02-02T12:00:00.000Z",
    finishedAt: "2022-04-25T12:00:00.000Z",
    droppedAt: null,
    plannedAt: null,
    createdAt: "2022-02-02T12:00:00.000Z",
    updatedAt: "2022-04-25T12:00:00.000Z",
    ...overrides,
  } as CollectionEntry;
}

const ownerEntry = makeEntry();

function makeListItem(
  id: string,
  target: Game,
  status: CollectionEntryListItemDto.status,
  libraryUserId = "owner-1",
): CollectionEntryListItemDto {
  return {
    id,
    gameId: target.id,
    game: target as never,
    libraryUserId,
    library: {} as never,
    collections: [],
    collectionsMap: [],
    ownedPlatforms: [ownerPlatform],
    isFavorite: false,
    status,
    visibility: CollectionEntryListItemDto.visibility.PUBLIC,
    startedAt: null,
    finishedAt: null,
    droppedAt: null,
    plannedAt: null,
    createdAt: "2022-02-02T12:00:00.000Z",
    updatedAt: "2022-04-25T12:00:00.000Z",
    rating: null,
    playtimeSeconds: 7200,
  } as CollectionEntryListItemDto;
}

const dlcEntry = makeListItem(
  "entry-dlc",
  dlc,
  CollectionEntryListItemDto.status.PLAYING,
);
const franchiseEntry = makeListItem(
  "entry-franchise",
  franchises[0],
  CollectionEntryListItemDto.status.FINISHED,
);
const plannedFranchiseEntry = makeListItem(
  "entry-franchise-planned",
  franchises[1],
  CollectionEntryListItemDto.status.PLANNED,
);

const related: GameRelatedGamesResponseDto = {
  similarGames: [],
  dlcs: [dlc],
  dlcOf: [],
  expansions: [expansion],
  expansionOf: [],
  expandedGames: [],
  expandedGameOf: [],
  remakes: [],
  remakeOf: [],
  remasters: [],
  remasterOf: [],
  franchise: { id: 7, name: "Souls", slug: "souls" },
  franchiseGames: franchises,
};

const ownerProfile = {
  userId: "owner-1",
  username: "Ana",
  canViewLibrary: true,
  avatar: null,
  libraryVisibility: ProfileResponseDto.libraryVisibility.PUBLIC,
} as ProfileResponseDto;

function makeReview(
  id: string,
  userId: string,
  rating: number,
  content: string,
): Review {
  return {
    id,
    content,
    rating,
    game,
    gameId: 1029,
    profileUserId: userId,
    profile: { userId, username: userId } as never,
    collectionEntry: ownerEntry,
    createdAt: "2023-05-30T12:00:00.000Z",
    updatedAt: "2023-05-30T12:00:00.000Z",
    statisticsTarget: null,
    statisticsTargetId: null,
  } as Review;
}

const ownerReview = makeReview(
  "review-1",
  "owner-1",
  4.5,
  "<p>A masterpiece</p>",
);
const viewerReview = makeReview("review-2", "viewer-1", 3, "<p>Very good</p>");

const totalAchievements = 42;
const obtainedAchievements = 34;
const achievementGroup: GameAchievementGroupDto = {
  source: GameAchievementGroupDto.source._1,
  sourceName: "Steam",
  sourceAbbreviatedName: "Steam",
  iconName: "steam",
  achievements: Array.from({ length: totalAchievements }, (_, index) => ({
    name: `Achievement ${index + 1}`,
    description: null,
    externalId: `ach-${index + 1}`,
    source: 1 as never,
    externalGameId: 1029,
    gameId: 1029,
    iconUrl: "",
    platformIds: [6],
  })),
};

const obtained = Array.from({ length: obtainedAchievements }, (_, index) => ({
  isObtained: true,
  obtainedAt: new Date(Date.UTC(2024, 0, index + 1)).toISOString(),
  externalGameId: 1029,
  externalId: `ach-${index + 1}`,
  gameId: 1029,
  source: 1,
}));

const journalGroups: JournalPlaylogGroupDto[] = [
  {
    date: "25-04-2022",
    type: JournalPlaylogGroupDto.type.COLLECTION_ENTRY_STATUS,
    platformIds: [6],
    entries: [
      {
        gameId: 1029,
        type: JournalPlaylogGroupDto.type.COLLECTION_ENTRY_STATUS,
        entryStatus: "finished" as never,
        platformIds: [6],
        date: "25-04-2022",
      },
    ],
  },
];

function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "author-1",
    storageKey: "captures/one.png",
    imageUrl: "https://cdn.example.com/captures/one.png",
    originalFormat: "png",
    mimeType: "image/png",
    sizeBytes: 1024,
    width: 1920,
    height: 1080,
    moments: [],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: "public" as CaptureResponseDto["visibility"],
    source: "upload" as CaptureResponseDto["source"],
    likesCount: 0,
    commentsCount: 0,
    savesCount: 0,
    createdAt: "2022-04-26T12:00:00.000Z",
    updatedAt: "2022-04-26T12:00:00.000Z",
    game: { id: 1029, name: "Elden Ring", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    ...overrides,
  };
}

function captureGroup(captures: CaptureResponseDto[]): JournalPlaylogGroupDto {
  return {
    date: "2022-04-26",
    type: JournalPlaylogGroupDto.type.CAPTURE,
    platformIds: [6],
    entries: captures.map((capture) => ({
      gameId: 1029,
      type: JournalPlaylogEntryDto.type.CAPTURE,
      capture,
      platformIds: [6],
      date: "2022-04-26",
    })),
  };
}

function accumulated(userId: string): UserCumulativePlaytimeDto {
  return {
    gameId: 1029,
    profileUserId: userId,
    sessionCount: userId === "owner-1" ? 37 : 5,
    totalPlaytimeSeconds: (userId === "owner-1" ? 142 : 36) * 3600,
    lastPlayedDate: "2023-05-30T00:00:00.000Z",
    firstPlayedDate: "2022-02-02T00:00:00.000Z",
    totalPlayCount: 37,
    recentPlaytimeSeconds: 0,
  };
}

function setupServices() {
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindEntryByIdV1",
  ).mockResolvedValue(ownerEntry);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindLibraryEntriesByGameIdsV1",
  ).mockResolvedValue([dlcEntry, franchiseEntry, plannedFranchiseEntry]);
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 1, favorites: 1, statuses: [] } as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerCreateOrUpdateV1",
  ).mockResolvedValue(ownerEntry);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerChangeFavoriteStatusV1",
  ).mockResolvedValue(undefined as never);
  vi.spyOn(
    CollectionsEntriesService,
    "collectionsEntriesControllerFindOwnEntryByGameIdV1",
  ).mockResolvedValue(ownerEntry);

  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([] as LibraryView[]);
  vi.spyOn(
    LibrariesService,
    "librariesControllerFindOneByIdWithPermissionsV1",
  ).mockResolvedValue({ collections: [] } as never);

  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue(
    ownerProfile,
  );
  vi.spyOn(
    ProfileService,
    "profileControllerFindManyByIdsV1",
  ).mockResolvedValue([ownerProfile]);

  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindOneByIdV1",
  ).mockResolvedValue(game);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue([game, dlc, expansion, ...franchises]);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerGetRelatedGamesV1",
  ).mockResolvedValue(related);

  vi.spyOn(
    PlaytimeService,
    "playtimeControllerFindAllByUserIdAndGameIdV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    PlaytimeService,
    "playtimeControllerFindAccumulatedForUserIdAndGameIdV1",
  ).mockImplementation((async (_gameId: number, userId: string) =>
    accumulated(userId)) as never);

  vi.spyOn(
    ReviewsService,
    "reviewsControllerFindOneByUserIdAndGameIdV1",
  ).mockImplementation((async (userId: string) =>
    userId === "viewer-1" ? viewerReview : ownerReview) as never);

  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllByGameIdV2",
  ).mockResolvedValue([achievementGroup]);
  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllObtainedByUserIdAndGameIdV2",
  ).mockResolvedValue(obtained as never);

  vi.spyOn(
    JournalService,
    "journalControllerGetJournalPlaylogV1",
  ).mockResolvedValue(journalGroups);

  vi.spyOn(
    StatisticsService,
    "statisticsControllerFindBatchSummaryV1",
  ).mockImplementation((async (request: {
    sourceIds?: (string | number)[];
  }) => ({
    items: (request.sourceIds ?? []).map((sourceId) => ({
      sourceId,
      sourceType: "review",
      likesCount: 5,
      commentsCount: 2,
      isLiked: false,
      isViewed: false,
    })),
  })) as never);
}

function renderView(props?: { onGoBack?: () => void }) {
  return render(
    <CollectionEntryDetailView
      userId="owner-1"
      collectionEntryId="entry-1"
      withTitle={false}
      onGoBack={props?.onGoBack}
    />,
    { wrapper: createWrapper() },
  );
}

beforeEach(() => {
  auth.userId = "owner-1";
  push.mockClear();
  window.sessionStorage.clear();
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "https://cdn.example.com",
    serverUrl: "https://api.example.com",
    searchUrl: "https://search.example.com",
  });
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  setupServices();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  auth.userId = "owner-1";
  HotkeyManager.resetInstance();
});

describe("CollectionEntryDetailView desktop owner (W7′)", () => {
  beforeEach(() => mockViewport("desktop"));

  it("renders the hero, the record and every section without duplicated status/favorite controls", async () => {
    renderView();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Elden Ring" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /library\.entryPage\.allGames/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("2022 · FromSoftware · RPG de ação"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /library\.entryPage\.viewInCatalog/ }),
    ).toHaveAttribute("href", "/game/1029");

    // Exactly one status selector and one favorite control: the hero owns them.
    expect(
      screen.getAllByRole("button", { name: /library\.actions\.changeStatus/ }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("button", {
        name: "library.actions.removeFromFavorites",
      }),
    ).toHaveAttribute("aria-pressed", "true");

    // "Seu registro" with the auto-save indicator and removal action.
    expect(
      screen.getByText("library.entryPage.record.title"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.record.saved"),
    ).toBeInTheDocument();
    const ownerRecord = screen
      .getByText("library.entryPage.record.title")
      .closest('[data-slot="entry-owner-record"]') as HTMLElement | null;
    expect(ownerRecord).not.toBeNull();
    expect(
      within(ownerRecord!).getByRole("button", {
        name: "library.entryPage.record.remove",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.record.dates"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.record.platforms"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.record.collections"),
    ).toBeInTheDocument();

    // Playtime: three stat tiles plus the per-platform bars section title.
    const playtime = screen
      .getByText("library.entryPage.playtime.title")
      .closest("section") as HTMLElement | null;
    expect(playtime).not.toBeNull();
    expect(
      within(playtime!).getByText("library.entryPage.playtime.total"),
    ).toBeInTheDocument();
    expect(
      within(playtime!).getByText("library.entryPage.playtime.sessions"),
    ).toBeInTheDocument();
    expect(
      within(playtime!).getByText("library.entryPage.playtime.lastSession"),
    ).toBeInTheDocument();
    expect(within(playtime!).getByText("142 h")).toBeInTheDocument();

    // Review, journal and DLC sections.
    expect(
      screen.getByText("library.entryPage.review.ownTitle"),
    ).toBeInTheDocument();
    expect(screen.getByText("A masterpiece")).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.journal.ownTitle"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.dlcs.title"),
    ).toBeInTheDocument();
    expect(screen.getByText("Shadow of the Erdtree")).toBeInTheDocument();
    expect(screen.getByText("The Ringed City")).toBeInTheDocument();
    // One expansion is still outside the owner's library: its row offers Add.
    expect(
      screen.getAllByRole("button", { name: /library\.entryPage\.dlcs\.add/ }),
    ).toHaveLength(1);

    // Franchise card and the owner's statuses on its games.
    const franchiseCard = screen
      .getByText("Da franquia Souls")
      .closest('[data-slot="entry-franchise-card"]') as HTMLElement | null;
    expect(franchiseCard).not.toBeNull();
    expect(screen.getByText("Dark Souls III")).toBeInTheDocument();
    expect(screen.getByText("Demon's Souls")).toBeInTheDocument();
    expect(
      within(franchiseCard!).getByRole("link", { name: "Ver franquia" }),
    ).toHaveAttribute("href", "/franchise/7/souls");

    // Achievements card.
    expect(
      screen.getByText("library.entryPage.achievements.title"),
    ).toBeInTheDocument();
    expect(screen.getByText("34 de 42")).toBeInTheDocument();
    expect(screen.getByText("81%")).toBeInTheDocument();
    expect(screen.getByText("Achievement 34")).toBeInTheDocument();
    expect(screen.getByText("Achievement 33")).toBeInTheDocument();
    expect(screen.getByText("Achievement 32")).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.achievements.viewAll"),
    ).toBeInTheDocument();
  });

  it("saves the status change through the auto-save mutation", async () => {
    const createSpy = vi.spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    );

    renderView();

    fireEvent.click(
      await screen.findByRole("button", {
        name: /library\.actions\.changeStatus/,
      }),
    );
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "library.status.playing" }),
    );

    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const body = createSpy.mock.calls[0][0];
    expect(body.gameId).toBe(1029);
    expect(body.status).toBe("playing");
    expect(body.collectionIds).toEqual(["collection-1"]);
    expect(body.platformIds).toEqual([6]);
  });
});

describe("CollectionEntryDetailView desktop visitor (W8′)", () => {
  beforeEach(() => {
    mockViewport("desktop");
    auth.userId = "viewer-1";
  });

  it("renders the owner identity, the own-status selector, and the comparison", async () => {
    const plannedEntry = makeEntry({
      id: "entry-viewer",
      libraryUserId: "viewer-1",
      status: CollectionEntry.status.PLANNED,
      isFavorite: false,
      collections: [],
      ownedPlatforms: [
        { id: 7, name: "PlayStation 5", abbreviation: "PS5" } as never,
      ],
    });
    vi.spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindOwnEntryByGameIdV1",
    ).mockResolvedValue(plannedEntry);
    renderView();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Elden Ring" }),
    ).toBeInTheDocument();
    const identity = screen.getByRole("link", { name: "Ana" });
    expect(identity).toHaveAttribute("href", "/profile/owner-1");

    // "Na sua biblioteca: Planejado" selector for the visitor's own entry.
    const ownStatusButton = screen.getByRole("button", {
      name: /library\.entryPage\.inYourLibrary/,
    });
    expect(ownStatusButton).toHaveTextContent("library.status.planned");
    expect(
      screen.queryByRole("button", {
        name: /library\.entryPage\.addToLibrary/,
      }),
    ).not.toBeInTheDocument();

    // "Você e Ana" comparison with the owner rating and the visitor CTA.
    const comparison = screen
      .getByText("Você e Ana")
      .closest('[data-slot="entry-comparison-card"]') as HTMLElement | null;
    expect(comparison).not.toBeNull();
    expect(
      within(comparison!).getByText("library.entryPage.comparison.rating"),
    ).toBeInTheDocument();
    expect(within(comparison!).getByText("4.5")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "library.entryPage.comparison.editMine",
      }),
    ).toBeInTheDocument();

    // Visitor DLC rows never offer "Adicionar".
    expect(
      screen.queryAllByRole("button", {
        name: /library\.entryPage\.dlcs\.add/,
      }),
    ).toHaveLength(0);

    // Franchise cards keep the owner's statuses.
    const franchiseCard = screen
      .getByText("Da franquia Souls")
      .closest('[data-slot="entry-franchise-card"]') as HTMLElement | null;
    expect(franchiseCard).not.toBeNull();
    expect(
      within(franchiseCard!).getAllByText("library.status.finished").length,
    ).toBeGreaterThan(0);
    expect(
      within(franchiseCard!).getAllByText("library.status.planned").length,
    ).toBeGreaterThan(0);
    expect(
      within(franchiseCard!).getByRole("link", { name: "Ver franquia" }),
    ).toHaveAttribute("href", "/franchise/7/souls");
  });

  it("updates the visitor's own status from the 'Na sua biblioteca' menu", async () => {
    const plannedEntry = makeEntry({
      id: "entry-viewer",
      libraryUserId: "viewer-1",
      status: CollectionEntry.status.PLANNED,
      isFavorite: false,
      collections: [],
    });
    vi.spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerFindOwnEntryByGameIdV1",
    ).mockResolvedValue(plannedEntry);
    const createSpy = vi.spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    );

    renderView();

    fireEvent.click(
      await screen.findByRole("button", {
        name: /library\.entryPage\.inYourLibrary/,
      }),
    );
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "library.status.playing" }),
    );

    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(createSpy.mock.calls[0][0].gameId).toBe(1029);
    expect(createSpy.mock.calls[0][0].status).toBe("playing");
  });
});

describe("CollectionEntryDetailView mobile owner (M8′)", () => {
  beforeEach(() => mockViewport("mobile"));

  it("renders the summary tiles, the segmented tabs and the native record", async () => {
    renderView();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Elden Ring" }),
    ).toBeInTheDocument();

    // 3 summary shortcut tiles.
    const playtimeTile = screen.getByRole("button", {
      name: /jogadas/,
    });
    await waitFor(() => expect(playtimeTile).toHaveTextContent("142 h"));
    const ratingTile = screen.getByRole("button", { name: /sua nota/ });
    await waitFor(() => expect(ratingTile).toHaveTextContent("4.5"));
    const achievementsTile = screen.getByRole("button", {
      name: /conquistas/,
    });
    await waitFor(() => expect(achievementsTile).toHaveTextContent("34/42"));

    // Segmented tabs with summary selected.
    const summaryTab = screen.getByRole("tab", { name: "Resumo" });
    expect(summaryTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Diário" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Conquistas" })).toBeInTheDocument();

    // Native Seu registro list rows.
    expect(
      screen.getByText("library.entryPage.record.title"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.record.started"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.record.finished"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.record.visibleOnProfile"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.playtime.title"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.entryPage.review.ownTitle"),
    ).toBeInTheDocument();

    // Franchise card's "See all" opens the franchise page, not a modal.
    const franchiseCard = screen
      .getByText("Da franquia Souls")
      .closest('[data-slot="entry-franchise-card"]') as HTMLElement | null;
    expect(franchiseCard).not.toBeNull();
    expect(
      within(franchiseCard!).getByRole("link", { name: "Ver todas" }),
    ).toHaveAttribute("href", "/franchise/7/souls");

    // Journal tab replaces the summary content.
    fireEvent.click(screen.getByRole("tab", { name: "Diário" }));
    expect(screen.getByRole("tab", { name: "Diário" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByText("library.entryPage.journal.ownTitle"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("library.entryPage.playtime.title"),
    ).not.toBeInTheDocument();

    // The achievements tile opens the achievements tab.
    fireEvent.click(achievementsTile);
    expect(screen.getByRole("tab", { name: "Conquistas" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // Back to summary through the playtime tile.
    fireEvent.click(playtimeTile);
    expect(screen.getByRole("tab", { name: "Resumo" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("renders the owner's status select and favorite in the mobile hero", async () => {
    renderView();

    await screen.findByRole("heading", { level: 1, name: "Elden Ring" });
    expect(
      screen.getAllByRole("button", { name: /library\.actions\.changeStatus/ }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("button", {
        name: "library.actions.removeFromFavorites",
      }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("uses the native header back instead of a second in-page back link", async () => {
    renderView();

    await screen.findByRole("heading", { level: 1, name: "Elden Ring" });
    expect(
      document.querySelector('[data-slot="entry-hero-back"]'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("library.entryPage.allGames"),
    ).not.toBeInTheDocument();
  });

  it("opens the record date picker with a full-width calendar", async () => {
    renderView();

    fireEvent.click(
      await screen.findByText("library.entryPage.record.started"),
    );

    const calendar = await waitFor(() => {
      const element = document.querySelector("[data-calendar]");
      expect(element).not.toBeNull();
      return element as HTMLElement;
    });
    expect(calendar).toHaveAttribute("data-full-width", "true");
  });
});

describe("CollectionEntryDetailView share card", () => {
  it.each(["desktop", "mobile"] as const)(
    "lets the owner open the share screen (%s)",
    async (breakpoint) => {
      mockViewport(breakpoint);
      renderView();

      fireEvent.click(
        await screen.findByRole("button", { name: "game.tooltips.share" }),
      );

      expect(
        await screen.findByRole("button", {
          name: "game.share.actions.downloadImage",
        }),
      ).toBeInTheDocument();
    },
  );

  it("is not offered on another person's entry", async () => {
    auth.userId = "viewer-1";
    mockViewport("mobile");
    renderView();

    await screen.findByRole("heading", { level: 1, name: "Elden Ring" });
    expect(
      screen.queryByRole("button", { name: "game.tooltips.share" }),
    ).not.toBeInTheDocument();
  });
});

describe("CollectionEntryDetailView mobile web (M8′)", () => {
  beforeEach(() => {
    mockViewport("mobile");
    setProjectContext({
      client: "web",
      s3BucketUrl: "https://cdn.example.com",
      serverUrl: "https://api.example.com",
      searchUrl: "https://search.example.com",
    });
  });

  it("keeps an in-page back link to the library, since the web has no native header", async () => {
    renderView();

    await screen.findByRole("heading", { level: 1, name: "Elden Ring" });
    const back = await screen.findByRole("button", {
      name: "library.entryPage.allGames",
    });
    expect(back).toHaveAttribute("data-slot", "entry-hero-back");

    fireEvent.click(back);
    expect(push).toHaveBeenCalledWith("/library/owner-1");
  });
});

describe("CollectionEntryDetailView keyboard navigation and position", () => {
  beforeEach(() => {
    mockViewport("desktop");
  });

  it("renders '12 de 248', follows J/K and returns with Esc from the saved context", async () => {
    const entryIds = Array.from({ length: 248 }, (_, index) => {
      return `slide-${index + 1}`;
    });
    entryIds[11] = "entry-1";
    saveLibraryEntryNavContext({
      ownerId: "owner-1",
      backLabel: "Soulslike",
      backHref: "/library/owner-1?status=finished",
      entryIds,
      totalCount: 248,
      scrollY: 120,
      savedAt: Date.now(),
    });

    renderView();

    expect(await screen.findByText("12 de 248")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Soulslike/ }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "j" });
    await waitFor(() =>
      expect(push).toHaveBeenLastCalledWith(
        "/library/owner-1/collection/entry/slide-13",
      ),
    );

    fireEvent.keyDown(document, { key: "k" });
    await waitFor(() =>
      expect(push).toHaveBeenLastCalledWith(
        "/library/owner-1/collection/entry/slide-11",
      ),
    );

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(push).toHaveBeenLastCalledWith("/library/owner-1?status=finished"),
    );
  });

  it("ignores the shortcuts while typing or with a modal open", async () => {
    renderView();
    await screen.findByRole("heading", { level: 1, name: "Elden Ring" });

    const input = document.createElement("input");
    document.body.appendChild(input);
    fireEvent.keyDown(input, { key: "j" });
    expect(push).not.toHaveBeenCalled();
    input.remove();
  });

  function saveNavigationContext() {
    const entryIds = Array.from({ length: 248 }, (_, index) => {
      return `slide-${index + 1}`;
    });
    entryIds[11] = "entry-1";
    saveLibraryEntryNavContext({
      ownerId: "owner-1",
      backLabel: "Soulslike",
      backHref: "/library/owner-1?status=finished",
      entryIds,
      totalCount: 248,
      scrollY: 120,
      savedAt: Date.now(),
    });
  }

  it("follows J on a non-Latin layout through its physical KeyJ code", async () => {
    saveNavigationContext();
    renderView();
    expect(await screen.findByText("12 de 248")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "о", code: "KeyJ" });

    await waitFor(() =>
      expect(push).toHaveBeenLastCalledWith(
        "/library/owner-1/collection/entry/slide-13",
      ),
    );
  });

  it("ignores Escape aimed at a dialog outside the navigation", async () => {
    saveNavigationContext();
    renderView();
    expect(await screen.findByText("12 de 248")).toBeInTheDocument();

    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Dialog action";
    dialog.appendChild(button);
    document.body.appendChild(dialog);
    button.focus();

    fireEvent.keyDown(button, { key: "Escape" });

    expect(push).not.toHaveBeenCalled();
    dialog.remove();
  });

  it("ignores J while an ARIA menu is focused", async () => {
    saveNavigationContext();
    renderView();
    expect(await screen.findByText("12 de 248")).toBeInTheDocument();

    const menu = document.createElement("div");
    menu.setAttribute("role", "menu");
    const item = document.createElement("button");
    item.type = "button";
    item.setAttribute("role", "menuitem");
    item.textContent = "Menu action";
    menu.appendChild(item);
    document.body.appendChild(menu);
    item.focus();

    fireEvent.keyDown(item, { key: "j", code: "KeyJ" });

    expect(push).not.toHaveBeenCalled();
    menu.remove();
  });

  it("ignores J aimed at an unscoped dialog without consuming the key", async () => {
    saveNavigationContext();
    renderView();
    expect(await screen.findByText("12 de 248")).toBeInTheDocument();

    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Dialog action";
    dialog.appendChild(button);
    document.body.appendChild(dialog);
    button.focus();

    const event = new KeyboardEvent("keydown", {
      key: "j",
      code: "KeyJ",
      bubbles: true,
      cancelable: true,
    });
    button.dispatchEvent(event);

    expect(push).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    dialog.remove();
  });
});

describe("CollectionEntryDetailView journal captures (W7′)", () => {
  beforeEach(() => {
    mockViewport("desktop");
    vi.spyOn(
      CapturesService,
      "capturesControllerListCommentsV1",
    ).mockResolvedValue({
      data: [],
      total: 0,
      hasNextPage: false,
    } as never);
  });

  it("renders a capture day with thumbnails, caption, moments and the spoiler veil", async () => {
    const radahn = makeCapture({
      id: "capture-1",
      caption: "Encontro com Radahn",
      imageUrl: "https://cdn.example.com/captures/radahn.png",
    });
    const boss = makeCapture({
      id: "capture-2",
      caption: null,
      moments: ["boss"],
      imageUrl: "https://cdn.example.com/captures/boss.png",
    });
    const spoiler = makeCapture({
      id: "capture-3",
      caption: "Final secreto",
      viewerShouldBlur: true,
      imageUrl: "https://cdn.example.com/captures/final.png",
    });
    const landscape = makeCapture({
      id: "capture-4",
      caption: null,
      moments: ["landscape"],
      imageUrl: "https://cdn.example.com/captures/landscape.png",
    });

    vi.spyOn(
      JournalService,
      "journalControllerGetJournalPlaylogV1",
    ).mockResolvedValue([
      captureGroup([radahn, boss, spoiler]),
      { ...captureGroup([landscape]), date: "2022-04-27" },
    ]);

    renderView();

    expect(await screen.findByText("Adicionou 3 capturas")).toBeInTheDocument();
    expect(screen.getByText("Encontro com Radahn")).toBeInTheDocument();
    expect(screen.getByText("Paisagem")).toBeInTheDocument();

    const radahnThumbnail = screen.getByRole("button", {
      name: "Encontro com Radahn · 1 de 3",
    });
    expect(
      within(radahnThumbnail).getByAltText("Encontro com Radahn"),
    ).toHaveAttribute("src", "https://cdn.example.com/captures/radahn.png");

    const bossThumbnail = screen.getByRole("button", {
      name: "Captura de Elden Ring · 2 de 3",
    });
    expect(
      within(bossThumbnail).getByAltText("Captura de Elden Ring"),
    ).toHaveAttribute("src", "https://cdn.example.com/captures/boss.png");

    const spoilerThumbnail = screen.getByRole("button", {
      name: "Final secreto · 3 de 3",
    });
    expect(spoilerThumbnail).toHaveAttribute("data-spoiler-hidden", "true");
    const spoilerImage = within(spoilerThumbnail).getByAltText("Final secreto");
    expect(spoilerImage.parentElement?.className).toContain("blur-xl");
    expect(
      spoilerThumbnail.querySelector(".tabler-icon-eye-off"),
    ).not.toBeNull();

    fireEvent.click(bossThumbnail);

    const positionLabels = await screen.findAllByText("2 de 3");
    expect(positionLabels.length).toBeGreaterThan(0);
  });

  it("caps the row at four tiles and opens the viewer from the +N tile", async () => {
    const captures = Array.from({ length: 6 }, (_, index) =>
      makeCapture({
        id: `capture-${index + 1}`,
        imageUrl: `https://cdn.example.com/captures/${index + 1}.png`,
      }),
    );
    vi.spyOn(
      JournalService,
      "journalControllerGetJournalPlaylogV1",
    ).mockResolvedValue([captureGroup(captures)]);

    renderView();

    expect(await screen.findByText("Adicionou 6 capturas")).toBeInTheDocument();
    // Three plain tiles; the fourth carries the `+3` overlay (captures 4–6).
    expect(screen.getAllByRole("button", { name: /· \d de 6$/ })).toHaveLength(
      3,
    );
    const overflowTile = screen.getByRole("button", {
      name: "mais 3 capturas",
    });
    expect(overflowTile).toHaveTextContent("+3");

    fireEvent.click(overflowTile);

    const positionLabels = await screen.findAllByText("4 de 6");
    expect(positionLabels.length).toBeGreaterThan(0);
  });
});
