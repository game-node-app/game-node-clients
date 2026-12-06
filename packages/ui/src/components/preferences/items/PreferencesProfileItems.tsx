import { useDisclosure } from "@mantine/hooks";
import {
  SupportedLanguage,
  useI18nContext,
  useTranslation,
} from "@repo/locales";
import { LANGUAGE_OPTIONS } from "#@/components/general/LanguagePickerMenu/LanguageSwitcherMenu";
import { ProfileEditForm } from "#@/components/profile/edit/ProfileEditForm";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { Modal } from "#@/util";
import { IconLanguage, IconUser } from "@tabler/icons-react";
import { CardRow } from "#@/components/preferences/list/CardRow";
import { PreferencesSelect } from "#@/components/preferences/list/PreferencesSelect";

const PreferencesProfileItems = () => {
  const { t } = useTranslation();
  const userId = useUserId();
  // Must go through the provider: a separate preference hook instance never reaches it.
  const { language, setLanguage } = useI18nContext();

  const [editModalOpened, editModalUtils] = useDisclosure();

  if (!userId) return null;

  return (
    <>
      <CardRow
        icon={<IconUser size={20} />}
        title={t("mobile.preferences.editProfileDetails")}
        onClick={editModalUtils.open}
      >
        <Modal
          title={t("mobile.preferences.editProfile")}
          opened={editModalOpened}
          onClose={editModalUtils.close}
        >
          <ProfileEditForm userId={userId} />
        </Modal>
      </CardRow>
      <CardRow
        icon={<IconLanguage size={20} />}
        title={t("mobile.preferences.setAppLanguage")}
        trailing={
          <PreferencesSelect
            ariaLabel={t("mobile.preferences.setAppLanguage")}
            value={language}
            options={LANGUAGE_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
            onChange={(value) => setLanguage(value as SupportedLanguage)}
          />
        }
      />
    </>
  );
};

export { PreferencesProfileItems };
