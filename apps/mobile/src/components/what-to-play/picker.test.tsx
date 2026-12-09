// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@repo/locales";
import {
  CollectionsEntriesService,
  RecommendationService,
  type PickerReasonDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WhatToPlayModal } from "../../../../../packages/ui/src/components/what-to-play/WhatToPlayModal";
import {
  chooseDuel,
  createDuelBracket,
  getDuelRound,
  getDuelStatus,
} from "../../../../../packages/ui/src/components/what-to-play/duelBracket";
import { setupDom } from "../mcp/testUtils";

const mocks = vi.hoisted(() => {
  const game = (id: number, name: string) => ({
    id,
    name,
    firstReleaseDate: "2012-10-09T00:00:00.000Z",
    genres: [{ id: 1, name: "Action" }],
    involvedCompanies: [
      { developer: true, company: { id: 1, name: "Arkane Studios" } },
    ],
  });

  return {
    games: {
      42: game(42, "Dishonored"),
      43: game(43, "Prey"),
    } as Record<number, unknown>,
  };
});

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "user-1" }),
);
vi.mock("../../../../../packages/ui/src/components/game/hooks/useGame", () => ({
  useGame: (id: number | undefined) => ({
    data: id != null ? (mocks.games[id] ?? null) : null,
    isLoading: false,
  }),
}));
vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useGameCoverImage",
  () => ({
    GAME_COVER_PLACEHOLDER: "/placeholder.png",
    useGameCoverImage: () => ({ src: "/cover.png", onError: () => {} }),
  }),
);

const suggestion = (gameId: number) => ({
  gameId,
  ttbMainSeconds: 12 * 3600,
  platformAbbreviations: ["PC"],
  plannedAt: "2024-01-01T00:00:00.000Z",
  reasons: [
    { type: "queued", since: "2024-01-01T00:00:00.000Z" },
    { type: "fits_playtime", playtime: "medium" },
    { type: "similar", similarGameName: "Sekiro", rating: 4 },
    { type: "friends_finished", count: 3, averageRating: 4.5 },
  ] as PickerReasonDto[],
});

const draw = vi.fn();
const options = vi.fn();
const count = vi.fn();
const fetchSuggestion = vi.fn();
const notifications = vi.hoisted(() => ({ show: vi.fn() }));

vi.mock("@mantine/notifications", () => ({ notifications }));

function renderModal() {
  const onClose = vi.fn();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  render(
    <I18nProvider language="en">
      <MantineProvider theme={{ respectReducedMotion: true }}>
        <QueryClientProvider client={queryClient}>
          <WhatToPlayModal
            opened={true}
            onClose={onClose}
            initial={{ step: "filters" }}
          />
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );

  return { onClose };
}

beforeEach(() => {
  setupDom();
  // Keep the desktop layout (width queries false) but collapse transitions.
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));

  options.mockResolvedValue({
    plannedCount: 3,
    statusCounts: { planned: 3, playing: 1, dropped: 1 },
    collections: [],
    platforms: [{ id: 1, name: "PC", abbreviation: "PC" }],
  });
  count.mockResolvedValue({ count: 3 });
  draw
    .mockResolvedValueOnce({ count: 3, suggestion: suggestion(42) })
    .mockResolvedValueOnce({ count: 3, suggestion: suggestion(43) });
  fetchSuggestion.mockImplementation((body: { gameId: number }) =>
    Promise.resolve(suggestion(body.gameId)),
  );

  vi.spyOn(
    RecommendationService,
    "recommendationPickerControllerGetOptionsV1",
  ).mockImplementation(options);
  vi.spyOn(
    RecommendationService,
    "recommendationPickerControllerCountV1",
  ).mockImplementation(count);
  vi.spyOn(
    RecommendationService,
    "recommendationPickerControllerDrawV1",
  ).mockImplementation(draw);
  vi.spyOn(
    RecommendationService,
    "recommendationPickerControllerSuggestionV1",
  ).mockImplementation(fetchSuggestion);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("duel bracket", () => {
  it("plays 7 matchups for 8 games and yields a winner", () => {
    let bracket = createDuelBracket([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(bracket.total).toBe(7);
    expect(getDuelRound(bracket)).toBe(1);

    let matchups = 0;
    while (getDuelStatus(bracket).kind === "playing") {
      bracket = chooseDuel(bracket, "left");
      matchups += 1;
      expect(matchups).toBeLessThanOrEqual(7);
    }

    expect(matchups).toBe(7);
    expect(getDuelStatus(bracket)).toEqual({ kind: "winner", winner: 1 });
  });

  it("eliminates both sides on a skip and gives odd games a bye", () => {
    let bracket = createDuelBracket([1, 2, 3]);
    expect(getDuelStatus(bracket)).toEqual({ kind: "playing", pair: [1, 2] });

    bracket = chooseDuel(bracket, "skip");
    expect(getDuelStatus(bracket)).toEqual({ kind: "winner", winner: 3 });

    let empty = createDuelBracket([1, 2]);
    empty = chooseDuel(empty, "skip");
    expect(getDuelStatus(empty)).toEqual({ kind: "empty" });
  });
});

describe("picker modal", () => {
  it("goes from the filters to a drawn result and excludes shown games", async () => {
    renderModal();

    expect(await screen.findByText("What to play now?")).toBeInTheDocument();
    expect(await screen.findByText("3 games")).toBeInTheDocument();
    expect(draw).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /draw a game/i }));

    expect(
      await screen.findByText("Your next playthrough"),
    ).toBeInTheDocument();
    expect(await screen.findByText("Dishonored")).toBeInTheDocument();
    expect(draw).toHaveBeenCalledWith(
      expect.objectContaining({ statuses: ["planned"], playtime: "any" }),
    );

    fireEvent.click(screen.getByRole("button", { name: /draw another/i }));

    await waitFor(() => expect(draw).toHaveBeenCalledTimes(2));
    expect(draw.mock.calls[1][0]).toMatchObject({ excludeGameIds: [42] });
    expect(await screen.findByText("Prey")).toBeInTheDocument();
  });

  it("starts playing with the bulk status action and keeps the entry's data", async () => {
    const findOwnEntry = vi
      .spyOn(
        CollectionsEntriesService,
        "collectionsEntriesControllerFindOwnEntryByGameIdV1",
      )
      .mockResolvedValue({
        id: "entry-42",
      } as never);
    const bulkApply = vi
      .spyOn(
        CollectionsEntriesService,
        "collectionsEntriesBulkControllerApplyV1",
      )
      .mockResolvedValue({ changed: 1 });
    const createOrUpdate = vi.spyOn(
      CollectionsEntriesService,
      "collectionsEntriesControllerCreateOrUpdateV1",
    );

    renderModal();

    fireEvent.click(
      await screen.findByRole("button", { name: /draw a game/i }),
    );
    expect(await screen.findByText("Dishonored")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /start playing/i }));

    await waitFor(() =>
      expect(bulkApply).toHaveBeenCalledWith({
        entryIds: ["entry-42"],
        action: { type: "status", status: "playing" },
      }),
    );
    expect(findOwnEntry).toHaveBeenCalledWith(42);
    // Replacing the whole entry would drop its collections and platforms.
    expect(createOrUpdate).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(notifications.show).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Status changed to Playing.",
        }),
      ),
    );
  });
});
