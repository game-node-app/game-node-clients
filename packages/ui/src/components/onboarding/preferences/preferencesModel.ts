import type { GamePlatform, PreferredPlatformDto } from "@repo/wrapper/server";
import type { OnboardingFocusMode } from "../types";

/**
 * Games the inaugural milestone needs before it unlocks. Mirrors the server's
 * `FIRST_SHELF_REQUIRED_GAMES`; the completion request still decides the truth.
 */
export const ONBOARDING_MILESTONE_GAMES = 5;

/**
 * Every-day platforms offered first, in the order the preferences step shows
 * them. IGDB ids: PC, PS5, PS4, Xbox Series X|S, Xbox One, Switch, Switch 2,
 * Android, iOS and Mac. Selected platforms outside this list stay visible
 * before the "more platforms" disclosure.
 */
export const COMMON_PLATFORM_IDS: readonly number[] = [
  6, 167, 48, 169, 49, 130, 508, 34, 39, 14,
];

/** Friendlier names where the IGDB abbreviation is cryptic (XONE, Series X|S). */
const PLATFORM_LABEL_OVERRIDES: Readonly<Record<number, string>> = {
  49: "Xbox One",
  169: "Xbox Series X|S",
};

export interface PlatformChoice {
  platform: GamePlatform;
  /** Preferred-platform label when set, else the platform's abbreviation. */
  label: string;
  selected: boolean;
}

export interface PlatformChoices {
  /** Common platforms plus every selected one, checked ones first. */
  common: PlatformChoice[];
  /** The remaining catalog, alphabetical; reached through the disclosure. */
  others: PlatformChoice[];
}

function getPlatformLabel(
  platform: GamePlatform,
  preferred: PreferredPlatformDto | undefined,
): string {
  const preferredLabel = preferred?.label?.trim();
  if (preferredLabel) return preferredLabel;

  const override = PLATFORM_LABEL_OVERRIDES[platform.id];
  if (override) return override;

  const abbreviation = platform.abbreviation?.trim();
  if (abbreviation) return abbreviation;

  return platform.name;
}

function compareLabels(left: PlatformChoice, right: PlatformChoice) {
  return left.label.localeCompare(right.label);
}

/**
 * Splits the platform catalog into the common chips (selected first) and the
 * rest, so the step can offer a short first row without hiding anything.
 */
export function buildPlatformChoices(
  platforms: GamePlatform[],
  preferred: PreferredPlatformDto[],
): PlatformChoices {
  const byId = new Map(platforms.map((platform) => [platform.id, platform]));
  const preferredById = new Map(
    preferred.map((item) => [item.platformId, item]),
  );
  const toChoice = (platform: GamePlatform): PlatformChoice => ({
    platform,
    label: getPlatformLabel(platform, preferredById.get(platform.id)),
    selected: preferredById.get(platform.id)?.enabled === true,
  });

  const curated = COMMON_PLATFORM_IDS.map((id) => byId.get(id)).filter(
    (platform): platform is GamePlatform => platform != undefined,
  );
  const curatedIds = new Set(curated.map((platform) => platform.id));

  const selectedOutsideCurated = preferred
    .filter((item) => item.enabled && !curatedIds.has(item.platformId))
    .map((item) => byId.get(item.platformId))
    .filter((platform): platform is GamePlatform => platform != undefined);

  const curatedOrder = new Map(
    curated.map((platform, index) => [platform.id, index]),
  );
  const common = [...curated, ...selectedOutsideCurated]
    .map(toChoice)
    .sort((left, right) => {
      const selectedDifference = Number(right.selected) - Number(left.selected);
      if (selectedDifference !== 0) return selectedDifference;

      const leftIndex = curatedOrder.get(left.platform.id) ?? Number.MAX_VALUE;
      const rightIndex =
        curatedOrder.get(right.platform.id) ?? Number.MAX_VALUE;
      if (leftIndex !== rightIndex) return leftIndex - rightIndex;

      return compareLabels(left, right);
    });

  const commonIds = new Set(common.map((choice) => choice.platform.id));
  const others = platforms
    .filter((platform) => !commonIds.has(platform.id))
    .map(toChoice)
    .sort(compareLabels);

  return { common, others };
}

/**
 * Optimistic answer of a chip toggle: flips the stored preferred platform or
 * appends it, so the chips follow the click before the request settles. The
 * synthetic row carries the platform it belongs to, which is what the picker
 * renders; the list is refetched once the mutation settles.
 */
export function applyPreferredPlatformToggle(
  items: PreferredPlatformDto[],
  platform: GamePlatform,
  enabled: boolean,
  userId: string | null | undefined,
  now: string,
): PreferredPlatformDto[] {
  const existing = items.find((item) => item.platformId === platform.id);

  if (existing) {
    return items.map((item) =>
      item.platformId === platform.id ? { ...item, enabled } : item,
    );
  }

  if (!enabled) return items;

  return [
    ...items,
    {
      id: -platform.id,
      libraryUserId: userId ?? "",
      platform,
      platformId: platform.id,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/** Preview cards of the stage, in the order the frame shows them. */
export const STAGE_PREVIEW_MODES = ["backlog", "track", "community"] as const;

export type StagePreviewMode = (typeof STAGE_PREVIEW_MODES)[number];

/** Cards the chosen focus modes switch on, in display order. */
export function getStagePreviewModes(
  modes: OnboardingFocusMode[],
): StagePreviewMode[] {
  return STAGE_PREVIEW_MODES.filter((mode) => modes.includes(mode));
}

/**
 * Games the shelf will hold: what the library already has plus the picks this
 * flow made. The picks are only saved on finish, so both counts are needed.
 */
export function getProjectedShelfGames(
  libraryTotal: number | undefined,
  picksCount: number,
): number {
  return Math.max(libraryTotal ?? 0, picksCount);
}

export interface StageMilestone {
  state: "progress" | "ready";
  count: number;
  total: number;
  remaining: number;
}

/** Milestone banner of the stage preview, from the projected shelf size. */
export function getStageMilestone(shelfGames: number): StageMilestone {
  const count = Math.max(0, shelfGames);

  return {
    state: count >= ONBOARDING_MILESTONE_GAMES ? "ready" : "progress",
    count,
    total: ONBOARDING_MILESTONE_GAMES,
    remaining: Math.max(0, ONBOARDING_MILESTONE_GAMES - count),
  };
}
