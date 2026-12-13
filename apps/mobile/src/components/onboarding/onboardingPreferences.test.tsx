// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { GamePlatform, PreferredPlatformDto } from "@repo/wrapper/server";
import {
  applyPreferredPlatformToggle,
  buildPlatformChoices,
  getProjectedShelfGames,
  getStageMilestone,
  getStagePreviewModes,
  ONBOARDING_MILESTONE_GAMES,
} from "../../../../../packages/ui/src/components/onboarding/preferences/preferencesModel";

function platform(
  id: number,
  name: string,
  abbreviation: string | null = null,
): GamePlatform {
  return { id, name, abbreviation } as unknown as GamePlatform;
}

function preferred(
  platformId: number,
  enabled: boolean,
  label?: string,
): PreferredPlatformDto {
  return {
    id: platformId + 1000,
    libraryUserId: "user-1",
    platformId,
    platform: platform(platformId, `Platform ${platformId}`),
    enabled,
    label,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  } as unknown as PreferredPlatformDto;
}

const CATALOGUE = [
  platform(4, "Nintendo 64", "N64"),
  platform(167, "PlayStation 5", "PS5"),
  platform(6, "PC (Microsoft Windows)", "PC"),
  platform(48, "PlayStation 4", "PS4"),
  platform(49, "Xbox One", "XONE"),
  platform(3, "Linux", "Linux"),
];

describe("buildPlatformChoices", () => {
  it("puts the common platforms first and keeps the rest alphabetical", () => {
    const choices = buildPlatformChoices(CATALOGUE, []);

    expect(choices.common.map((choice) => choice.platform.id)).toEqual([
      6, 167, 48, 49,
    ]);
    expect(choices.others.map((choice) => choice.label)).toEqual([
      "Linux",
      "N64",
    ]);
  });

  it("moves selected platforms to the front of the common row, even outside the curated list", () => {
    const choices = buildPlatformChoices(CATALOGUE, [
      preferred(48, true),
      preferred(3, true, "Steam Deck"),
    ]);

    expect(choices.common.map((choice) => choice.label)).toEqual([
      "PS4",
      "Steam Deck",
      "PC",
      "PS5",
      "Xbox One",
    ]);
    expect(choices.common.filter((choice) => choice.selected)).toHaveLength(2);
    expect(choices.others.map((choice) => choice.label)).toEqual(["N64"]);
  });

  it("prefers the stored label over the abbreviation", () => {
    const choices = buildPlatformChoices(CATALOGUE, [
      preferred(6, true, "Gaming PC"),
    ]);
    const pc = choices.common.find((choice) => choice.platform.id === 6);

    expect(pc?.label).toBe("Gaming PC");
  });
});

describe("applyPreferredPlatformToggle", () => {
  it("flips an existing preferred platform without touching the others", () => {
    const items = [preferred(6, true), preferred(3, true)];
    const next = applyPreferredPlatformToggle(
      items,
      platform(6, "PC (Microsoft Windows)", "PC"),
      false,
      "user-1",
      "2026-02-01T00:00:00.000Z",
    );

    expect(next.find((item) => item.platformId === 6)?.enabled).toBe(false);
    expect(next.find((item) => item.platformId === 3)?.enabled).toBe(true);
    expect(items.find((item) => item.platformId === 6)?.enabled).toBe(true);
  });

  it("appends a chip that is not stored yet", () => {
    const next = applyPreferredPlatformToggle(
      [],
      platform(167, "PlayStation 5", "PS5"),
      true,
      "user-1",
      "2026-02-01T00:00:00.000Z",
    );

    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ platformId: 167, enabled: true });
  });

  it("does not add a row when disabling something already absent", () => {
    expect(
      applyPreferredPlatformToggle(
        [],
        platform(167, "PlayStation 5", "PS5"),
        false,
        "user-1",
        "2026-02-01T00:00:00.000Z",
      ),
    ).toEqual([]);
  });
});

describe("stage preview helpers", () => {
  it("keeps the frame's card order whatever order the modes were chosen", () => {
    expect(getStagePreviewModes(["community", "track"])).toEqual([
      "track",
      "community",
    ]);
    expect(getStagePreviewModes([])).toEqual([]);
  });

  it("counts the shelf as the larger of the library and the new picks", () => {
    expect(getProjectedShelfGames(12, 3)).toBe(12);
    expect(getProjectedShelfGames(0, 4)).toBe(4);
    expect(getProjectedShelfGames(undefined, 2)).toBe(2);
  });

  it("marks the milestone ready at the required games, with the remaining count", () => {
    expect(getStageMilestone(2)).toEqual({
      state: "progress",
      count: 2,
      total: ONBOARDING_MILESTONE_GAMES,
      remaining: ONBOARDING_MILESTONE_GAMES - 2,
    });
    expect(getStageMilestone(ONBOARDING_MILESTONE_GAMES)).toEqual({
      state: "ready",
      count: ONBOARDING_MILESTONE_GAMES,
      total: ONBOARDING_MILESTONE_GAMES,
      remaining: 0,
    });
    expect(getStageMilestone(30).remaining).toBe(0);
  });
});
