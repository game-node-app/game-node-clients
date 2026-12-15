import { describe, expect, it } from "vitest";
import {
  formatHomeV5GuildContractProgress,
  getHomeV5GuildFirstShelfProgress,
  getHomeV5GuildProgressBlocks,
  pickHomeV5GuildContracts,
  resolveHomeV5GuildState,
} from "../../../../../packages/ui/src/components/home/v5/guild/guildHomeModel";
import {
  getHomeV5UnprocessedGamesCount,
  isHomeV5NearAchievement,
  isHomeV5OnboardingResumable,
  normalizeHomeV5OnboardingStep,
  pickHomeV5NearAchievement,
  resolveHomeV5Shortcut,
} from "../../../../../packages/ui/src/components/home/v5/shortcut/shortcutModel";

describe("HomeV5Guild state selection", () => {
  it("shows the visitor state only for guests when Guild access is public", () => {
    expect(
      resolveHomeV5GuildState({
        signedIn: false,
        accessMode: "public",
        hasAccess: false,
      }),
    ).toBe("visitor");
    expect(
      resolveHomeV5GuildState({
        signedIn: false,
        accessMode: "supporters",
        hasAccess: false,
      }),
    ).toBe("hidden");
    expect(
      resolveHomeV5GuildState({
        signedIn: false,
        accessMode: undefined,
      }),
    ).toBe("hidden");
  });

  it("hides itself for signed-in users without Guild access", () => {
    expect(
      resolveHomeV5GuildState({
        signedIn: true,
        accessMode: "supporters",
        hasAccess: false,
        libraryTotal: 10,
      }),
    ).toBe("hidden");
    expect(
      resolveHomeV5GuildState({
        signedIn: true,
        accessMode: "public",
        hasAccess: false,
        libraryTotal: 0,
      }),
    ).toBe("hidden");
  });

  it("puts the first visit above every contract state while the shelf has fewer than 5 games", () => {
    expect(
      resolveHomeV5GuildState({
        signedIn: true,
        accessMode: "supporters",
        hasAccess: true,
        libraryTotal: 2,
        activeContracts: [{ status: "ready_to_claim" }],
      }),
    ).toBe("firstVisit");
    expect(
      resolveHomeV5GuildState({
        signedIn: true,
        hasAccess: true,
        libraryTotal: 4,
        activeContracts: [{ status: "active" }],
      }),
    ).toBe("firstVisit");
  });

  it("prioritizes ready_to_claim over active contracts and always ends in none", () => {
    expect(
      resolveHomeV5GuildState({
        signedIn: true,
        hasAccess: true,
        libraryTotal: 5,
        activeContracts: [{ status: "active" }, { status: "ready_to_claim" }],
      }),
    ).toBe("ready");
    expect(
      resolveHomeV5GuildState({
        signedIn: true,
        hasAccess: true,
        libraryTotal: 5,
        activeContracts: [{ status: "active" }],
      }),
    ).toBe("active");
    expect(
      resolveHomeV5GuildState({
        signedIn: true,
        hasAccess: true,
        libraryTotal: 5,
        activeContracts: [],
      }),
    ).toBe("none");
    expect(
      resolveHomeV5GuildState({
        signedIn: true,
        hasAccess: true,
        libraryTotal: 5,
        activeContracts: [{ status: "completed" }, { status: "expired" }],
      }),
    ).toBe("none");
  });

  it("computes the 10-block bar rounded and clamped", () => {
    expect(getHomeV5GuildProgressBlocks(2, 5)).toBe(4);
    expect(getHomeV5GuildProgressBlocks(168, 240)).toBe(7);
    expect(getHomeV5GuildProgressBlocks(0, 1)).toBe(0);
    expect(getHomeV5GuildProgressBlocks(99, 4)).toBe(10);
    expect(getHomeV5GuildProgressBlocks(-5, 4)).toBe(0);
    expect(getHomeV5GuildProgressBlocks(1, 0)).toBe(0);
  });

  it("clamps the first-shelf achievement progress to 0..5", () => {
    expect(getHomeV5GuildFirstShelfProgress(undefined)).toBe(0);
    expect(getHomeV5GuildFirstShelfProgress(2)).toBe(2);
    expect(getHomeV5GuildFirstShelfProgress(-1)).toBe(0);
    expect(getHomeV5GuildFirstShelfProgress(8)).toBe(5);
  });

  it("formats log_playtime progress from server minutes into hours", () => {
    const progress = formatHomeV5GuildContractProgress(
      {
        objectiveType: "log_playtime",
        progressCurrent: 168,
        progressTarget: 240,
      } as never,
      "pt-BR",
    );

    expect(progress).toEqual({
      blocks: 7,
      current: "2,8",
      target: "4",
      unit: "hours",
    });
  });

  it("keeps counted objectives as plain numbers", () => {
    const progress = formatHomeV5GuildContractProgress(
      {
        objectiveType: "write_review",
        progressCurrent: 0,
        progressTarget: 1,
      } as never,
      "pt-BR",
    );

    expect(progress).toEqual({
      blocks: 0,
      current: "0",
      target: "1",
      unit: "count",
    });
  });

  it("puts the ready contract first and caps the card at two orders", () => {
    const contracts = [
      { id: "a", status: "active" },
      { id: "b", status: "ready_to_claim" },
      { id: "c", status: "active" },
      { id: "d", status: "ready_to_claim" },
    ];

    expect(
      pickHomeV5GuildContracts(contracts, "ready").map((it) => it.id),
    ).toEqual(["b", "d"]);
    expect(
      pickHomeV5GuildContracts(contracts, "active").map((it) => it.id),
    ).toEqual(["a", "c"]);
  });
});

describe("HomeV5ContextualShortcut priority", () => {
  it("never shows a shortcut to visitors", () => {
    expect(
      resolveHomeV5Shortcut({
        userId: undefined,
        onboarding: { status: "in_progress", step: "identity" },
        unprocessedGames: 4,
        nearAchievement: {
          achievementId: "a",
          name: "Feat",
          value: 9,
          nextThreshold: 10,
        },
      }),
    ).toBeNull();
  });

  it("resumes onboarding for every resumable status until dismissed", () => {
    for (const status of ["not_started", "in_progress", "skipped"]) {
      expect(isHomeV5OnboardingResumable(status)).toBe(true);
      expect(
        resolveHomeV5Shortcut({
          userId: "user-1",
          onboarding: { status, step: "identity" },
          resumeCardDismissed: false,
          unprocessedGames: 6,
        }),
      ).toEqual({
        kind: "onboarding",
        step: "identity",
        icon: "user",
        href: "/wizard/init",
        absolute: true,
      });
    }

    expect(isHomeV5OnboardingResumable("completed")).toBe(false);
    expect(
      resolveHomeV5Shortcut({
        userId: "user-1",
        onboarding: { status: "completed", step: "done" },
        unprocessedGames: 6,
      }),
    ).toMatchObject({ kind: "import", count: 6 });
    expect(
      resolveHomeV5Shortcut({
        userId: "user-1",
        onboarding: { status: "in_progress", step: "stores" },
        resumeCardDismissed: true,
        unprocessedGames: 6,
      }),
    ).toMatchObject({ kind: "import", count: 6 });
  });

  it("normalizes the onboarding step copy", () => {
    expect(normalizeHomeV5OnboardingStep("identity")).toBe("identity");
    expect(normalizeHomeV5OnboardingStep("stores")).toBe("stores");
    expect(normalizeHomeV5OnboardingStep("unknown")).toBe("identity");
    expect(normalizeHomeV5OnboardingStep(undefined)).toBe("identity");
  });

  it("shows the import shortcut before an almost-there achievement", () => {
    expect(
      resolveHomeV5Shortcut({
        userId: "user-1",
        onboarding: { status: "completed", step: "done" },
        unprocessedGames: 3,
        nearAchievement: {
          achievementId: "photographer",
          name: "Fotógrafo",
          value: 23,
          nextThreshold: 25,
        },
      }),
    ).toEqual({
      kind: "import",
      count: 3,
      icon: "download",
      href: "/importer",
      absolute: false,
    });
  });

  it("sums unprocessedCount across connections and ignores empty ones", () => {
    expect(
      getHomeV5UnprocessedGamesCount([
        { unprocessedCount: 4 },
        { unprocessedCount: 0 },
        { unprocessedCount: null },
        { unprocessedCount: 2 },
        {},
      ]),
    ).toBe(6);
    expect(getHomeV5UnprocessedGamesCount(undefined)).toBe(0);
  });

  it("falls back to the almost-there achievement and links to the achievements page", () => {
    expect(
      resolveHomeV5Shortcut({
        userId: "user-1",
        onboarding: { status: "completed", step: "done" },
        unprocessedGames: 0,
        nearAchievement: {
          achievementId: "photographer",
          name: "Fotógrafo",
          value: 23,
          nextThreshold: 25,
          metric: "reviews_written",
        },
      }),
    ).toEqual({
      kind: "achievement",
      achievementId: "photographer",
      name: "Fotógrafo",
      value: 23,
      nextThreshold: 25,
      metric: "reviews_written",
      icon: "trophy",
      href: "/achievements/user-1",
      absolute: false,
    });
  });

  it("renders nothing when nothing qualifies", () => {
    expect(
      resolveHomeV5Shortcut({
        userId: "user-1",
        onboarding: { status: "completed", step: "done" },
        unprocessedGames: 0,
      }),
    ).toBeNull();
  });

  it("requires 90% or more of the next tier and excludes completed tiers", () => {
    expect(
      isHomeV5NearAchievement({
        achievementId: "a",
        value: 9,
        nextThreshold: 10,
      }),
    ).toBe(true);
    expect(
      isHomeV5NearAchievement({
        achievementId: "a",
        value: 8,
        nextThreshold: 10,
      }),
    ).toBe(false);
    expect(
      isHomeV5NearAchievement({
        achievementId: "a",
        value: 10,
        nextThreshold: 10,
      }),
    ).toBe(false);
    expect(
      isHomeV5NearAchievement({
        achievementId: "a",
        value: 5,
        nextThreshold: null,
      }),
    ).toBe(false);

    const picked = pickHomeV5NearAchievement(
      [
        { achievementId: "almost", value: 23, nextThreshold: 25 },
        { achievementId: "closer", value: 19, nextThreshold: 20 },
        { achievementId: "far", value: 8, nextThreshold: 10 },
        { achievementId: "done", value: 5, nextThreshold: 5 },
        { achievementId: "hidden", value: 99, nextThreshold: 100 },
      ],
      (id) => id !== "hidden",
    );

    expect(picked?.achievementId).toBe("closer");
  });
});
