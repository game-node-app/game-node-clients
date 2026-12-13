// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { TFunction } from "i18next";
import {
  OnboardingFocusMode,
  OnboardingStatus,
  OnboardingStep as ApiOnboardingStep,
  type OnboardingCompletionDto,
} from "@repo/wrapper/server";
import {
  buildDoneStats,
  formatDoneCount,
  formatDoneHours,
  formatProfileAddress,
  getDoneMilestone,
  getXpCountValue,
  isProfileShareable,
} from "../../../../../packages/ui/src/components/onboarding/done/doneModel";
import {
  buildShareSummary,
  SHARE_CARD_MAX_COVERS,
  toShareCardCovers,
} from "../../../../../packages/ui/src/components/onboarding/share/shareCardModel";

function completion(
  overrides: Partial<OnboardingCompletionDto> = {},
): OnboardingCompletionDto {
  return {
    state: {
      status: OnboardingStatus.COMPLETED,
      step: ApiOnboardingStep.DONE,
      focusModes: [OnboardingFocusMode.TRACK],
      completedAt: "2026-02-01T00:00:00.000Z",
    },
    totalGames: 4,
    milestone: {
      achievementId: "first-shelf",
      unlocked: false,
      justUnlocked: false,
      expReward: 150,
      requiredGames: 5,
    },
    level: { currentLevel: 1, currentLevelExp: 0, levelUpExpCost: 100 },
    ...overrides,
  };
}

const LABELS = {
  games: "Games",
  hours: "Hours",
  achievements: "Achievements",
};

describe("done stats", () => {
  it("leaves out every stat the server did not answer with", () => {
    expect(buildDoneStats({}, LABELS, "en")).toEqual([]);
    expect(
      buildDoneStats({ totalGames: 5, hours: null }, LABELS, "en"),
    ).toEqual([{ label: "Games", value: "5" }]);
  });

  it("formats counts and hours with the active language", () => {
    expect(formatDoneCount(1420, "pt-BR")).toBe("1.420");
    expect(formatDoneHours(1420, "en")).toBe("1,420h");
    expect(
      buildDoneStats(
        { totalGames: 184, hours: 1420, achievements: 12 },
        LABELS,
        "en",
      ),
    ).toEqual([
      { label: "Games", value: "184" },
      { label: "Hours", value: "1,420h" },
      { label: "Achievements", value: "12" },
    ]);
  });
});

describe("done milestone", () => {
  it("has nothing to show without a completion", () => {
    expect(getDoneMilestone(null)).toBeNull();
  });

  it("reports the remaining games while the milestone is locked", () => {
    const milestone = getDoneMilestone(completion({ totalGames: 2 }));

    expect(milestone).toMatchObject({
      unlocked: false,
      justUnlocked: false,
      remaining: 3,
      levelUp: false,
    });
  });

  it("celebrates once: justUnlocked drives the level-up line, a refresh does not", () => {
    const first = getDoneMilestone(
      completion({
        totalGames: 6,
        milestone: {
          achievementId: "first-shelf",
          unlocked: true,
          justUnlocked: true,
          expReward: 150,
          requiredGames: 5,
        },
        level: { currentLevel: 2, currentLevelExp: 40, levelUpExpCost: 200 },
      }),
    );

    expect(first).toMatchObject({
      unlocked: true,
      justUnlocked: true,
      levelUp: true,
      remaining: 0,
    });

    const refreshed = getDoneMilestone(
      completion({
        totalGames: 6,
        milestone: {
          achievementId: "first-shelf",
          unlocked: true,
          justUnlocked: false,
          expReward: 150,
          requiredGames: 5,
        },
        level: { currentLevel: 2, currentLevelExp: 40, levelUpExpCost: 200 },
      }),
    );

    expect(refreshed?.justUnlocked).toBe(false);
    expect(refreshed?.levelUp).toBe(false);
  });

  it("keeps the level-up line off when the first completion stays on level 1", () => {
    const milestone = getDoneMilestone(
      completion({
        milestone: {
          achievementId: "first-shelf",
          unlocked: true,
          justUnlocked: true,
          expReward: 150,
          requiredGames: 5,
        },
      }),
    );

    expect(milestone?.levelUp).toBe(false);
  });
});

describe("XP count-up", () => {
  it("runs from zero to the reward and stops there", () => {
    expect(getXpCountValue(150, 0)).toBe(0);
    expect(getXpCountValue(150, 900)).toBe(150);
    expect(getXpCountValue(150, 5000)).toBe(150);
    expect(getXpCountValue(0, 10)).toBe(0);

    const halfway = getXpCountValue(150, 450);
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(150);
  });
});

describe("public address", () => {
  it("is only linkable when someone else can see the shelf", () => {
    expect(isProfileShareable("public")).toBe(true);
    expect(isProfileShareable("followers")).toBe(true);
    expect(isProfileShareable("private")).toBe(false);
    expect(isProfileShareable(undefined)).toBe(false);
  });

  it("reads without the protocol or a trailing slash", () => {
    expect(formatProfileAddress("https://gamenode.app/cassio")).toBe(
      "gamenode.app/cassio",
    );
    expect(formatProfileAddress("http://gamenode.app/cassio/")).toBe(
      "gamenode.app/cassio",
    );
  });
});

const fakeT = ((key: string, options?: Record<string, unknown>) => {
  if (key === "onboarding.common.games") return `${options?.count} games`;
  if (key === "onboarding.common.hours") return `${options?.hours} h`;
  if (key === "onboarding.common.achievements")
    return `${options?.count} achievements`;
  return key;
}) as unknown as TFunction;

describe("share card", () => {
  it("summarizes only the real stats", () => {
    expect(buildShareSummary({ games: 184 }, fakeT, "en")).toBe("184 games");
    expect(
      buildShareSummary(
        { games: 184, hours: 1420, achievements: 12 },
        fakeT,
        "en",
      ),
    ).toBe("184 games · 1,420 h · 12 achievements");
    expect(buildShareSummary({}, fakeT, "en")).toBe("");
  });

  it("caps the covers at the card's shelf", () => {
    const covers = Array.from({ length: 5 }, (_, index) => ({
      id: index,
      url: `cover-${index}.jpg`,
      name: `Game ${index}`,
    }));

    expect(toShareCardCovers(covers)).toHaveLength(SHARE_CARD_MAX_COVERS);
    expect(toShareCardCovers(covers)[0].url).toBe("cover-0.jpg");
  });
});
