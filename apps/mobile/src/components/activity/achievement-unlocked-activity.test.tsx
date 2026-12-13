// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { ActivityResponseDto as Activity } from "@repo/wrapper/server";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import enTranslations from "../../../../../packages/locales/src/translations/json/en.json";
import { ActivityItem } from "../../../../../packages/ui/src/components/activity/item/ActivityItem";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      let val: unknown = enTranslations;
      for (const p of key.split("."))
        val =
          typeof val === "object" && val !== null
            ? (val as Record<string, unknown>)[p]
            : undefined;
      return typeof val === "string"
        ? val.replace(/\{\{(\w+)\}\}/g, (_, k) => String(options?.[k] ?? ""))
        : key;
    },
  }),
}));

vi.mock("../../../../../packages/ui/src/util", () => ({
  Link: ({ children }: import("react").PropsWithChildren) => <a>{children}</a>,
}));

vi.mock("../../../../../packages/ui/src/components", () => {
  const empty = () => ({ data: undefined });
  return {
    AchievementBadge: ({ tier }: { tier?: number }) => (
      <div data-testid="badge">{tier}</div>
    ),
    ActivityItemLikes: () => <div>likes</div>,
    GameRating: () => null,
    ObtainedAchievementActivityContent: () => null,
    UserAvatar: () => null,
    useCollection: empty,
    useCollectionEntry: empty,
    useGame: empty,
    useObtainedGameAchievementActivity: empty,
    usePost: empty,
    useReview: empty,
    useUserProfile: () => ({ data: undefined }),
  };
});

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
});

afterEach(cleanup);

describe("ACHIEVEMENT_UNLOCKED activity", () => {
  it("reads the embedded definition and profile without whole-user achievements", () => {
    render(
      <MantineProvider>
        <ActivityItem
          activity={
            {
              id: "a1",
              type: Activity.type.ACHIEVEMENT_UNLOCKED,
              profileUserId: "u1",
              profile: { userId: "u1", username: "ana", avatar: null },
              obtainedAchievementId: 5,
              obtainedAchievement: {
                achievementId: "horror-critic",
                tier: 2,
                definition: {
                  id: "horror-critic",
                  name: "Horror critic",
                  icon: null,
                },
              },
            } as unknown as Activity
          }
        />
      </MantineProvider>,
    );
    expect(screen.getByText("ana")).toBeTruthy();
    expect(screen.getByText("Unlocked Horror critic tier 2")).toBeTruthy();
    expect(screen.getByTestId("badge").textContent).toBe("2");
    expect(screen.getByText("likes")).toBeTruthy();
  });

  it("renders unknown fallback text when definition is absent", () => {
    render(
      <MantineProvider>
        <ActivityItem
          activity={
            {
              id: "a2",
              type: Activity.type.ACHIEVEMENT_UNLOCKED,
              profileUserId: "u1",
              profile: { userId: "u1", username: "ana", avatar: null },
              obtainedAchievementId: 5,
              obtainedAchievement: {
                achievementId: "horror-critic",
                tier: 2,
              },
            } as unknown as Activity
          }
        />
      </MantineProvider>,
    );
    expect(
      screen.getByText(enTranslations.activity.items.unknown),
    ).toBeTruthy();
    expect(screen.getByTestId("badge").textContent).toBe("2");
  });
});
