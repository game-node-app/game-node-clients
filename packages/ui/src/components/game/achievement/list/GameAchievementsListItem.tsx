import { getAchievementIconUrl } from "#@/components/game/achievement/util/getAchievementIconUrl";
import {
  ACHIEVEMENT_TROPHY_COLORS,
  formatAchievementDate,
  formatAchievementRarity,
  isTrophyType,
} from "#@/components/game/achievement/util/achievementStore";
import { cn } from "#@/util";
import { Image } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { GameAchievementWithObtainedInfo } from "@repo/wrapper/server";
import { IconTrophy } from "@tabler/icons-react";
import { Fragment } from "react";

export interface GameAchievementsListItemProps {
  achievement: GameAchievementWithObtainedInfo;
}

const DETAIL_SEPARATOR = " · ";

const TROPHY_LABEL_KEYS = {
  platinum: "game.page.achievements.trophies.platinum",
  gold: "game.page.achievements.trophies.gold",
  silver: "game.page.achievements.trophies.silver",
  bronze: "game.page.achievements.trophies.bronze",
} as const;

/**
 * Achievement card of the game page (design `Profile/Achievement`): 40x47
 * icon, name, description and a brand-coloured meta line with the rarity, the
 * gamerscore and the obtained date (or the player share of a locked
 * achievement). Locked cards are dimmed as a whole.
 */
const GameAchievementsListItem = ({
  achievement,
}: GameAchievementsListItemProps) => {
  const { t, i18n } = useTranslation();
  const language = i18n?.resolvedLanguage || i18n?.language;
  const trophyType = achievement.psnDetails?.trophyType;
  const rarity =
    achievement.steamDetails?.globalPercentage ??
    achievement.retroAchievementsDetails?.globalPercentage;
  const gamerscore = achievement.xboxDetails?.gamerScore;
  const retroPoints = achievement.retroAchievementsDetails?.points;
  const obtainedAt = achievement.isObtained
    ? formatAchievementDate(achievement.obtainedAt, language)
    : undefined;

  const details: string[] = [];
  if (typeof rarity === "number" && Number.isFinite(rarity)) {
    const percent = formatAchievementRarity(rarity, language);
    details.push(
      achievement.isObtained
        ? `${percent}%`
        : t("game.page.achievements.ownedByPlayers", { percent }),
    );
  }
  if (typeof gamerscore === "number" && Number.isFinite(gamerscore)) {
    details.push(
      t("game.page.achievements.gamerscoreShort", { score: gamerscore }),
    );
  }
  if (typeof retroPoints === "number" && Number.isFinite(retroPoints)) {
    details.push(
      t("game.page.achievements.pointsShort", { points: retroPoints }),
    );
  }
  if (obtainedAt) {
    details.push(t("game.achievement.obtainedAt", { date: obtainedAt }));
  }

  return (
    <article
      className={cn(
        "flex w-full items-center gap-4 rounded-xl border border-solid border-line bg-paper-0 p-4",
      )}
      data-slot="game-achievement"
      data-obtained={achievement.isObtained || undefined}
    >
      {/*
        Locked entries are dimmed like the design, but only the artwork fades:
        the text switches to the muted token so it keeps AA contrast.
      */}
      <div
        className={cn(
          "flex h-[47px] w-10 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-paper-4",
          !achievement.isObtained && "opacity-45 grayscale",
        )}
      >
        {achievement.iconUrl ? (
          <Image
            src={getAchievementIconUrl(achievement.iconUrl)}
            alt={achievement.name}
            className="size-full object-cover"
          />
        ) : (
          <IconTrophy size={20} aria-hidden className="text-dimmed-2" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p
          className={cn(
            "text-[14px] leading-tight font-semibold",
            achievement.isObtained ? "text-foreground" : "text-muted",
          )}
        >
          {achievement.name}
        </p>
        {achievement.description && (
          <p
            className={cn(
              "text-[12px] leading-snug",
              achievement.isObtained ? "text-dimmed-2" : "text-muted",
            )}
          >
            {achievement.description}
          </p>
        )}
        {details.length > 0 && (
          <p
            className={cn(
              "flex flex-wrap items-center text-[12px]",
              achievement.isObtained ? "text-brand-3" : "text-muted",
            )}
          >
            {isTrophyType(trophyType) && (
              <span
                role="img"
                aria-label={t(TROPHY_LABEL_KEYS[trophyType])}
                className="me-1.5 size-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: ACHIEVEMENT_TROPHY_COLORS[trophyType],
                }}
              />
            )}
            {details.map((detail, index) => (
              <Fragment key={`${detail}-${index}`}>
                {index > 0 && <span aria-hidden>{DETAIL_SEPARATOR}</span>}
                <span>{detail}</span>
              </Fragment>
            ))}
          </p>
        )}
      </div>
    </article>
  );
};

export { GameAchievementsListItem };
