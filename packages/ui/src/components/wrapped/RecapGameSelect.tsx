import { getRecapBackdropImages } from "#@/components/wrapped/card/recapBackdropImages";
import { cn } from "#@/util";
import { Combobox, InputBase, Text, useCombobox } from "@mantine/core";
import type { Game } from "@repo/wrapper/server";
import { IconCheck, IconSparkles } from "@tabler/icons-react";

const AUTO = "auto";

function coverThumb(game: Game | undefined): string | undefined {
  const images = getRecapBackdropImages(game);
  return (images.find((image) => image.kind === "cover") ?? images[0])?.thumb;
}

function Thumb({ game }: { game: Game | undefined }) {
  const src = coverThumb(game);

  return (
    <span
      aria-hidden
      className={"h-10 w-8 shrink-0 overflow-hidden rounded-sm bg-panel-inset"}
    >
      {src && (
        <img
          src={src}
          alt={""}
          loading={"lazy"}
          className={"h-full w-full object-cover"}
        />
      )}
    </span>
  );
}

interface Props {
  label: string;
  /** Name of the choice that follows the ranking. */
  autoLabel: string;
  /** In ranking order: the first one is what the automatic choice uses. */
  games: Game[];
  /** `null` follows the ranking. */
  value: number | null;
  onChange: (next: number | null) => void;
}

/** Picks the game whose art fills the card, recognizable by its cover. */
export function RecapGameSelect({
  label,
  autoLabel,
  games,
  value,
  onChange,
}: Props) {
  const combobox = useCombobox({
    onDropdownClose: () => combobox.resetSelectedOption(),
  });
  const selected = games.find((game) => game.id === value);
  const options = [
    { key: AUTO, game: games[0], title: autoLabel, subtitle: games[0]?.name },
    ...games.map((game) => ({
      key: `${game.id}`,
      game,
      title: game.name,
      subtitle: undefined,
    })),
  ];
  const activeKey = selected ? `${selected.id}` : AUTO;
  const active = options.find((option) => option.key === activeKey)!;

  return (
    <Combobox
      store={combobox}
      onOptionSubmit={(key) => {
        onChange(key === AUTO ? null : Number(key));
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target>
        <InputBase
          component={"button"}
          type={"button"}
          label={label}
          pointer
          multiline
          rightSection={<Combobox.Chevron />}
          rightSectionPointerEvents={"none"}
          onClick={() => combobox.toggleDropdown()}
          classNames={{ label: "mb-2", input: "py-1.5 pl-2" }}
        >
          <span className={"flex items-center gap-2.5"}>
            <Thumb game={active.game} />
            <span className={"flex min-w-0 flex-col text-left leading-tight"}>
              <Text span size={"sm"} fw={500} truncate>
                {active.title}
              </Text>
              {active.subtitle && (
                <Text span size={"xs"} c={"dimmed"} truncate>
                  {active.subtitle}
                </Text>
              )}
            </span>
          </span>
        </InputBase>
      </Combobox.Target>

      <Combobox.Dropdown className={"rounded-lg p-1"}>
        <Combobox.Options mah={320} className={"overflow-y-auto"}>
          {options.map((option) => {
            const checked = option.key === activeKey;
            return (
              <Combobox.Option
                key={option.key}
                value={option.key}
                active={checked}
                aria-selected={checked}
                className={cn(
                  "flex items-center gap-2.5 rounded-md p-1.5",
                  option.key === AUTO && "mb-1",
                )}
              >
                {option.key === AUTO ? (
                  <span
                    aria-hidden
                    className={
                      "flex h-10 w-8 shrink-0 items-center justify-center rounded-sm bg-panel-inset"
                    }
                  >
                    <IconSparkles size={16} />
                  </span>
                ) : (
                  <Thumb game={option.game} />
                )}
                <span className={"flex min-w-0 flex-1 flex-col leading-tight"}>
                  <Text span size={"sm"} truncate>
                    {option.title}
                  </Text>
                  {option.subtitle && (
                    <Text span size={"xs"} c={"dimmed"} truncate>
                      {option.subtitle}
                    </Text>
                  )}
                </span>
                {checked && (
                  <IconCheck size={16} aria-hidden className={"shrink-0"} />
                )}
              </Combobox.Option>
            );
          })}
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
