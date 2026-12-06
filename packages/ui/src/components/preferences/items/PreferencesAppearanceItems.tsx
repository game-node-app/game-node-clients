import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { Modal } from "#@/util";
import { SettingsCustomCoversSection } from "#@/components/settings/tabs/appearance/SettingsCustomCoversSection";
import { useSettingsModalState } from "#@/components/settings/hooks/useSettingsModalState";
import { IconColorSwatch, IconLanguage, IconPalette } from "@tabler/icons-react";
import { CardRow } from "#@/components/preferences/list/CardRow";

/**
 * Appearance entries for Preferences. Theme, content translation and
 * cover settings are rendered through the shared settings components.
 */
const PreferencesAppearanceItems = () => {
  const { t } = useTranslation();
  const [opened, { open, close }] = useDisclosure();
  const { open: openSettings } = useSettingsModalState();

  return (
    <>
      <CardRow
        icon={<IconColorSwatch size={20} />}
        title={t("settings.appearance.theme.title")}
        onClick={() => openSettings("appearance", "theme")}
      />
      <CardRow
        icon={<IconLanguage size={20} />}
        title={t("settings.appearance.contentTranslation.title")}
        onClick={() => openSettings("appearance", "translation")}
      />
      <CardRow
        icon={<IconPalette size={20} />}
        title={t("settings.appearance.customCovers.title")}
        onClick={open}
      >
        <Modal
          opened={opened}
          onClose={close}
          title={t("settings.appearance.customCovers.title")}
        >
          <SettingsCustomCoversSection showHeader={false} />
        </Modal>
      </CardRow>
    </>
  );
};

export { PreferencesAppearanceItems };
