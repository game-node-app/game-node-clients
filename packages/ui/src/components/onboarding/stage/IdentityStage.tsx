import { useMemo } from "react";
import { useTranslation } from "@repo/locales";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useUserLevel } from "#@/components/user-level/hooks/useUserLevel";
import { useOnboarding } from "../context/OnboardingProvider";
import { PassportAvatar } from "../primitives/PassportAvatar";
import { PlayerPassport } from "../primitives/PlayerPassport";
import { StageFrame } from "../primitives/StageFrame";
import { usePassportStats } from "./usePassportStats";
import classes from "../identity/IdentityStage.module.css";

/**
 * Living stage of the identity step: the passport the community will meet,
 * driven by the live preview (name and line typed on the left), the real
 * avatar and level, and the empty slots the first games will fill.
 */
export function IdentityStage() {
  const { t } = useTranslation();
  const userId = useUserId();
  const { covers, profilePreview } = useOnboarding();
  const level = useUserLevel(userId ?? "").data?.currentLevel;
  const stats = usePassportStats(userId);
  const username =
    profilePreview.username || t("onboarding.identity.usernamePlaceholder");

  const sizedCovers = useMemo(
    () =>
      covers.slice(0, 4).map((cover) => ({
        ...cover,
        url: getSafeSizedImageUrl(cover.url, ImageSize.COVER_BIG) ?? cover.url,
      })),
    [covers],
  );

  return (
    <StageFrame header={t("onboarding.stage.header")}>
      <PlayerPassport
        size="stage"
        avatar={<PassportAvatar />}
        username={username}
        level={level}
        bio={profilePreview.bio || undefined}
        stats={stats}
        covers={sizedCovers}
        emptySlots={Math.max(0, 4 - sizedCovers.length)}
      />
      <p className={classes.hint}>{t("onboarding.stage.hintIdentity")}</p>
    </StageFrame>
  );
}
