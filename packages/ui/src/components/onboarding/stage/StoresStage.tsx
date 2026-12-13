import { useTranslation } from "@repo/locales";
import { IconPlugConnected } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserLevel } from "#@/components/user-level/hooks/useUserLevel";
import { useOnboarding } from "../context/OnboardingProvider";
import { PlayerPassport } from "../primitives/PlayerPassport";
import { StageFrame } from "../primitives/StageFrame";
import { useOnboardingStores } from "../stores/useOnboardingStores";
import { cn } from "#@/util";
import { usePassportStats } from "./usePassportStats";
import classes from "./StoresStage.module.css";

/**
 * Living stage of the stores step: the real library numbers of the passport,
 * the synced store and the covers of what was just imported. With nothing
 * connected it invites the first connection instead of showing an empty frame.
 */
export function StoresStage() {
  const { t } = useTranslation();
  const userId = useUserId();
  const { covers, profilePreview } = useOnboarding();
  const stores = useOnboardingStores();
  const level = useUserLevel(userId ?? "").data?.currentLevel;
  const stats = usePassportStats(userId);

  const rows = [...stores.primaryStores, ...stores.otherStores];
  // Only a store whose sync actually succeeded (or that never needed one)
  // earns the synced badge; a suspended poll is still a sync in progress.
  const syncedRow = rows.find(
    (row) =>
      row.connection &&
      row.state === "connected" &&
      (Boolean(row.connection.lastSyncedAt) ||
        !row.connection.isImporterViable),
  );
  const hasAnyConnection = rows.some((row) => row.connection != null);
  const username =
    profilePreview.username || t("onboarding.identity.usernamePlaceholder");
  // The frame's shelf holds four covers; the rest of the library stays in the
  // app, not in this preview.
  const shelfCovers = hasAnyConnection ? covers.slice(0, 4) : [];

  return (
    <StageFrame
      header={t("onboarding.stage.header")}
      badge={
        syncedRow ? (
          <span className={classes.syncedBadge}>
            <span className={classes.dot} aria-hidden="true" />
            {t("onboarding.stage.syncedBadge", { store: syncedRow.name })}
          </span>
        ) : undefined
      }
    >
      <div className={classes.stage}>
        <PlayerPassport
          size="stage"
          avatar={<UserAvatar userId={userId} radius="xl" />}
          username={username}
          level={level}
          bio={profilePreview.bio || undefined}
          addressLabel={
            profilePreview.bio
              ? undefined
              : `${t("onboarding.common.usernamePrefix")}${username}`
          }
          stats={stats}
          covers={shelfCovers}
          emptySlots={Math.max(0, 4 - shelfCovers.length)}
        />

        {!hasAnyConnection ? (
          <div
            className={cn(
              classes.invite,
              stores.isLoading && classes.inviteQuiet,
            )}
          >
            <span className={classes.inviteIcon} aria-hidden="true">
              <IconPlugConnected size={18} stroke={1.8} />
            </span>
            <p className={classes.inviteText}>
              {t("onboarding.stores.stageInvite")}
            </p>
          </div>
        ) : null}

        {stores.isPollingSuspended ? (
          <p className={classes.note} aria-live="polite">
            {t("onboarding.stage.backgroundImport")}
          </p>
        ) : null}
      </div>
    </StageFrame>
  );
}
