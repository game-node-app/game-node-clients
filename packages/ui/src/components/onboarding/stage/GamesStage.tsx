import { useTranslation } from "@repo/locales";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { ONBOARDING_FAVORITE_LIMIT } from "../constants";
import { useOnboarding } from "../context/OnboardingProvider";
import { useGenreLabel } from "../games/useGenreLabel";
import { computeTasteDna } from "../games/util";
import { MilestoneBanner } from "../primitives/MilestoneBanner";
import { PlayerPassport } from "../primitives/PlayerPassport";
import { StageFrame } from "../primitives/StageFrame";
import type { OnboardingCover } from "../types";
import classes from "./GamesStage.module.css";

/**
 * Living stage of the games step: the hero art of the favourite, the shelf
 * filling up with the picks (favourites first), the taste DNA of their real
 * genres and the milestone progress. Nothing is shown before there is a pick.
 */
export function GamesStage() {
  const { t } = useTranslation();
  const genreLabel = useGenreLabel();
  const userId = useUserId();
  const { picks, profilePreview } = useOnboarding();

  const favorite = picks.find((pick) => pick.isFavorite) ?? picks[0] ?? null;
  const heroArt = favorite?.heroUrl ?? favorite?.coverUrl ?? null;

  const orderedPicks = [
    ...picks.filter((pick) => pick.isFavorite),
    ...picks.filter((pick) => !pick.isFavorite),
  ];
  const covers: OnboardingCover[] = orderedPicks.slice(0, 5).flatMap((pick) => {
    const url = pick.coverUrl ?? pick.heroUrl;

    return url ? [{ id: pick.gameId, url, name: pick.name }] : [];
  });

  const dna = computeTasteDna(picks);
  const tasteTags = dna.map((entry) =>
    t("onboarding.stage.dnaTag", {
      genre: genreLabel(entry.genre),
      percent: entry.percent,
    }),
  );

  const markedCount = picks.length;
  const recommendationsUnlocked = markedCount >= ONBOARDING_FAVORITE_LIMIT;
  const username =
    profilePreview.username || t("onboarding.identity.usernamePlaceholder");

  return (
    <StageFrame imageUrl={heroArt}>
      <div className={classes.stage}>
        {favorite ? (
          <div className={classes.hero}>
            {favorite.isFavorite ? (
              <span className={classes.favoriteBadge}>
                {t("onboarding.stage.heroFavoriteBadge", { index: 1 })}
              </span>
            ) : null}
            <h2 className={classes.heroName}>{favorite.name}</h2>
            <p className={classes.heroHint}>
              {t("onboarding.stage.heroFavoriteHint")}
            </p>
          </div>
        ) : (
          <div className={classes.emptyHero}>
            <p className={classes.emptyTitle}>
              {t("onboarding.games.emptyShelf")}
            </p>
            <p className={classes.emptyHint}>
              {t("onboarding.stage.shelfWaiting")}
            </p>
          </div>
        )}

        <PlayerPassport
          size="stage"
          className={classes.passport}
          avatar={<UserAvatar userId={userId} radius="xl" />}
          username={username}
          addressLabel={`${t("onboarding.common.usernamePrefix")}${username}`}
          stats={[]}
          covers={covers}
          emptySlots={Math.max(0, 5 - covers.length)}
          tasteTags={tasteTags}
          footer={
            <MilestoneBanner
              title={t("onboarding.games.milestoneTitle")}
              description={
                recommendationsUnlocked
                  ? t("onboarding.games.markedComplete")
                  : t("onboarding.games.markedHint", {
                      count: ONBOARDING_FAVORITE_LIMIT - markedCount,
                    })
              }
              state={recommendationsUnlocked ? "ready" : "progress"}
            />
          }
        />
      </div>
    </StageFrame>
  );
}
