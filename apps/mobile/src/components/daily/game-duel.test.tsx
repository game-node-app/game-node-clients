// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
  DailyDuelsService,
  GameRepositoryService,
  ProfileService,
} from "@repo/wrapper/server";
import { GameDuelView } from "../../../../../packages/ui/src/components/daily/duel/GameDuelView";
import { renderDaily, stubMatchMedia } from "./dailyTestUtils";

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "me" }),
);

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${Object.values(options).join(",")}` : key,
    i18n: { language: "en" },
  }),
}));

stubMatchMedia();
// The mode picker and the guess list measure themselves.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

beforeEach(() => {
  vi.spyOn(DailyDuelsService, "dailyDuelControllerHistoryV1").mockResolvedValue(
    [],
  );
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    userId: "rival",
    username: "Rival",
  } as never);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const at = (seconds: number) =>
  new Date(Date.now() + seconds * 1000).toISOString();

const round = (changes: Record<string, unknown> = {}) => ({
  mode: "cover",
  maxAttempts: 6,
  attempts: 0,
  status: "in_progress",
  feedback: [],
  hints: { imageTokens: ["token"], keywords: [] },
  hintAvailable: false,
  hintAt: null,
  ...changes,
});

const answer = (id: number, name: string) => ({
  id,
  name,
  slug: name,
  coverUrl: null,
  year: 2020,
});

const duel = (changes: Record<string, unknown>) => ({
  id: "duel",
  mode: "cover",
  status: "active",
  serverTime: new Date().toISOString(),
  isHost: true,
  joined: true,
  ready: true,
  opponent: { userId: "rival", ready: true, results: ["won"], forfeitAt: null },
  open: false,
  hostId: "me",
  expiresAt: null,
  startsAt: at(-10),
  endsAt: at(290),
  total: 5,
  rounds: [round({ status: "won", answer: answer(1, "Hades") }), round()],
  winnerId: null,
  reason: null,
  ...changes,
});

const render = (state: ReturnType<typeof duel>) => {
  vi.spyOn(DailyDuelsService, "dailyDuelControllerFindOneV1").mockResolvedValue(
    state as never,
  );
  renderDaily(<GameDuelView duelId={"duel"} />);
};

describe("GameDuelView", () => {
  it("opens an invite for the picked mode", async () => {
    const create = vi
      .spyOn(DailyDuelsService, "dailyDuelControllerCreateV1")
      .mockResolvedValue(duel({ status: "waiting" }) as never);
    renderDaily(<GameDuelView />);

    fireEvent.click(await screen.findByText("daily.modes.specs.name"));
    await screen.findByText("daily.duel.games.setup:3,10,10");
    fireEvent.click(screen.getByText("daily.duel.create"));

    await waitFor(() => expect(create).toHaveBeenCalledWith({ mode: "specs" }));
  });

  it("starts on the mode the player came from", async () => {
    renderDaily(<GameDuelView initialMode={"keywords"} />);

    const picked = await screen.findByRole("radio", {
      name: "daily.modes.keywords.name",
    });
    expect((picked as HTMLInputElement).checked).toBe(true);
  });

  it("plays the current game and tells the previous answer", async () => {
    const guess = vi
      .spyOn(DailyDuelsService, "dailyDuelControllerGuessV1")
      .mockResolvedValue(duel({}) as never);
    render(duel({}));

    await screen.findByText("Hades");
    fireEvent.click(screen.getByText("daily.guess.skip"));

    await waitFor(() =>
      expect(guess).toHaveBeenCalledWith("duel", { round: 1, gameId: null }),
    );
  });

  it("waits for the opponent once every game is played", async () => {
    render(
      duel({
        total: 1,
        rounds: [round({ status: "lost", answer: answer(1, "Hades") })],
      }),
    );

    await screen.findByText(/daily\.duel\.games\.waitingOpponent/);
  });

  it("shows every answer once it is over", async () => {
    render(
      duel({
        status: "finished",
        winnerId: "rival",
        reason: "solved",
        rounds: [
          round({ status: "won", answer: answer(1, "Hades") }),
          round({ answer: answer(2, "Celeste") }),
        ],
      }),
    );

    await screen.findByText("daily.duel.result.lost");
    await screen.findByText("daily.duel.reason.solved");
    await screen.findByText("Celeste");
    await screen.findByText("daily.duel.games.unreached");
  });
});
