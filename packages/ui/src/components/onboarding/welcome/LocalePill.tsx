import { Menu } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import { IconCheck } from "@tabler/icons-react";
import { LANGUAGE_OPTIONS } from "#@/components/general/LanguagePickerMenu/LanguageSwitcherMenu";
import classes from "./LocalePill.module.css";

/**
 * Compact language switch of the onboarding top bar (web only): the short
 * language code in a pill over the same options the app-wide switcher offers.
 * Switching keeps the current step, so the tour continues in the new language.
 */
export function LocalePill() {
  const { t } = useTranslation();
  const { language, setLanguage } = useI18nContext();

  return (
    <Menu radius="md" width="target" withinPortal offset={10} zIndex={999}>
      <Menu.Target>
        <button
          type="button"
          className={classes.pill}
          aria-label={t("onboarding.common.language")}
        >
          {language.toUpperCase()}
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        {LANGUAGE_OPTIONS.map((option) => (
          <Menu.Item
            key={option.value}
            onClick={() => setLanguage(option.value)}
            rightSection={
              option.value === language ? <IconCheck size={14} /> : null
            }
          >
            {option.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}
