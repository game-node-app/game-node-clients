import {
  Box,
  CloseButton,
  Combobox,
  Group,
  ScrollArea,
  Stack,
  Switch,
  Text,
  UnstyledButton,
  useCombobox,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconBook2, IconLanguage, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { SettingsCard } from "#@/components/settings/common/SettingsCard";
import {
  SettingsIconTile,
  SettingsRow,
} from "#@/components/settings/common/SettingsRow";
import { SettingsSection } from "#@/components/settings/common/SettingsSection";
import {
  useContentTranslationPreferences,
  useUpdateContentTranslationPreferences,
} from "#@/components/translation/hooks/useContentTranslationPreferences";
import {
  CONTENT_TRANSLATION_LANGUAGE_CODES,
  primaryLanguageSubtag,
} from "#@/components/translation/util/contentTranslationLanguages";
import { getLanguageDisplayName } from "#@/components/translation/util/contentTranslationText";
import { cn } from "#@/util";

interface LanguageOption {
  value: string;
  label: string;
}

const CHIP_CLASSNAME =
  "inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-solid border-line bg-nav-raised text-[13px] leading-none";

/** A language the reader reads. The app language has no remove button. */
function LanguageChip({
  option,
  note,
  removeLabel,
  onRemove,
  disabled,
}: {
  option: LanguageOption;
  note?: string;
  removeLabel?: string;
  onRemove?: () => void;
  disabled?: boolean;
}) {
  return (
    <Box
      component={"li"}
      className={cn(CHIP_CLASSNAME, "pl-3", onRemove ? "pr-1" : "pr-3")}
    >
      <Text
        component={"span"}
        fz={13}
        fw={500}
        lh={1}
        c={"var(--gn-text)"}
        lang={option.value}
        className={"truncate"}
      >
        {option.label}
      </Text>
      {note && (
        <Text component={"span"} fz={12} lh={1} className={"text-dimmed-2"}>
          {note}
        </Text>
      )}
      {onRemove && (
        <CloseButton
          size={"sm"}
          radius={"xl"}
          disabled={disabled}
          aria-label={removeLabel}
          onClick={onRemove}
          className={
            "text-dimmed-2 hover:bg-[var(--gn-dark-8)] hover:text-[color:var(--gn-text)]"
          }
        />
      )}
    </Box>
  );
}

function normalizeLanguageSearch(value: string): string {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

/** "+ Add language" chip that opens a searchable list. */
function AddLanguagePicker({
  options,
  onAdd,
  disabled,
}: {
  options: LanguageOption[];
  onAdd: (code: string) => void;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  // Ionic's ion-modal traps focus inside itself; porting the dropdown into the
  // enclosing ion-modal keeps the search input focusable while still escaping
  // SettingsCard's overflow-hidden.
  const [portalTarget, setPortalTarget] = useState<HTMLElement | undefined>(
    undefined,
  );
  const combobox = useCombobox({
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      combobox.focusTarget();
      setSearch("");
    },
    onDropdownOpen: () => combobox.focusSearchInput(),
  });

  const query = normalizeLanguageSearch(search);
  const filtered = query
    ? options.filter(
        (option) =>
          normalizeLanguageSearch(option.label).startsWith(query) ||
          option.value === query,
      )
    : options;

  return (
    <Box
      component={"li"}
      ref={(node: HTMLLIElement | null) => {
        const ionModal = node?.closest<HTMLElement>("ion-modal") ?? undefined;
        setPortalTarget((current) =>
          current === ionModal ? current : ionModal,
        );
      }}
      className={"list-none"}
    >
      <Combobox
        store={combobox}
        width={240}
        position={"bottom-start"}
        zIndex={30000}
        portalProps={portalTarget ? { target: portalTarget } : undefined}
        onOptionSubmit={(value) => {
          onAdd(value);
          combobox.closeDropdown();
        }}
      >
        <Combobox.Target withAriaAttributes={false}>
          <UnstyledButton
            type={"button"}
            disabled={disabled}
            aria-haspopup={"listbox"}
            aria-expanded={combobox.dropdownOpened}
            onClick={() => combobox.toggleDropdown()}
            className={cn(
              CHIP_CLASSNAME,
              "border-dashed bg-transparent px-3 font-medium text-[color:var(--gn-text)] transition-colors duration-150",
              "hover:border-brand-4 hover:text-brand-4 focus-visible:border-brand-4 focus-visible:text-brand-4",
              "disabled:cursor-not-allowed disabled:hover:border-line disabled:hover:text-[color:var(--gn-text)]",
            )}
          >
            <IconPlus size={14} stroke={2} aria-hidden />
            {t("settings.appearance.contentTranslation.languages.add")}
          </UnstyledButton>
        </Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Search
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder={t(
              "settings.appearance.contentTranslation.languages.search",
            )}
            aria-label={t(
              "settings.appearance.contentTranslation.languages.search",
            )}
          />
          <Combobox.Options>
            <ScrollArea.Autosize mah={240} type={"scroll"}>
              {filtered.length > 0 ? (
                filtered.map((option) => (
                  <Combobox.Option
                    key={option.value}
                    value={option.value}
                    lang={option.value}
                  >
                    {option.label}
                  </Combobox.Option>
                ))
              ) : (
                <Combobox.Empty>
                  {t(
                    "settings.appearance.contentTranslation.languages.nothingFound",
                  )}
                </Combobox.Empty>
              )}
            </ScrollArea.Autosize>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    </Box>
  );
}

/**
 * "Content translation" account settings: whether posts, reviews and comments
 * in another language are translated by default, and which languages stay as
 * written. Saved on change; only shown to signed-in users.
 */
export function SettingsContentTranslationSection() {
  const { t, i18n } = useTranslation();
  const userId = useUserId();
  const { preferences, isReady } = useContentTranslationPreferences();
  const { update } = useUpdateContentTranslationPreferences();

  if (!userId) {
    return null;
  }

  const uiLanguage = i18n?.resolvedLanguage ?? i18n?.language ?? "en";
  const appLanguage = primaryLanguageSubtag(uiLanguage) ?? "en";
  const nameOf = (code: string) =>
    getLanguageDisplayName(code, uiLanguage) ?? code.toUpperCase();
  // Chips start a line, so names are capitalized ("português" → "Português").
  const optionOf = (code: string): LanguageOption => {
    const name = nameOf(code);
    return {
      value: code,
      label: name.charAt(0).toLocaleUpperCase(uiLanguage) + name.slice(1),
    };
  };

  const kept = preferences.keepOriginal.filter((code) => code !== appLanguage);
  const available = CONTENT_TRANSLATION_LANGUAGE_CODES.filter(
    (code) => code !== appLanguage && !kept.includes(code),
  )
    .map(optionOf)
    .sort((a, b) => a.label.localeCompare(b.label, uiLanguage));

  const languagesDisabled = !isReady || !preferences.autoTranslate;

  return (
    <SettingsSection
      sectionId={"translation"}
      title={t("settings.appearance.contentTranslation.title")}
      description={t("settings.appearance.contentTranslation.description")}
    >
      <SettingsCard>
        <SettingsRow
          Icon={IconLanguage}
          title={t("settings.appearance.contentTranslation.auto.title")}
          description={t(
            "settings.appearance.contentTranslation.auto.description",
            { language: nameOf(appLanguage) },
          )}
          rightSection={
            <Switch
              size={"xs"}
              checked={preferences.autoTranslate}
              disabled={!isReady}
              onChange={(event) =>
                update({ autoTranslate: event.currentTarget.checked })
              }
              aria-label={t(
                "settings.appearance.contentTranslation.auto.title",
              )}
            />
          }
        />
        <Group
          wrap={"nowrap"}
          gap={16}
          align={"flex-start"}
          className={"w-full px-3 py-4 sm:px-5"}
        >
          <SettingsIconTile Icon={IconBook2} />
          <Stack gap={12} className={"min-w-0 flex-1"}>
            <Stack gap={4}>
              <Text fz={14} fw={600} c={"var(--gn-text)"} lh={"normal"}>
                {t("settings.appearance.contentTranslation.languages.title")}
              </Text>
              <Text
                fz={13}
                lh={"18px"}
                className={"text-dimmed-2 [overflow-wrap:anywhere]"}
              >
                {preferences.autoTranslate
                  ? t(
                      "settings.appearance.contentTranslation.languages.description",
                    )
                  : t(
                      "settings.appearance.contentTranslation.languages.descriptionOff",
                    )}
              </Text>
            </Stack>
            {preferences.autoTranslate && (
              <Box
                component={"ul"}
                aria-label={t(
                  "settings.appearance.contentTranslation.languages.title",
                )}
                className={
                  "m-0 flex list-none flex-wrap items-center gap-2 p-0"
                }
              >
                <LanguageChip
                  option={optionOf(appLanguage)}
                  note={t(
                    "settings.appearance.contentTranslation.languages.appLanguage",
                  )}
                />
                {kept.map((code) => {
                  const option = optionOf(code);
                  return (
                    <LanguageChip
                      key={code}
                      option={option}
                      disabled={languagesDisabled}
                      removeLabel={t(
                        "settings.appearance.contentTranslation.languages.remove",
                        { language: option.label },
                      )}
                      onRemove={() =>
                        update({
                          keepOriginal: preferences.keepOriginal.filter(
                            (item) => item !== code,
                          ),
                        })
                      }
                    />
                  );
                })}
                <AddLanguagePicker
                  options={available}
                  disabled={languagesDisabled || available.length === 0}
                  onAdd={(code) =>
                    update({
                      keepOriginal: [...preferences.keepOriginal, code],
                    })
                  }
                />
              </Box>
            )}
          </Stack>
        </Group>
      </SettingsCard>
    </SettingsSection>
  );
}
