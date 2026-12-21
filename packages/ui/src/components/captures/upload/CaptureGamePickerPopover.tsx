import { useState } from "react";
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
  size?: "xs" | "sm" | "md";
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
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
 * Inline game selector shared by the W4 queue rows, the W4 batch panel and the
 * M4 "Change" action. Searches the games index (debounced) and falls back to
 * the detection quick suggestions while the field is empty.
 */
export function CaptureGamePickerPopover({
  value,
  onSelect,
  quickSuggestions = [],
  label,
  size = "sm",
  disabled = false,
  fullWidth = false,
  className,
}: CaptureGamePickerPopoverProps) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery] = useDebouncedValue(query, 350);
  // Ionic's ion-modal traps focus inside itself, so a dropdown portaled to the
  // body loses it and the keyboard never opens.
  const [portalTarget, setPortalTarget] = useState<HTMLElement | undefined>(
    undefined,
  );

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

  const handleSelect = (game: CaptureGameOption) => {
    onSelect(game);
    setQuery("");
    setOpened(false);
  };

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
      opened={opened}
      onChange={setOpened}
    >
      <Popover.Target>
        <Button
          type={"button"}
          variant={"default"}
          size={size}
          justify={"space-between"}
          disabled={disabled}
          aria-haspopup={"dialog"}
          aria-expanded={opened}
          onClick={(event) => {
            setPortalTarget(
              event.currentTarget.closest<HTMLElement>("ion-modal") ??
                undefined,
            );
            setOpened((current) => !current);
          }}
          className={cn(
            "border-line bg-paper-2 hover:bg-paper-3 gap-1.5",
            fullWidth && "w-full",
            className,
          )}
          rightSection={<IconChevronDown size={14} aria-hidden />}
        >
          {value?.coverUrl ? (
            <img
              src={value.coverUrl}
              alt={""}
              loading={"lazy"}
              className={"h-5 w-4 shrink-0 rounded object-cover"}
            />
          ) : null}
          <span className={"min-w-0 truncate"}>
            {value?.name ?? label ?? t("captures.upload.chooseGame")}
          </span>
        </Button>
      </Popover.Target>

      <Popover.Dropdown
        ref={keepTouchesFromSheet}
        className={"border-line bg-paper-1 p-2"}
      >
        <TextInput
          size={"xs"}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder={t("game.searchPlaceholder")}
          aria-label={t("game.searchLabel")}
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
          <div className={"flex flex-col gap-0.5"}>
            {options.map((game) => {
              const isActive = value?.id === game.id;

              return (
                <UnstyledButton
                  key={game.id}
                  type={"button"}
                  onClick={() => handleSelect(game)}
                  className={cn(
                    "hover:bg-paper-3 focus-visible:ring-focus flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2",
                    isActive && "bg-paper-3",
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
          </div>
        </ScrollArea.Autosize>
      </Popover.Dropdown>
    </Popover>
  );
}
