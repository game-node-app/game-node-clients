// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
  ProfileService,
  WordSearchDuelsService,
} from "@repo/wrapper/server";
import { WordSearchDuelView } from "../../../../../packages/ui/src/components/daily/duel/WordSearchDuelView";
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
// The invite's segmented controls measure themselves.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

beforeEach(() => {
  vi.spyOn(
    WordSearchDuelsService,
    "wordSearchDuelControllerHistoryV1",
  ).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const at = (seconds: number) =>
  new Date(Date.now() + seconds * 1000).toISOString();

const duel = (changes: Record<string, unknown>) => ({
  id: "duel",
  status: "active",
  serverTime: new Date().toISOString(),
  isHost: true,
  joined: true,
  ready: true,
  opponent: { userId: "rival", ready: true, found: 1, cards: 1 },
  open: false,
  hostId: "me",
  expiresAt: at(200),
  startsAt: at(-10),
  endsAt: at(290),
  theme: "Indie",
  rows: ["DOOM", "UAAA", "SAAA", "KAAA"],
  words: [
    { name: "Doom", length: 4, done: false },
    { name: "", length: 4, done: false, hint: "D" },
  ],
  hand: ["freeze"],
  cooldownUntil: null,
  effect: null,
  shielded: false,
  blockedAt: null,
  winnerId: null,
  reason: null,
  ...changes,
});

const render = (state: ReturnType<typeof duel>) => {
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue(
    { userId: "rival", username: "Rival" } as never,
  );
  vi.spyOn(
    WordSearchDuelsService,
    "wordSearchDuelControllerFindOneV1",
  ).mockResolvedValue(state as never);
  renderDaily(<WordSearchDuelView duelId={"duel"} />);
};

describe("WordSearchDuelView", () => {
  it("opens an invite from the first screen", async () => {
    const create = vi
      .spyOn(WordSearchDuelsService, "wordSearchDuelControllerCreateV1")
      .mockResolvedValue(duel({ status: "waiting" }) as never);
    renderDaily(<WordSearchDuelView />);

    fireEvent.click(await screen.findByText("daily.duel.levels.hard"));
    fireEvent.click(screen.getByText("12 × 12"));
    fireEvent.click(screen.getByText("daily.duel.create"));

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({ size: 12, difficulty: "hard" }),
    );
  });

  it("lists past duels on the first screen", async () => {
    vi.spyOn(
      WordSearchDuelsService,
      "wordSearchDuelControllerHistoryV1",
    ).mockResolvedValue([
      {
        id: "old",
        opponentId: "rival",
        winnerId: "me",
        reason: "words",
        found: 6,
        opponentFound: 2,
        theme: "Indie",
        finishedAt: at(-60),
      },
    ] as never);
    renderDaily(<WordSearchDuelView />);

    await screen.findByText("daily.duel.history.won");
    await screen.findByText("daily.duel.history.record:1,0,0");
  });

  it("asks for confirmation before the match", async () => {
    const ready = vi
      .spyOn(WordSearchDuelsService, "wordSearchDuelControllerReadyV1")
      .mockResolvedValue(duel({ status: "waiting" }) as never);
    render(
      duel({ status: "waiting", ready: false, startsAt: null, rows: [] }),
    );

    fireEvent.click(await screen.findByText("daily.duel.ready"));

    await waitFor(() => expect(ready).toHaveBeenCalledWith("duel"));
  });

  it("offers the link, not a dead ready button, while the seat is empty", async () => {
    render(
      duel({
        status: "waiting",
        ready: false,
        opponent: null,
        startsAt: null,
        rows: [],
      }),
    );

    await screen.findByLabelText("daily.duel.linkLabel");
    expect(screen.queryByText("daily.duel.ready")).toBeNull();
  });

  it("plays a card and sends a traced word", async () => {
    const power = vi
      .spyOn(WordSearchDuelsService, "wordSearchDuelControllerUsePowerV1")
      .mockResolvedValue(duel({ hand: [] }) as never);
    const select = vi
      .spyOn(WordSearchDuelsService, "wordSearchDuelControllerSelectV1")
      .mockResolvedValue(duel({ hand: [] }) as never);
    render(duel({}));

    // A hint shows the first letter of a hidden word.
    await screen.findByText("D???");
    fireEvent.click(screen.getByText("daily.duel.cards.freeze.name"));
    await waitFor(() =>
      expect(power).toHaveBeenCalledWith("duel", { card: "freeze" }),
    );
    // The played card is held up for both sides of the story.
    await screen.findByText(/daily\.duel\.youPlayed/);
    const cells = screen
      .getAllByRole("button")
      .filter((button) => button.dataset.cell);
    fireEvent.click(cells[0]);
    fireEvent.click(cells[3]);
    await waitFor(() =>
      expect(select).toHaveBeenCalledWith("duel", { path: [0, 1, 2, 3] }),
    );
  });

  it("ignores a line shorter than four cells", async () => {
    const select = vi
      .spyOn(WordSearchDuelsService, "wordSearchDuelControllerSelectV1")
      .mockResolvedValue(duel({}) as never);
    render(duel({}));

    await screen.findByText("D???");
    const cells = screen
      .getAllByRole("button")
      .filter((button) => button.dataset.cell);
    fireEvent.click(cells[0]);
    fireEvent.click(cells[2]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(select).not.toHaveBeenCalled();
    fireEvent.click(cells[0]);
    fireEvent.click(cells[3]);
    await waitFor(() =>
      expect(select).toHaveBeenCalledWith("duel", { path: [0, 1, 2, 3] }),
    );
    expect(select).toHaveBeenCalledTimes(1);
  });

  it("asks which card to drop with a full hand", async () => {
    const discard = vi
      .spyOn(WordSearchDuelsService, "wordSearchDuelControllerDiscardV1")
      .mockResolvedValue(duel({}) as never);
    render(duel({ hand: ["fog", "freeze", "shuffle"] }));

    await screen.findByText("daily.duel.discardPrompt");
    fireEvent.click(screen.getByText("daily.duel.cards.fog.name"));

    await waitFor(() =>
      expect(discard).toHaveBeenCalledWith("duel", { card: "fog" }),
    );
  });

  it("tells the loser how it ended", async () => {
    render(duel({ status: "finished", winnerId: "rival", reason: "words" }));

    await screen.findByText("daily.duel.result.lost");
    await screen.findByText("daily.duel.reason.words");
  });

  it("counts down the walkover while the rival is away", async () => {
    render(
      duel({
        opponent: {
          userId: "rival",
          ready: true,
          found: 1,
          cards: 1,
          forfeitAt: at(9),
        },
      }),
    );

    expect((await screen.findByRole("alert")).textContent).toContain(
      "daily.duel.opponentAway",
    );
  });
});
