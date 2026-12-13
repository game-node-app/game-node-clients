import { Button } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useI18nContext, useTranslation } from "@repo/locales";
import { IconArrowRight, IconShare } from "@tabler/icons-react";
import { useAllObtainedAchievements } from "#@/components/achievement/hooks/useAllObtainedAchievements";
import { getAchievementText } from "#@/components/achievement/util/achievementDefinitionText";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useDailyToday } from "#@/components/daily/hooks/useDailyToday";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { getProfilePublicUrl } from "#@/components/profile/util/profileUrl";
import { cn, useRouter } from "#@/util";
import { useOnboarding } from "../context/OnboardingProvider";
import { CopyableAddress } from "../done/CopyableAddress";
import {
  buildDoneStats,
  formatProfileAddress,
  getDoneMilestone,
  isProfileShareable,
} from "../done/doneModel";
import { useXpCountUp } from "../done/useXpCountUp";
import { MilestoneBanner } from "../primitives/MilestoneBanner";
import { PlayerPassport } from "../primitives/PlayerPassport";
import { StickyActionBar } from "../primitives/StickyActionBar";
import { ShareShelfCardModal } from "../share/ShareShelfCardModal";
import { buildShareSummary, toShareCardCovers } from "../share/shareCardModel";
import classes from "../done/done.module.css";

/**
 * Celebration screen. Everything it shows comes from the completion answer or
 * the viewer's real data; after a refresh the idempotent completion reports
 * `justUnlocked: false`, so the XP burst and the count-up only happen once.
 */
export function DoneStep() {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const router = useRouter();
  const userId = useUserId();
  const { completion, profilePreview, covers, isCompact } = useOnboarding();
  const profileQuery = useUserProfile(userId);
  const library = useLibrarySummary({
    ownerId: userId,
    facets: ["favorites", "totalPlaytime"],
  });
  const achievements = useAllObtainedAchievements(userId);
  const daily = useDailyToday();
  const [shareOpened, share] = useDisclosure(false);

  const profile = profileQuery.data;
  const username = profilePreview.username || profile?.username || "";
  const milestone = getDoneMilestone(completion);
  const milestoneName = milestone
    ? getAchievementText(
        { id: milestone.achievementId, name: null, description: null },
        t,
      ).name
    : null;
  const xpValue = useXpCountUp(
    milestone?.expReward ?? null,
    milestone?.justUnlocked === true,
  );
  const hours =
    library.data?.totalPlaytime != null
      ? Math.round(library.data.totalPlaytime / 3600)
      : null;
  // The full subtitle promises synced hours and a milestone, so it needs both.
  const hasFullStory = milestone?.unlocked === true && (hours ?? 0) > 0;
  const achievementCount = achievements.data?.length ?? null;
  const stats = buildDoneStats(
    {
      totalGames: completion?.totalGames ?? null,
      hours,
      achievements: achievementCount,
    },
    {
      games: t("onboarding.common.statGamesShort"),
      hours: t("onboarding.common.statHoursShort"),
      achievements: t("onboarding.common.statAchievements"),
    },
    language,
  );

  const address =
    profile && isProfileShareable(profile.libraryVisibility)
      ? getProfilePublicUrl(profile)
      : null;
  const visibilityTitle = profile
    ? t(
        `onboarding.preferences.visibility.${profile.libraryVisibility}.title` as never,
      )
    : null;
  const addressLabel =
    [address ? formatProfileAddress(address) : null, visibilityTitle]
      .filter(Boolean)
      .join(" · ") || undefined;

  const dailyNumber = daily.data?.puzzles[0]?.number;
  const heroCovers = covers.slice(0, isCompact ? 3 : 5);

  const summary = buildShareSummary(
    {
      games: completion?.totalGames ?? null,
      hours,
      achievements: achievementCount,
    },
    t,
    language,
  );
  const shareMessage = `${t("onboarding.share.textSummary", { summary })}${
    address ? ` ${address}` : ""
  }`;
  const shareModel = {
    username,
    tagline: t("onboarding.share.cardTagline"),
    levelLabel: milestone
      ? t("onboarding.common.levelShort", { level: milestone.level })
      : null,
    address: address ? formatProfileAddress(address) : null,
    stats: stats.map((stat) => ({
      label: stat.label,
      value: String(stat.value),
    })),
    covers: toShareCardCovers(covers),
    milestoneLabel:
      milestone?.unlocked && milestoneName
        ? t("onboarding.done.milestoneUnlockedCompact", { name: milestoneName })
        : milestone?.unlocked
          ? t("onboarding.done.milestoneUnlockedGeneric")
          : null,
    xpLabel: milestone?.unlocked
      ? t("onboarding.done.xpReward", { xp: milestone.expReward })
      : null,
    footer: t("onboarding.share.footer"),
    url: address ?? "https://gamenode.app",
  };

  const favorites = library.data?.favorites;
  const levelUpLine = milestone?.levelUp
    ? t("onboarding.done.levelUpLine", { level: milestone.level })
    : null;
  // The narrow card keeps the reward itself; the sentence needs the wide one.
  const compactMilestoneDescription = milestone
    ? [t("onboarding.done.xpReward", { xp: xpValue }), levelUpLine]
        .filter(Boolean)
        .join(" · ")
    : null;
  const milestoneDescription = milestone
    ? [
        favorites != null
          ? t("onboarding.done.milestoneDescription", {
              games: milestone.totalGames,
              count: favorites,
            })
          : t("onboarding.done.milestoneDescriptionGames", {
              games: milestone.totalGames,
            }),
        levelUpLine,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  const milestoneBanner =
    milestone?.unlocked && milestoneDescription ? (
      <MilestoneBanner
        state="unlocked"
        title={
          milestoneName
            ? t(
                isCompact
                  ? "onboarding.done.milestoneUnlockedCompact"
                  : "onboarding.done.milestoneUnlocked",
                { name: milestoneName },
              )
            : t("onboarding.done.milestoneUnlockedGeneric")
        }
        description={
          (isCompact && compactMilestoneDescription) || milestoneDescription
        }
        trailing={
          isCompact ? undefined : (
            <span className={classes.xpPill}>
              {t("onboarding.done.xpReward", { xp: xpValue })}
            </span>
          )
        }
      />
    ) : null;

  const lockedMilestone =
    milestone && !milestone.unlocked ? (
      <MilestoneBanner
        state="progress"
        title={t("onboarding.done.milestoneLockedTitle")}
        description={t("onboarding.done.milestoneRemaining", {
          count: milestone.remaining,
          name: milestoneName ?? t("onboarding.done.milestoneNameFallback"),
        })}
      />
    ) : null;

  const primary = (
    <Button
      color="brand"
      radius="md"
      size="md"
      rightSection={<IconArrowRight size={16} aria-hidden />}
      onClick={() => void router.push("/home", { absolute: true })}
    >
      {t("onboarding.done.cta")}
    </Button>
  );

  const dailyButton =
    typeof dailyNumber === "number" ? (
      <Button
        variant="default"
        radius="md"
        size="md"
        onClick={() => void router.push("/daily", { absolute: true })}
      >
        {t("onboarding.done.dailyCta", { number: dailyNumber })}
      </Button>
    ) : null;

  return (
    <div className={cn(classes.done, isCompact && classes.doneCompact)}>
      <header className={classes.header}>
        <h1 className={classes.title}>
          {!isCompact && username
            ? t("onboarding.done.title", { username })
            : t("onboarding.done.titleCompact")}
        </h1>
        {completion && !isCompact ? (
          <p className={classes.subtitle}>
            {address
              ? t(
                  hasFullStory
                    ? "onboarding.done.subtitle"
                    : "onboarding.done.subtitleGrowing",
                  { url: formatProfileAddress(address) },
                )
              : t(
                  hasFullStory
                    ? "onboarding.done.subtitleNoAddress"
                    : "onboarding.done.subtitleGrowingNoAddress",
                )}
          </p>
        ) : null}
      </header>

      <PlayerPassport
        size={isCompact ? "stage" : "hero"}
        className={cn(
          classes.passport,
          isCompact && classes.compactPassport,
          milestone?.justUnlocked && classes.celebration,
        )}
        avatar={<UserAvatar userId={userId} radius="xl" />}
        username={username}
        level={milestone?.level}
        addressLabel={addressLabel}
        stats={stats}
        covers={heroCovers}
        emptySlots={heroCovers.length === 0 ? (isCompact ? 3 : 5) : 0}
        footer={milestoneBanner}
      />

      {lockedMilestone}

      <div className={classes.notices}>
        {address ? <CopyableAddress url={address} /> : null}
        {isCompact ? (
          <Button
            variant="subtle"
            radius="md"
            size="compact-md"
            leftSection={<IconShare size={16} aria-hidden />}
            onClick={share.open}
          >
            {t("onboarding.done.shareCompact")}
          </Button>
        ) : null}
      </div>

      {isCompact ? (
        <StickyActionBar className={classes.ctaBar}>
          {primary}
          {dailyButton}
        </StickyActionBar>
      ) : (
        <div className={classes.actions}>
          {primary}
          {dailyButton}
          <Button variant="subtle" radius="md" size="md" onClick={share.open}>
            {t("onboarding.done.shareCta")}
          </Button>
        </div>
      )}

      <ShareShelfCardModal
        opened={shareOpened}
        onClose={share.close}
        model={shareModel}
        message={shareMessage}
      />
    </div>
  );
}
