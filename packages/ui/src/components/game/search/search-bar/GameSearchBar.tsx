import { CloseButton, TextInput, TextInputProps } from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { IconSearch } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { HOTKEYS } from "#@/util/hotkeys";
import classes from "./GameSearchBar.module.css";

interface Props extends Omit<TextInputProps, "onChange"> {
  /**
   * Triggered while the user types (debounced), and right away on Enter or clearing.
   */
  onChange: (query: string) => void;
  /**
   * The query the page is showing results for (e.g. kept in the URL). The field
   * starts with it and follows it when it changes from outside the field
   * (reload, back/forward), so it never sits empty over stale results.
   */
  initialValue?: string;
  /**
   * Only Enter or clearing call `onChange`: typing does not (for fields that
   * leave the page with the query).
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
  const inputRef = useRef<HTMLInputElement>(null);
  // "/" jumps to the search from anywhere outside a text field.
  useHotkey(HOTKEYS.searchFocus, () => inputRef.current?.focus(), {
    requireReset: true,
  });

  const [query, setQuery] = useState(initialValue ?? "");
  // Last value this field reported, to tell our own updates of `initialValue`
  // apart from outside ones.
  const lastSentRef = useRef(initialValue ?? "");
  const emit = (value: string) => {
    lastSentRef.current = value;
    onChange(value);
  };
  const triggerDelayedOnChange = useDebouncedCallback(emit, 300);

  useEffect(() => {
    if (initialValue === undefined || initialValue === lastSentRef.current) {
      return;
    }
    lastSentRef.current = initialValue;
    triggerDelayedOnChange.cancel();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncs the field to an external query change
    setQuery(initialValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialValue]);

  const submit = (value: string) => {
    triggerDelayedOnChange.cancel();
    emit(value);
  };

  return (
    <TextInput
      ref={inputRef}
      type={"search"}
      size={"lg"}
      placeholder={t("game.searchPlaceholder")}
      aria-label={t("game.searchPlaceholder")}
      aria-keyshortcuts={HOTKEYS.searchFocus}
      value={query}
      onChange={(event) => {
        const value = event.currentTarget.value;
        setQuery(value);
        if (!submitOnly) triggerDelayedOnChange(value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          submit(query);
        }
      }}
      leftSection={<IconSearch size={20} stroke={1.75} />}
      rightSection={
        query.length === 0 ? (
          <kbd
            aria-hidden
            className={
              "hidden md:inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-line bg-paper-2 px-1.5 font-mono text-xs text-dimmed"
            }
          >
            {HOTKEYS.searchFocus}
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
  );
};

export { GameSearchBar };
