import { CloseButton, TextInput, TextInputProps } from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { IconSearch } from "@tabler/icons-react";
import { useState } from "react";

interface Props extends Omit<TextInputProps, "onChange"> {
  /**
   * Triggered while the user types (debounced), and right away on Enter or clearing.
   */
  onChange: (query: string) => void;
}

/**
 * Game search input. Results follow the typing, so there is no submit button.
 */
const GameSearchBar = ({ onChange, ...others }: Props) => {
  const { t } = useTranslation();

  const [query, setQuery] = useState("");
  const triggerDelayedOnChange = useDebouncedCallback(onChange, 300);

  const submit = (value: string) => {
    triggerDelayedOnChange.cancel();
    onChange(value);
  };

  return (
    <TextInput
      type={"search"}
      size={"lg"}
      placeholder={t("game.searchPlaceholder")}
      aria-label={t("game.searchPlaceholder")}
      value={query}
      onChange={(event) => {
        const value = event.currentTarget.value;
        setQuery(value);
        triggerDelayedOnChange(value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          submit(query);
        }
      }}
      leftSection={<IconSearch size={20} stroke={1.75} />}
      rightSection={
        query.length > 0 && (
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
        root: "group w-full",
        input:
          "!rounded-full !border-transparent text-base transition-[border-color,box-shadow] duration-150 hover:!border-foreground/20 focus:!border-brand focus:!shadow-[0_0_0_3px_color-mix(in_srgb,var(--gn-accent)_30%,transparent)] [&::-webkit-search-cancel-button]:appearance-none",
        section:
          "text-dimmed transition-colors duration-150 group-focus-within:text-brand",
      }}
      {...others}
    />
  );
};

export { GameSearchBar };
