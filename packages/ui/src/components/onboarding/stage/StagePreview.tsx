import { useTranslation } from "@repo/locales";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useOnboarding } from "../context/OnboardingProvider";
import { PlayerPassport } from "../primitives/PlayerPassport";
import { StageFrame } from "../primitives/StageFrame";

/**
 * Shared living stage of the counted steps: the player passport built only
 * from real draft data (no counters until the library has something to count).
 * Each step's stage file wraps it so the next wave can give them their own
 * character without touching the others.
 */
export function StagePreview() {
  const { t } = useTranslation();
  const userId = useUserId();
  const { covers, picks, profilePreview } = useOnboarding();
  const username =
    profilePreview.username || t("onboarding.identity.usernamePlaceholder");
  const tasteTags = [...new Set(picks.flatMap((pick) => pick.genres))].slice(
    0,
    3,
  );

  return (
    <StageFrame header={t("onboarding.stage.header")}>
      <PlayerPassport
        size={"stage"}
        avatar={<UserAvatar userId={userId} radius="xl" />}
        username={username}
        bio={profilePreview.bio || undefined}
        addressLabel={`${t("onboarding.common.usernamePrefix")}${username}`}
        stats={[]}
        covers={covers}
        emptySlots={4}
        tasteTags={tasteTags}
      />
    </StageFrame>
  );
}
