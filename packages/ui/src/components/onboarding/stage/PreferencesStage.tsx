import { useTranslation } from "@repo/locales";
import { usePreferredPlatforms } from "#@/components/preferred-platform/hooks/usePreferredPlatforms";
import { useLibraryVisibilitySetting } from "#@/components/settings/hooks/useLibraryVisibilitySetting";
import { StageFrame } from "../primitives/StageFrame";
import { PreferencesHomePreview } from "../preferences/PreferencesHomePreview";

/**
 * Living stage of the preferences step: the Home the choices build, labelled
 * with the visibility and the first chosen platforms.
 */
export function PreferencesStage() {
  const { t } = useTranslation();
  const { visibility } = useLibraryVisibilitySetting();
  const preferred = usePreferredPlatforms();
  const platformNames = (preferred.data ?? [])
    .filter((item) => item.enabled)
    .map(
      (item) =>
        item.label?.trim() ||
        item.platform.abbreviation?.trim() ||
        item.platform.name,
    )
    .slice(0, 3);
  const visibilityTitle = t(
    `onboarding.preferences.visibility.${visibility}.title` as never,
  );
  const header =
    platformNames.length > 0
      ? t("onboarding.stage.homePreview", {
          visibility: visibilityTitle,
          platforms: platformNames.join(", "),
        })
      : t("onboarding.stage.homePreviewShort", {
          visibility: visibilityTitle,
        });

  return (
    <StageFrame header={header}>
      <PreferencesHomePreview />
    </StageFrame>
  );
}
