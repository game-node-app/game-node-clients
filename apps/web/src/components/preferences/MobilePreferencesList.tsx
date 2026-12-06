import { useTranslation } from "@repo/locales";
import {
  CardSection,
  PreferencesAppearanceItems,
  PreferencesConnectionsItems,
  PreferencesLibraryItems,
  PreferencesMiscItems,
  PreferencesProfileItems,
  PreferencesSignInMethodsItems,
  PreferencesSupporterItems,
  SessionAuth,
} from "@repo/ui";

/**
 * Below `md`: the mobile app's Preferences list (apps/mobile/src/pages/preferences.tsx), built from
 * the same shared rows. Desktop keeps the settings modal.
 */
export default function MobilePreferencesList() {
  const { t } = useTranslation();

  return (
    <SessionAuth>
      <div className="flex flex-col gap-6 px-4 pb-32 pt-2">
        <PreferencesSupporterItems href="/premium" />
        <CardSection title={t("preferences.categories.account")}>
          <PreferencesProfileItems />
          <PreferencesSignInMethodsItems />
        </CardSection>
        <CardSection title={t("mobile.preferences.libraryAndDisplay")}>
          <PreferencesLibraryItems />
          <PreferencesAppearanceItems />
        </CardSection>
        <CardSection title={t("mobile.preferences.platformsAndImport")}>
          <PreferencesConnectionsItems />
        </CardSection>
        <CardSection title={t("mobile.preferences.appsAndTools")}>
          <PreferencesMiscItems />
        </CardSection>
      </div>
    </SessionAuth>
  );
}
