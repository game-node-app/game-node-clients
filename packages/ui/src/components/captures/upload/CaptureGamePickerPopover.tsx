import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  Button,
  Loader,
  Popover,
  ScrollArea,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import type { CaptureGameSummaryDto } from "@repo/wrapper/server";
import {
  IconCheck,
  IconChevronDown,
  IconPhoto,
  IconSearch,
} from "@tabler/icons-react";
import { useSearchGames } from "#@/components/game/hooks/useSearchGames";
import { cn } from "#@/util";
import type { CaptureGameOption } from "./captureUploadTypes";

export interface CaptureGamePickerPopoverProps {
  value: CaptureGameOption | null;
  onSelect: (game: CaptureGameOption) => void;
  /** Detection suggestions shown while the search field is empty. */
  quickSuggestions?: readonly CaptureGameSummaryDto[];
  /** Target label override (defaults to "Choose game"). */
  label?: string;
  /** Keeps `label` on the trigger when the chosen game is already shown next to it. */
  hideValue?: boolean;
  size?: "xs" | "sm" | "md";
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  /** `composer` matches the raised game button of the post composer. */
  appearance?: "default" | "composer";
}

/**
 * Inside an ion-modal sheet, a swipe on the dropdown would drag the sheet
 * instead of scrolling the results. Ionic listens natively on the sheet, so a
 * React handler would run too late.
 */
function keepTouchesFromSheet(node: HTMLDivElement | null) {
  if (!node) return;
  const stop = (event: Event) => event.stopPropagation();
  node.addEventListener("touchstart", stop, { passive: true });
  return () => node.removeEventListener("touchstart", stop);
}

const POPOVER_WIDTH = 320;
const MIN_QUERY_LENGTH = 2;

function GameCover({ url, name }: { url?: string | null; name: string }) {
  return (
    <span
      className={
        "bg-paper-3 relative grid h-11 w-8 shrink-0 place-items-center overflow-hidden rounded"
      }
    >
      {url ? (
        <img
          src={url}
          alt={name}
          loading={"lazy"}
          decoding={"async"}
          className={"h-full w-full object-cover"}
        />
      ) : (
        <IconPhoto size={14} className={"text-muted"} aria-hidden />
      )}
    </span>
  );
}

/**
 * Inline game selector shared by the W4 queue rows, the W4 batch panel, the
 * M4 "Change" action and the feed post composer. Searches the games index
 * (debounced) and falls back to the detection quick suggestions while the
 * field is empty. Arrow keys move the active option, Enter selects it and
 * Escape closes the popover and returns focus to the trigger.
 */
export function CaptureGamePickerPopover({
  value,
  onSelect,
  quickSuggestions = [],
  label,
  hideValue = false,
  size = "sm",
  disabled = false,
  fullWidth = false,
  className,
  appearance = "default",
}: CaptureGamePickerPopoverProps) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [debouncedQuery] = useDebouncedValue(query, 350);
  // Ionic's ion-modal traps focus inside itself, so a dropdown portaled to the
  // body loses it and the keyboard never opens.
  const [portalTarget, setPortalTarget] = useState<HTMLElement | undefined>(
    undefined,
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const trimmedQuery = debouncedQuery.trim();
  const isSearchEnabled = trimmedQuery.length >= MIN_QUERY_LENGTH;

  const searchQuery = useSearchGames(
    { query: trimmedQuery, limit: 10 },
    isSearchEnabled,
  );

  const searchedGames: CaptureGameOption[] = (
    searchQuery.data?.data?.items ?? []
  )
    .filter(
      (
        game,
      ): game is {
        id: number;
        name: string;
        coverUrl?: string;
      } => game.id != undefined && game.name != undefined,
    )
    .map((game) => ({
      id: game.id,
      name: game.name,
      coverUrl: game.coverUrl ?? null,
    }));

  const suggestedGames: CaptureGameOption[] = quickSuggestions.map((game) => ({
    id: game.id,
    name: game.name,
    coverUrl: game.coverUrl ?? null,
  }));

  const options = isSearchEnabled ? searchedGames : suggestedGames;
  const showEmptyState =
    isSearchEnabled && !searchQuery.isFetching && options.length === 0;
  const optionsKey = options.map((game) => game.id).join(",");

  useEffect(() => {
    setActiveIndex(-1);
  }, [optionsKey, opened]);

  useEffect(() => {
    if (!opened) return;
    inputRef.current?.focus();
  }, [opened]);

  // Escape closes this popover even when focus has left the search input.
  useEffect(() => {
    if (!opened || typeof document === "undefined") return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      setOpened(false);
      setQuery("");
      setActiveIndex(-1);
      triggerRef.current?.focus();
    };
    document.addEventListener("keydown", handleEscape, true);
    return () => document.removeEventListener("keydown", handleEscape, true);
  }, [opened]);

  const closeAndFocusTrigger = () => {
    setOpened(false);
    setQuery("");
    setActiveIndex(-1);
    triggerRef.current?.focus();
  };

  const handleSelect = (game: CaptureGameOption) => {
    onSelect(game);
    closeAndFocusTrigger();
  };

  const handleInputKeyDown = (
    event: ReactKeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeAndFocusTrigger();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (options.length === 0) return;
      setActiveIndex((current) =>
        current < 0 || current >= options.length - 1 ? 0 : current + 1,
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (options.length === 0) return;
      setActiveIndex((current) =>
        current <= 0 ? options.length - 1 : current - 1,
      );
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const active = activeIndex >= 0 ? options[activeIndex] : undefined;
      if (active) handleSelect(active);
    }
  };

  const activeOption = activeIndex >= 0 ? options[activeIndex] : undefined;

  return (
    <Popover
      width={POPOVER_WIDTH}
      position={"bottom-start"}
      shadow={"md"}
      withinPortal
      portalProps={portalTarget ? { target: portalTarget } : undefined}
      // A sheet is translated from inside its shadow root, which only the
      // "fixed" strategy measures correctly.
      floatingStrategy={portalTarget ? "fixed" : "absolute"}
      trapFocus={false}
      closeOnEscape={false}
      opened={opened}
      onChange={(next) => {
        setOpened(next);
        if (!next) {
          setQuery("");
          setActiveIndex(-1);
        }
      }}
    >
      <Popover.Target>
        <Button
          ref={triggerRef}
          type={"button"}
          variant={"default"}
          size={size}
          justify={"space-between"}
          disabled={disabled}
          aria-haspopup={"listbox"}
          aria-expanded={opened}
          data-appearance={appearance}
          onClick={(event) => {
            setPortalTarget(
              event.currentTarget.closest<HTMLElement>("ion-modal") ??
                undefined,
            );
            setOpened((current) => !current);
          }}
          className={cn(
            appearance === "composer"
              ? "!rounded-lg border-0 bg-panel-raised hover:bg-paper-3 gap-1.5 px-2.5 text-[13px] font-medium"
              : "border-line bg-paper-2 hover:bg-paper-3 gap-1.5",
            fullWidth && "w-full",
            className,
          )}
          rightSection={<IconChevronDown size={14} aria-hidden />}
        >
          {value?.coverUrl && !hideValue ? (
            <img
              src={value.coverUrl}
              alt={""}
              loading={"lazy"}
              className={"mr-1.5 h-5 w-4 shrink-0 rounded object-cover"}
            />
          ) : null}
          <span className={"min-w-0 truncate"}>
            {(hideValue ? undefined : value?.name) ??
              label ??
              t("captures.upload.chooseGame")}
          </span>
        </Button>
      </Popover.Target>

      <Popover.Dropdown
        ref={keepTouchesFromSheet}
        className={"border-line bg-paper-1 p-2"}
      >
        <TextInput
          ref={inputRef}
          size={"xs"}
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setActiveIndex(-1);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={t("game.searchPlaceholder")}
          aria-label={t("game.searchLabel")}
          role={"combobox"}
          aria-autocomplete={"list"}
          aria-expanded={opened}
          aria-controls={listboxId}
          aria-activedescendant={
            activeOption ? `capture-game-option-${activeOption.id}` : undefined
          }
          leftSection={<IconSearch size={14} aria-hidden />}
          autoFocus
        />

        {options.length > 0 && (
          <p
            className={
              "text-muted m-0 mt-2 truncate px-1 pb-1 text-xs font-semibold uppercase tracking-wide"
            }
          >
            {isSearchEnabled
              ? t("game.searchLabel")
              : t("captures.upload.quickSuggestions")}
          </p>
        )}

        <ScrollArea.Autosize mah={260} type={"scroll"}>
          <div
            id={listboxId}
            role={"listbox"}
            aria-label={label ?? t("captures.upload.chooseGame")}
            className={"flex flex-col gap-0.5"}
          >
            {options.map((game, index) => {
              const isActive = value?.id === game.id;
              const isHighlighted = index === activeIndex;

              return (
                <UnstyledButton
                  key={game.id}
                  id={`capture-game-option-${game.id}`}
                  role={"option"}
                  aria-selected={isActive}
                  tabIndex={-1}
                  type={"button"}
                  data-active={isHighlighted ? "true" : undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSelect(game)}
                  className={cn(
                    "hover:bg-paper-3 focus-visible:ring-focus flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2",
                    (isActive || isHighlighted) && "bg-paper-3",
                  )}
                >
                  <GameCover url={game.coverUrl} name={game.name} />
                  <span
                    className={
                      "text-foreground min-w-0 flex-1 truncate text-sm"
                    }
                  >
                    {game.name}
                  </span>
                  {isActive && (
                    <IconCheck
                      size={14}
                      className={"text-brand-4 shrink-0"}
                      aria-hidden
                    />
                  )}
                </UnstyledButton>
              );
            })}
          </div>

          {searchQuery.isFetching && options.length === 0 && (
            <div className={"flex items-center justify-center py-4"}>
              <Loader size={"xs"} />
            </div>
          )}

          {showEmptyState && (
            <p className={"text-muted m-0 px-2 py-3 text-center text-xs"}>
              {t("common.noResults")}
            </p>
          )}
        </ScrollArea.Autosize>
      </Popover.Dropdown>
    </Popover>
  );
}
