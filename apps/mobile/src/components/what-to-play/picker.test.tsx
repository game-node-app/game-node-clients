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
import { HotkeyManager } from "@tanstack/react-hotkeys";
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
      44: game(44, "Deathloop"),
      45: game(45, "Mooncrash"),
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
  "../../../../../packages/ui/src/components/game/hooks/useGames",
  () => ({
    useGames: (dto: { gameIds?: number[] }) => ({
      data: (dto.gameIds ?? [])
        .map((id) => mocks.games[id])
        .filter((game) => game != null),
      isLoading: false,
    }),
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useGameCoverImage",
  () => ({
    GAME_COVER_PLACEHOLDER: "/placeholder.png",
    useGameCoverImage: () => ({ src: "/cover.png", onError: () => {} }),
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/form/modal/CollectionEntryEditModal",
  () => ({
    CollectionEntryEditModal: (props: {
      opened: boolean;
      gameId: number;
      onClose: () => void;
    }) => (
      <span
        data-testid={"collection-entry-edit-modal"}
        data-opened={String(props.opened)}
        data-game-id={String(props.gameId)}
      />
    ),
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

/** `plannedAt: null`: the game is not in the library. */
const externalSuggestion = (gameId: number) => ({
  gameId,
  ttbMainSeconds: 20 * 3600,
  platformAbbreviations: ["PC"],
  plannedAt: null,
  reasons: [
    { type: "fits_playtime", playtime: "medium" },
    { type: "similar", similarGameName: "Sekiro" },
  ] as PickerReasonDto[],
});

const draw = vi.fn();
const options = vi.fn();
const count = vi.fn();
const duel = vi.fn();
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
  duel.mockResolvedValue({
    items: [42, 43, 44, 45].map((gameId) => ({
      gameId,
      ttbMainSeconds: 12 * 3600,
      platformAbbreviations: ["PC"],
      plannedAt: "2024-01-01T00:00:00.000Z",
    })),
  });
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
  vi.spyOn(
    RecommendationService,
    "recommendationPickerControllerDuelV1",
  ).mockImplementation(duel);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  HotkeyManager.resetInstance();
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
    expect(screen.queryByText("Outside your library")).toBeNull();
    expect(await screen.findByText("You own it on PC")).toBeInTheDocument();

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

  it("does not ask for games outside the library by default", async () => {
    renderModal();

    await screen.findByText("3 games");

    expect(count).toHaveBeenCalled();
    for (const call of count.mock.calls) {
      expect(call[0]).not.toHaveProperty("includeExternal");
    }

    fireEvent.click(screen.getByRole("button", { name: /draw a game/i }));

    await waitFor(() => expect(draw).toHaveBeenCalledTimes(1));
    expect(draw.mock.calls[0][0]).not.toHaveProperty("includeExternal");
  });

  it("asks for games outside the library once the chip is on", async () => {
    renderModal();

    await screen.findByText("3 games");
    const chip = screen.getByRole("button", { name: "Outside the library" });
    expect(chip).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(chip);

    expect(chip).toHaveAttribute("aria-pressed", "true");
    await waitFor(() =>
      expect(count).toHaveBeenCalledWith(
        expect.objectContaining({ includeExternal: true }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: /draw a game/i }));

    await waitFor(() =>
      expect(draw).toHaveBeenCalledWith(
        expect.objectContaining({ includeExternal: true }),
      ),
    );
  });

  it("disables and omits externals while a collection is selected", async () => {
    options.mockResolvedValue({
      plannedCount: 2,
      statusCounts: { planned: 2, playing: 1, dropped: 1 },
      collections: [{ id: "col-1", name: "Cozy games", count: 2 }],
      platforms: [{ id: 1, name: "PC", abbreviation: "PC" }],
    });

    renderModal();

    const outsideChip = await screen.findByRole("button", {
      name: "Outside the library",
    });
    fireEvent.click(outsideChip);
    expect(outsideChip).toHaveAttribute("aria-pressed", "true");

    const collectionChip = await screen.findByRole("button", {
      name: /Collection: Cozy games/,
    });
    fireEvent.click(collectionChip);

    const disabledChip = screen.getByRole("button", {
      name: "Outside the library",
    });
    expect(disabledChip).toBeDisabled();
    expect(disabledChip).toHaveAttribute("aria-pressed", "false");
    await waitFor(() =>
      expect(count).toHaveBeenLastCalledWith(
        expect.objectContaining({ collectionId: "col-1" }),
      ),
    );
    expect(count.mock.calls.at(-1)?.[0]).not.toHaveProperty("includeExternal");

    // The preference comes back when the collection is deselected.
    fireEvent.click(collectionChip);

    const restoredChip = screen.getByRole("button", {
      name: "Outside the library",
    });
    expect(restoredChip).not.toBeDisabled();
    expect(restoredChip).toHaveAttribute("aria-pressed", "true");
    await waitFor(() =>
      expect(count).toHaveBeenLastCalledWith(
        expect.objectContaining({ includeExternal: true }),
      ),
    );
  });

  it("offers adding a result outside the library instead of starting it", async () => {
    draw.mockReset();
    draw.mockResolvedValueOnce({
      count: 3,
      suggestion: externalSuggestion(42),
    });
    fetchSuggestion.mockImplementation((body: { gameId: number }) =>
      Promise.resolve(externalSuggestion(body.gameId)),
    );

    renderModal();

    fireEvent.click(
      await screen.findByRole("button", { name: /draw a game/i }),
    );

    expect(await screen.findByText("Dishonored")).toBeInTheDocument();
    expect(await screen.findByText("Outside your library")).toBeInTheDocument();
    expect(screen.getByText("Available on PC")).toBeInTheDocument();
    expect(screen.queryByText("You own it on PC")).toBeNull();
    expect(screen.queryByText(/Planned since/)).toBeNull();
    expect(
      screen.getByText("Similar to Sekiro, from your library"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /start playing/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /add to library/i }));

    const editModal = screen.getByTestId("collection-entry-edit-modal");
    expect(editModal.getAttribute("data-opened")).toBe("true");
    expect(editModal.getAttribute("data-game-id")).toBe("42");
    // The picker stays open behind the edit modal.
    expect(screen.getByText("Your next playthrough")).toBeInTheDocument();
  });

  it("drives the duel bracket with arrow keys and Space from a focused card", async () => {
    renderModal();

    fireEvent.click(await screen.findByRole("button", { name: /duel of 8/i }));
    expect(
      await screen.findByText("Which one would you play today?"),
    ).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuemax",
      "3",
    );

    const leftCard = screen.getByRole("button", { name: /Dishonored/ });
    leftCard.focus();
    fireEvent.keyDown(leftCard, { key: "ArrowLeft", code: "ArrowLeft" });

    await waitFor(() =>
      expect(screen.getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "2",
      ),
    );
    expect(
      screen.getByRole("button", { name: /Deathloop/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Mooncrash/ }),
    ).toBeInTheDocument();

    const skipButton = screen.getByRole("button", { name: "Neither one" });
    skipButton.focus();
    fireEvent.keyDown(skipButton, { key: " ", code: "Space" });

    expect(
      await screen.findByText("Your next playthrough"),
    ).toBeInTheDocument();
    expect(await screen.findByText("Dishonored")).toBeInTheDocument();
  });

  it("follows ArrowRight once per press and ignores repeated keydowns", async () => {
    renderModal();

    fireEvent.click(await screen.findByRole("button", { name: /duel of 8/i }));
    await screen.findByText("Which one would you play today?");

    fireEvent.keyDown(document.body, { key: "ArrowRight", code: "ArrowRight" });
    await waitFor(() =>
      expect(screen.getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "2",
      ),
    );
    expect(
      screen.getByRole("button", { name: /Deathloop/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Mooncrash/ }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document.body, {
      key: "ArrowRight",
      code: "ArrowRight",
      repeat: true,
    });
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "2",
    );
    expect(
      screen.queryByRole("button", { name: /Prey/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Deathloop/ }),
    ).toBeInTheDocument();

    fireEvent.keyUp(document.body, { key: "ArrowRight", code: "ArrowRight" });
    fireEvent.keyDown(document.body, { key: "ArrowRight", code: "ArrowRight" });
    await waitFor(() =>
      expect(screen.getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "3",
      ),
    );
  });
});
