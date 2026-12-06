import { useSearchGamesAutocomplete } from "#@/components";
import {
  CloseButton,
  Combobox,
  Loader,
  TextInput,
  TextInputProps,
  useCombobox,
} from "@mantine/core";
import {
  useDebouncedCallback,
  useDebouncedValue,
  useHotkeys,
} from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { IconSearch } from "@tabler/icons-react";
import { useRef, useState } from "react";
import classes from "./GameSearchBar.module.css";

interface Props extends Omit<TextInputProps, "onChange"> {
  /**
   * Triggered while the user types (debounced), and right away on Enter, a picked suggestion or clearing.
   */
  onChange: (query: string) => void;
  /**
   * Text the field starts with, for pages that keep the query in the URL: the
   * field must show what the results below it are for.
   */
  initialValue?: string;
  /**
   * Only Enter, a picked suggestion or clearing call `onChange`: typing does
   * not (for fields that leave the page with the query).
   */
  submitOnly?: boolean;
}

/**
 * Game search input. Results follow the typing, so there is no submit button.
 */
const GameSearchBar = ({
  onChange,
  initialValue,
  submitOnly = false,
  ...others
}: Props) => {
  const { t } = useTranslation();
  const combobox = useCombobox();
  const inputRef = useRef<HTMLInputElement>(null);
  // "/" jumps to the search from anywhere outside a text field.
  useHotkeys([["/", () => inputRef.current?.focus()]]);

  const [query, setQuery] = useState(initialValue ?? "");
  const triggerDelayedOnChange = useDebouncedCallback(onChange, 300);

  const [delayedQuery] = useDebouncedValue(query, 300);

  const autoCompleteQuery = useSearchGamesAutocomplete(delayedQuery);

  const submit = (value: string) => {
    triggerDelayedOnChange.cancel();
    onChange(value);
  };

  return (
    <Combobox
      store={combobox}
      onOptionSubmit={(value) => {
        setQuery(value);
        submit(value);
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target>
        <TextInput
          ref={inputRef}
          type={"search"}
          size={"lg"}
          placeholder={t("game.searchPlaceholder")}
          aria-label={t("game.searchPlaceholder")}
          value={query}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setQuery(value);
            combobox.resetSelectedOption();
            combobox.openDropdown();
            if (!submitOnly) triggerDelayedOnChange(value);
          }}
          onKeyDown={(event) => {
            // a highlighted suggestion is handled by the combobox instead
            if (
              event.key === "Enter" &&
              combobox.getSelectedOptionIndex() < 0
            ) {
              submit(query);
              combobox.closeDropdown();
            }
          }}
          onClick={() => combobox.openDropdown()}
          onFocus={() => combobox.openDropdown()}
          onBlur={() => combobox.closeDropdown()}
          leftSection={<IconSearch size={20} stroke={1.75} />}
          rightSection={
            autoCompleteQuery.isLoading ? (
              <Loader size={16} />
            ) : query.length === 0 ? (
              <kbd
                aria-hidden
                className={
                  "hidden md:inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-line bg-paper-2 px-1.5 font-mono text-xs text-dimmed"
                }
              >
                /
              </kbd>
            ) : (
              <CloseButton
                size={"sm"}
                aria-label={t("actions.clear")}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setQuery("");
                  submit("");
                }}
              />
            )
          }
          classNames={{
            root: `group w-full ${classes.root}`,
            wrapper: classes.wrapper,
            input:
              "!h-14 !rounded-none !outline-none !border-line !bg-paper-1 text-base placeholder:text-dimmed transition-[border-color] duration-150 hover:!border-foreground/20 focus:!border-brand [&::-webkit-search-cancel-button]:appearance-none",
            section:
              "text-dimmed transition-colors duration-150 group-focus-within:text-brand",
          }}
          {...others}
        />
      </Combobox.Target>
      <Combobox.Dropdown
        hidden={
          autoCompleteQuery.data == undefined ||
          autoCompleteQuery.data.length === 0
        }
      >
        <Combobox.Options>
          {autoCompleteQuery.data?.map((item) => (
            <Combobox.Option value={item} key={item}>
              {item}
            </Combobox.Option>
          ))}
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
};

export { GameSearchBar };
