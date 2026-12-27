/**
 * Boards for unlimited rounds, drawn on the device: nothing is scored, so the
 * server has no part in them.
 */
import {
  WORD_SEARCH_LEVELS,
  type WordSearchDifficulty,
} from "#@/components/daily/util/wordSearchTime";

/** Game titles short enough for the grid, by theme. */
const TITLES: Record<string, string[]> = {
  RPG: ["Diablo", "Fallout", "Skyrim", "Persona", "Fable", "Gothic", "Nioh", "Mother", "Tyranny", "Omori", "Kenshi"],
  Shooter: ["Doom", "Quake", "Halo", "Control", "Prey", "Rage", "Destiny", "Gears", "Crysis", "Metro", "Unreal", "Turok"],
  Platform: ["Celeste", "Limbo", "Rayman", "Braid", "Inside", "Sonic", "Kirby", "Crash", "Spyro", "Metroid", "Cuphead"],
  Adventure: ["Zelda", "Myst", "Journey", "Abzu", "Okami", "Oxenfree", "Syberia", "Stray", "Kena", "Jusant", "Sable"],
  Indie: ["Hades", "Tunic", "Balatro", "Terraria", "Bastion", "Gris", "Pyre", "Chicory", "Owlboy", "Spelunky"],
  Strategy: ["Factorio", "Anno", "Pikmin", "XCOM", "Warcraft", "Tropico", "Patapon", "Banished", "Dune", "Worms", "Lemmings"],
};

type Direction = [row: number, column: number];
const STRAIGHT: Direction[] = [[0, 1], [1, 0]];
const DIAGONAL: Direction[] = [...STRAIGHT, [1, 1], [-1, 1]];
const ANY: Direction[] = [
  ...DIAGONAL,
  ...DIAGONAL.map(([row, column]): Direction => [-row, -column]),
];
/** Same rules as the daily boards. */
const DIRECTIONS: Record<WordSearchDifficulty, Direction[]> = {
  easy: STRAIGHT,
  medium: ANY,
  hard: ANY,
};

/** Across, down and diagonal. */
const KINDS = [
  ([row]: Direction) => row === 0,
  ([, column]: Direction) => column === 0,
  ([row, column]: Direction) => row !== 0 && column !== 0,
];

export interface UnlimitedWord {
  name: string;
  letters: string;
}

export interface UnlimitedBoard {
  theme: string;
  rows: string[];
  words: UnlimitedWord[];
}

const shuffle = <T>(items: T[]) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
};

/** Null when the words don't all fit this time. */
const place = (
  words: UnlimitedWord[],
  size: number,
  directions: Direction[],
  decoys: boolean,
) => {
  // The kinds take turns: any free spot would mostly pick the same one, as long
  // words have few diagonal positions.
  const turns = shuffle(KINDS.filter((kind) => directions.some(kind)));
  const pool = words.map((word) => word.letters).join("");
  const grid = Array.from({ length: size }, () => Array<string>(size).fill(""));
  // Longest first: they have the fewest possible positions.
  for (const [turn, { letters }] of [...words]
    .sort((a, b) => b.letters.length - a.letters.length)
    .entries()) {
    const spots = grid.flatMap((line, row) =>
      line.flatMap((_, column) =>
        directions
          .filter(([dr, dc]) =>
            [...letters].every((letter, i) => {
              const cell = grid[row + dr * i]?.[column + dc * i];
              return cell === "" || cell === letter;
            }),
          )
          .map(([dr, dc]) => ({ row, column, dr, dc })),
      ),
    );
    const choices = spots.filter(({ dr, dc }) =>
      turns[turn % turns.length]([dr, dc]),
    );
    // No room left on its turn's axis: draw again.
    if (choices.length === 0) return null;
    const { row, column, dr, dc } =
      choices[Math.floor(Math.random() * choices.length)];
    [...letters].forEach((letter, i) => {
      grid[row + dr * i][column + dc * i] = letter;
    });
  }
  return grid.map((line) =>
    line
      .map(
        (cell) =>
          cell ||
          // Filler from the words' own letters makes for false starts.
          (decoys && Math.random() < 0.6
            ? pool[Math.floor(Math.random() * pool.length)]
            : String.fromCharCode(65 + Math.floor(Math.random() * 26))),
      )
      .join(""),
  );
};

export const createUnlimitedBoard = (
  difficulty: WordSearchDifficulty,
): UnlimitedBoard => {
  const { size, words: count } = WORD_SEARCH_LEVELS[difficulty];
  for (;;) {
    const [theme] = shuffle(Object.keys(TITLES));
    const words = shuffle(TITLES[theme])
      .map((name) => ({ name, letters: name.toUpperCase() }))
      .filter(({ letters }) => letters.length <= size)
      .slice(0, count);
    if (words.length < count) continue;
    const rows = place(
      words,
      size,
      DIRECTIONS[difficulty],
      difficulty !== "easy",
    );
    if (rows) return { theme, rows, words };
  }
};
