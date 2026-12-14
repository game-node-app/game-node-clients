import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import {
  GameAchievementGroupDto,
  GameAchievementWithObtainedInfo,
  UserConnectionDto,
} from "@repo/wrapper/server";

/** Xbox sources that behave as a single platform in the UI. */
export const XBOX_ACHIEVEMENT_SOURCES = [
  GameAchievementGroupDto.source._11,
  GameAchievementGroupDto.source._31,
  GameAchievementGroupDto.source._54,
] as const;

/** PSN trophy kinds, in the order the platform panel lists them. */
export const ACHIEVEMENT_TROPHY_TYPES = [
  "platinum",
  "gold",
  "silver",
  "bronze",
] as const;

export type AchievementTrophyType = (typeof ACHIEVEMENT_TROPHY_TYPES)[number];

// theme-exempt: PlayStation trophy colours are platform brand marks
export const ACHIEVEMENT_TROPHY_COLORS: Record<AchievementTrophyType, string> =
  {
    platinum: "#7a96d1",
    gold: "#cd9a46",
    silver: "#c5c5c5",
    bronze: "#bf6a3a",
  };

export function isTrophyType(
  value: string | undefined,
): value is AchievementTrophyType {
  return ACHIEVEMENT_TROPHY_TYPES.includes(value as AchievementTrophyType);
}

/**
 * Human-readable store name of an achievement group, matching the short brand
 * names the design uses ("PlayStation" instead of "PSN", one name for every
 * Xbox source).
 */
export function getAchievementStoreLabel(
  group: Pick<
    GameAchievementGroupDto,
    "source" | "sourceAbbreviatedName" | "sourceName"
  >,
): string {
  switch (Number(group.source)) {
    case GameAchievementGroupDto.source._1:
      return "Steam";
    case GameAchievementGroupDto.source._5:
      return "GOG";
    case GameAchievementGroupDto.source._36:
      return "PlayStation";
    case GameAchievementGroupDto.source._11:
    case GameAchievementGroupDto.source._31:
      return "Xbox";
    case GameAchievementGroupDto.source._54:
      return "Xbox Game Pass";
    case GameAchievementGroupDto.source._22:
    case GameAchievementGroupDto.source._23:
      return "Amazon Games";
    case GameAchievementGroupDto.source._26:
      return "Epic Games";
    case GameAchievementGroupDto.source._1003:
      return "RetroAchievements";
    default:
      return group.sourceAbbreviatedName || group.sourceName;
  }
}

/**
 * Connection type that imports the achievements of a source, if the user has
 * to link an account for it. Undefined for sources without a connection.
 */
export function getAchievementConnectionType(
  source: GameAchievementGroupDto.source,
): UserConnectionDto.type | undefined {
  switch (Number(source)) {
    case GameAchievementGroupDto.source._1:
      return UserConnectionDto.type.STEAM;
    case GameAchievementGroupDto.source._5:
      return UserConnectionDto.type.GOG;
    case GameAchievementGroupDto.source._36:
      return UserConnectionDto.type.PSN;
    case GameAchievementGroupDto.source._11:
    case GameAchievementGroupDto.source._31:
    case GameAchievementGroupDto.source._54:
      return UserConnectionDto.type.XBOX;
    case GameAchievementGroupDto.source._22:
    case GameAchievementGroupDto.source._23:
      return UserConnectionDto.type.AMAZONGAMES;
    case GameAchievementGroupDto.source._26:
      return UserConnectionDto.type.EPICGAMES;
    case GameAchievementGroupDto.source._1003:
      return UserConnectionDto.type.RETROACHIEVEMENTS;
    default:
      return undefined;
  }
}

export interface AchievementTrophyBreakdown {
  type: AchievementTrophyType;
  total: number;
  obtained: number;
}

export interface AchievementGroupProgress {
  total: number;
  obtained: number;
  /** Obtained share of the group, 0–100. */
  percentage: number;
  /** Sum of the gamerscore of every achievement, when the source has any. */
  gamerscoreTotal: number;
  gamerscoreObtained: number;
  hasGamerscore: boolean;
  trophies: AchievementTrophyBreakdown[];
}

/** Rarity of an achievement (global owner share) or Infinity when unknown. */
function getRarity(achievement: GameAchievementWithObtainedInfo): number {
  const rarity =
    achievement.steamDetails?.globalPercentage ??
    achievement.retroAchievementsDetails?.globalPercentage;
  return typeof rarity === "number" && Number.isFinite(rarity)
    ? rarity
    : Number.POSITIVE_INFINITY;
}

export function getAchievementGroupProgress(
  achievements: GameAchievementWithObtainedInfo[],
): AchievementGroupProgress {
  const total = achievements.length;
  let obtained = 0;
  let gamerscoreTotal = 0;
  let gamerscoreObtained = 0;
  let hasGamerscore = false;
  const trophies = ACHIEVEMENT_TROPHY_TYPES.map((type) => ({
    type,
    total: 0,
    obtained: 0,
  }));
  const trophiesByType = new Map(
    trophies.map((trophy) => [trophy.type, trophy]),
  );

  for (const achievement of achievements) {
    if (achievement.isObtained) obtained += 1;

    const gamerscore = achievement.xboxDetails?.gamerScore;
    if (typeof gamerscore === "number" && Number.isFinite(gamerscore)) {
      hasGamerscore = true;
      gamerscoreTotal += gamerscore;
      if (achievement.isObtained) gamerscoreObtained += gamerscore;
    }

    const trophyType = achievement.psnDetails?.trophyType;
    const trophy = isTrophyType(trophyType)
      ? trophiesByType.get(trophyType)
      : undefined;
    if (trophy) {
      trophy.total += 1;
      if (achievement.isObtained) trophy.obtained += 1;
    }
  }

  return {
    total,
    obtained,
    percentage: total > 0 ? (obtained / total) * 100 : 0,
    gamerscoreTotal,
    gamerscoreObtained,
    hasGamerscore,
    trophies,
  };
}

/** dayjs locale of the UI language (`pt-BR` and `en` are the supported ones). */
export function getAchievementDayjsLocale(
  language: string | undefined,
): string {
  return language?.toLowerCase().startsWith("pt") ? "pt-br" : "en";
}

/** Locale date (`DD/MM/YYYY` in pt-BR, `MM/DD/YYYY` in en) of an obtained date. */
export function formatAchievementDate(
  value: string | null | undefined,
  language: string | undefined,
): string | undefined {
  if (!value) return undefined;

  const date = dayjs(value).locale(getAchievementDayjsLocale(language));
  return date.isValid() ? date.format("L") : undefined;
}

/** Rarity share with at most one decimal ("72,4" in pt-BR, "72.4" in en). */
export function formatAchievementRarity(
  value: number,
  locale: string | undefined,
): string {
  return new Intl.NumberFormat(locale || "en", {
    maximumFractionDigits: 1,
  }).format(value);
}

export type AchievementFilter = "all" | "obtained" | "locked";

/**
 * Obtained achievements first (most recently obtained first), then the locked
 * ones from rarest to most common. Achievements without a known rarity keep
 * their original order after the ones that have it.
 */
export function sortAchievementsForDisplay(
  achievements: GameAchievementWithObtainedInfo[],
): GameAchievementWithObtainedInfo[] {
  const obtainedAt = (achievement: GameAchievementWithObtainedInfo) => {
    if (!achievement.obtainedAt) return Number.NEGATIVE_INFINITY;
    const time = Date.parse(achievement.obtainedAt);
    return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY;
  };

  return achievements
    .map((achievement, index) => ({ achievement, index }))
    .sort((left, right) => {
      if (left.achievement.isObtained !== right.achievement.isObtained) {
        return left.achievement.isObtained ? -1 : 1;
      }

      if (left.achievement.isObtained) {
        const timeDiff =
          obtainedAt(right.achievement) - obtainedAt(left.achievement);
        return timeDiff !== 0 ? timeDiff : left.index - right.index;
      }

      const rarityDiff =
        getRarity(left.achievement) - getRarity(right.achievement);
      return rarityDiff !== 0 ? rarityDiff : left.index - right.index;
    })
    .map(({ achievement }) => achievement);
}

export function filterAchievementsForDisplay(
  achievements: GameAchievementWithObtainedInfo[],
  filter: AchievementFilter,
): GameAchievementWithObtainedInfo[] {
  const sorted = sortAchievementsForDisplay(achievements);
  if (filter === "all") return sorted;

  return sorted.filter((achievement) =>
    filter === "obtained" ? achievement.isObtained : !achievement.isObtained,
  );
}
