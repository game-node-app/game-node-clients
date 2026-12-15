import { useEffect, useRef, useState } from "react";
import { Loader } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { IconSearch } from "@tabler/icons-react";
import { useSearchGames } from "#@/components/game/hooks/useSearchGames";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { V5HeroAction } from "./V5HeroAction";

interface SelectedGuess {
  id: number;
  name: string;
}

interface Props {
  /** Guesses already sent; they leave the suggestion list. */
  guessedIds: readonly (number | null)[];
  onGuess: (gameId: number) => void;
  /** A guess is being sent: field and button lock. */
  submitting?: boolean;
}

/**
 * The visitor Daily's guess field: the same game search and selection as the
 * Daily page's input, in the compact hero shape (search box + "Chutar", which
 * stays disabled until a game is picked).
 */
export function HomeV5DailyGuess({ guessedIds, onGuess, submitting }: Props) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<SelectedGuess>();
  const [open, setOpen] = useState(false);
  const [debounced] = useDebouncedValue(search, 300);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = debounced.trim();
  const searching = !submitting && !selected && trimmed.length >= 2;
  const searchQuery = useSearchGames(
    { query: trimmed, limit: 10, category: [0] },
    searching,
  );

  const games = searching
    ? (searchQuery.data?.data?.items ?? []).filter(
        (game) => game.id != undefined && !guessedIds.includes(game.id),
      )
    : [];
  const showDropdown = open && searching && !selected;
  const showEmpty =
    showDropdown && !searchQuery.isFetching && games.length === 0;

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const pick = (game: SelectedGuess) => {
    setSelected(game);
    setSearch(game.name);
    setOpen(false);
  };

  const submit = () => {
    if (!selected || submitting) return;
    onGuess(selected.id);
    setSelected(undefined);
    setSearch("");
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={"flex w-full flex-col gap-4"}>
      <div className={"relative"}>
        <div
          className={
            "flex h-12 items-center gap-2.5 rounded-lg border border-dimmed-1 bg-paper-8 px-3.5 transition-colors focus-within:border-foreground/50"
          }
        >
          <IconSearch size={18} className={"shrink-0 text-muted"} aria-hidden />
          <input
            ref={inputRef}
            type={"text"}
            role={"combobox"}
            aria-expanded={showDropdown}
            aria-autocomplete={"list"}
            aria-label={t("daily.guess.placeholder")}
            placeholder={t("daily.guess.placeholder")}
            value={selected ? selected.name : search}
            disabled={submitting}
            autoComplete={"off"}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setSearch(value);
              if (selected && value !== selected.name) setSelected(undefined);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                if (selected) submit();
                else if (games.length === 1 && games[0]?.id != undefined) {
                  pick({ id: games[0].id, name: games[0].name ?? "" });
                }
              } else if (event.key === "Escape") {
                setOpen(false);
              } else if (
                event.key === "ArrowDown" &&
                showDropdown &&
                games.length > 0
              ) {
                event.preventDefault();
                const first = rootRef.current?.querySelector<HTMLButtonElement>(
                  "[data-v5-guess-option]",
                );
                first?.focus();
              }
            }}
            className={
              "min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] leading-[1.4] text-foreground outline-none placeholder:text-muted disabled:opacity-60"
            }
          />
        </div>

        {showDropdown && (games.length > 0 || showEmpty) && (
          <ul
            role={"listbox"}
            aria-label={t("daily.guess.placeholder")}
            className={
              "absolute left-0 right-0 top-[calc(100%+6px)] z-30 m-0 max-h-[248px] list-none overflow-y-auto rounded-lg border border-line bg-paper-1 p-1 shadow-lg"
            }
          >
            {games.map((game) => {
              const year = game.firstReleaseDate
                ? new Date(game.firstReleaseDate).getFullYear()
                : undefined;
              const platform = game.platformsAbbreviations
                ?.split(",")[0]
                ?.trim();
              const meta = [year, platform].filter(Boolean).join(" · ");
              const gameId = game.id!;
              const name = game.name ?? `${gameId}`;

              return (
                <li key={gameId} role={"option"} aria-selected={false}>
                  <button
                    type={"button"}
                    data-v5-guess-option
                    // Keeps the input focus while the pointer picks an option.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick({ id: gameId, name })}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        setOpen(false);
                        inputRef.current?.focus();
                      }
                    }}
                    className={
                      "flex w-full cursor-pointer items-center gap-2.5 rounded-md border-0 bg-transparent px-2 py-1.5 text-left transition-colors hover:bg-paper-3 focus-visible:bg-paper-3 focus-visible:outline-none"
                    }
                  >
                    <img
                      src={
                        getSafeSizedImageUrl(
                          game.coverUrl,
                          ImageSize.COVER_SMALL,
                        ) ?? "/img/game_placeholder.jpeg"
                      }
                      alt={""}
                      width={30}
                      height={40}
                      className={
                        "h-10 w-[30px] shrink-0 rounded-[3px] bg-paper-4 object-cover"
                      }
                    />
                    <span className={"flex min-w-0 flex-col"}>
                      <span
                        className={
                          "truncate text-[14px] leading-[1.3] text-foreground"
                        }
                      >
                        {name}
                      </span>
                      {meta && (
                        <span
                          className={
                            "truncate text-[12px] leading-[1.3] text-muted"
                          }
                        >
                          {meta}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
            {showEmpty && (
              <li
                role={"option"}
                aria-selected={false}
                className={"px-2 py-2 text-[13px] leading-[1.4] text-muted"}
              >
                {t("daily.guess.nothingFound")}
              </li>
            )}
          </ul>
        )}
      </div>

      <V5HeroAction
        variant={"primary"}
        fullWidth
        disabled={!selected || submitting}
        onClick={submit}
      >
        {submitting && (
          <Loader size={16} color={"var(--gn-brand-filled-text)"} />
        )}
        {t("daily.guess.submit")}
      </V5HeroAction>
    </div>
  );
}
