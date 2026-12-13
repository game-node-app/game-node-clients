// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  planPicksSave,
  removePickFromList,
  togglePickInList,
  updatePickInList,
} from "../../../../../packages/ui/src/components/onboarding/context/onboardingDraft";
import {
  ONBOARDING_AUTO_FAVORITE_LIMIT,
  ONBOARDING_PICK_LIMIT,
} from "../../../../../packages/ui/src/components/onboarding/constants";
import type { OnboardingPick } from "../../../../../packages/ui/src/components/onboarding/types";

function game(id: number) {
  return {
    id,
    name: `Game ${id}`,
    coverUrl: `cover-${id}.jpg`,
    heroUrl: `hero-${id}.jpg`,
    genres: ["RPG"],
  };
}

function pick(gameId: number, overrides: Partial<OnboardingPick> = {}) {
  return {
    gameId,
    name: `Game ${gameId}`,
    coverUrl: null,
    heroUrl: null,
    genres: [],
    status: "finished" as const,
    isFavorite: false,
    existing: null,
    isStatusConfirmed: true,
    ...overrides,
  };
}

describe("togglePickInList", () => {
  it("adds an unselected game as finished and favourites the first one", () => {
    const picks = togglePickInList([], game(1));

    expect(picks).toEqual([
      {
        gameId: 1,
        name: "Game 1",
        coverUrl: "cover-1.jpg",
        heroUrl: "hero-1.jpg",
        genres: ["RPG"],
        status: "finished",
        isFavorite: true,
        existing: null,
        isStatusConfirmed: true,
      },
    ]);
  });

  it("starts an owned game from its own status and favourite", () => {
    const [picked] = togglePickInList([], {
      ...game(4),
      existing: { status: "playing", isFavorite: true },
    });

    expect(picked).toMatchObject({
      status: "playing",
      isFavorite: true,
      existing: { status: "playing", isFavorite: true },
      isStatusConfirmed: true,
    });
  });

  it("marks an owned dropped game as unconfirmed instead of inventing a status", () => {
    const [picked] = togglePickInList([], {
      ...game(5),
      existing: { status: "dropped", isFavorite: false },
    });

    expect(picked).toMatchObject({
      isStatusConfirmed: false,
      isFavorite: false,
    });
  });

  it("favourites a new pick after an owned non-favourite", () => {
    const owned = togglePickInList([], {
      ...game(4),
      existing: { status: "playing", isFavorite: false },
    });
    const picks = togglePickInList(owned, game(2));

    expect(picks.map((entry) => entry.isFavorite)).toEqual([false, true]);
  });

  it("favourites the first 10 newly picked games and leaves subsequent ones unfavourited", () => {
    let picks: OnboardingPick[] = [];

    for (let index = 0; index < ONBOARDING_AUTO_FAVORITE_LIMIT + 2; index += 1) {
      picks = togglePickInList(picks, game(index + 1));
    }

    expect(picks.map((entry) => entry.isFavorite)).toEqual([
      ...Array.from({ length: ONBOARDING_AUTO_FAVORITE_LIMIT }, () => true),
      false,
      false,
    ]);
  });

  it("removes the game on a second tap", () => {
    const picks = togglePickInList(togglePickInList([], game(7)), game(7));

    expect(picks).toEqual([]);
  });

  it("stops adding at the safety cap", () => {
    let picks: OnboardingPick[] = [];

    for (let index = 0; index < ONBOARDING_PICK_LIMIT; index += 1) {
      picks = togglePickInList(picks, game(index + 1));
    }

    const capped = togglePickInList(picks, game(ONBOARDING_PICK_LIMIT + 1));

    expect(capped).toHaveLength(ONBOARDING_PICK_LIMIT);
    expect(capped).toBe(picks);
  });
});

describe("updatePickInList", () => {
  it("patches only the requested game", () => {
    const picks = [pick(1), pick(2)];
    const updated = updatePickInList(picks, 2, {
      status: "playing",
      isFavorite: true,
    });

    expect(updated[0]).toBe(picks[0]);
    expect(updated[1]).toMatchObject({ status: "playing", isFavorite: true });
  });

  it("confirms an unconfirmed owned pick when a status is chosen", () => {
    const [unconfirmed] = togglePickInList([], {
      ...game(5),
      existing: { status: "ongoing", isFavorite: false },
    });
    const [confirmed] = updatePickInList([unconfirmed], 5, {
      status: "planned",
    });

    expect(confirmed).toMatchObject({
      status: "planned",
      isStatusConfirmed: true,
    });
  });

  it("ignores a game that is not picked", () => {
    const picks = [pick(1)];

    expect(updatePickInList(picks, 99, { status: "planned" })).toEqual(picks);
  });
});

describe("removePickFromList", () => {
  it("removes by game id and keeps the rest", () => {
    expect(removePickFromList([pick(1), pick(2)], 1)).toEqual([pick(2)]);
  });
});

describe("planPicksSave", () => {
  it("is a no-op when the draft matches the saved snapshot", () => {
    const saved = [pick(1, { isFavorite: true }), pick(2)];

    expect(planPicksSave(saved, saved, [1, 2])).toEqual({
      hasChanges: false,
      picksToSave: [],
      removedGameIds: [],
    });
  });

  it("reports added games and sends only them", () => {
    const saved = [
      pick(1, { existing: { status: "playing", isFavorite: false } }),
    ];
    const plan = planPicksSave(
      [
        pick(1, { existing: { status: "playing", isFavorite: false } }),
        pick(2),
      ],
      saved,
      [1],
    );

    expect(plan.hasChanges).toBe(true);
    expect(plan.picksToSave.map((entry) => entry.gameId)).toEqual([2]);
    expect(plan.removedGameIds).toEqual([]);
  });

  it("reports status and favourite changes", () => {
    const saved = [pick(1)];

    expect(
      planPicksSave([pick(1, { status: "playing" })], saved, [1]).picksToSave,
    ).toHaveLength(1);
    expect(
      planPicksSave([pick(1, { isFavorite: true })], saved, [1]).picksToSave,
    ).toHaveLength(1);
  });

  it("never re-sends a saved pick that did not change", () => {
    const saved = [pick(1, { status: "playing", isFavorite: true })];
    const plan = planPicksSave(
      [pick(1, { status: "playing", isFavorite: true }), pick(2)],
      saved,
      [1],
    );

    expect(plan.picksToSave.map((entry) => entry.gameId)).toEqual([2]);
  });

  it("leaves an owned game alone when the pick was not edited", () => {
    const owned = pick(1, {
      status: "playing",
      isFavorite: true,
      existing: { status: "playing", isFavorite: true },
    });

    expect(planPicksSave([owned], [], []).hasChanges).toBe(false);
    expect(planPicksSave([owned], [], []).picksToSave).toEqual([]);
  });

  it("sends an owned game only after the user changes its status", () => {
    const owned = pick(1, {
      status: "finished",
      isFavorite: true,
      existing: { status: "playing", isFavorite: true },
    });
    const plan = planPicksSave([owned], [], []);

    expect(plan.picksToSave).toEqual([owned]);
  });

  it("does not send a pick whose owned status cannot be represented", () => {
    const [unconfirmed] = togglePickInList([], {
      ...game(5),
      existing: { status: "dropped", isFavorite: false },
    });

    expect(planPicksSave([unconfirmed], [], []).hasChanges).toBe(false);

    const confirmed = updatePickInList([unconfirmed], 5, { status: "planned" });

    expect(planPicksSave(confirmed, [], []).picksToSave).toHaveLength(1);
  });

  it("deletes only the entries this flow created", () => {
    const saved = [
      pick(1, { existing: { status: "playing", isFavorite: false } }),
      pick(2),
    ];
    const plan = planPicksSave([], saved, [2]);

    expect(plan.hasChanges).toBe(true);
    expect(plan.removedGameIds).toEqual([2]);
  });

  it("never deletes a game that was already in the library", () => {
    const saved = [
      pick(1, { existing: { status: "playing", isFavorite: false } }),
    ];
    const plan = planPicksSave([], saved, []);

    expect(plan.hasChanges).toBe(false);
    expect(plan.removedGameIds).toEqual([]);
  });
});
