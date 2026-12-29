/**
 * Boards for unlimited rounds, drawn on the device: nothing is scored, so the
 * server has no part in them.
 */
import {
  WORD_SEARCH_LEVELS,
  type WordSearchDifficulty,
} from "#@/components/daily/util/wordSearchTime";

/** Game titles short enough for the grid and the game whose cover each shows, by theme. */
const TITLES: Record<string, Record<string, number>> = {
  RPG: { Diablo: 125, Fallout: 13, Skyrim: 472, Persona: 9927, Fable: 521, Gothic: 2261, Nioh: 12571, Mother: 238665, Tyranny: 18398, Omori: 26673, Kenshi: 30225 },
  Shooter: { Doom: 7351, Quake: 333, Halo: 740, Control: 103329, Prey: 19531, Rage: 509, Destiny: 1939, Gears: 547, Crysis: 296, Metro: 37016, Unreal: 273, Turok: 1321 },
  Platform: { Celeste: 26226, Limbo: 1331, Rayman: 1963, Braid: 2853, Inside: 7342, Sonic: 3192, Kirby: 3717, Crash: 1185, Spyro: 1576, Metroid: 1101, Cuphead: 9061 },
  Adventure: { Zelda: 7346, Myst: 236, Journey: 1352, Abzu: 7352, Okami: 1271, Oxenfree: 14587, Syberia: 890, Stray: 110248, Kena: 134588, Jusant: 252836, Sable: 79995 },
  Indie: { Hades: 113112, Tunic: 23733, Balatro: 251833, Terraria: 1879, Bastion: 1983, Gris: 22917, Pyre: 18822, Chicory: 117266, Owlboy: 12597, Spelunky: 3029 },
  Strategy: { Factorio: 7046, Anno: 55036, Pikmin: 2239, XCOM: 1318, Warcraft: 132, Tropico: 274, Patapon: 7812, Banished: 2002, Dune: 85, Worms: 9331, Lemmings: 4239 },
};

type Direction = [row: number, column: number];
const STRAIGHT: Direction[] = [[0, 1], [1, 0]];
const DIAGONAL: Direction[] = [...STRAIGHT, [1, 1], [-1, 1]];
const ANY: Direction[] = [
  ...DIAGONAL,
  ...DIAGONAL.map(([row, column]): Direction => [-row, -column]),
];
/** Reads right to left, or straight up. */
const isBackwards = ([row, column]: Direction) =>
  column < 0 || (column === 0 && row < 0);
/** Exact number of words written backwards; chance when absent. */
const BACKWARDS: Partial<Record<WordSearchDifficulty, number>> = { medium: 3 };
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
  gameId: number;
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
  backwards?: number,
) => {
  // The kinds take turns: any free spot would mostly pick the same one, as long
  // words have few diagonal positions.
  const turns = shuffle(KINDS.filter((kind) => directions.some(kind)));
  const pool = words.map((word) => word.letters).join("");
  const reversed =
    backwards === undefined
      ? null
      : new Set(shuffle(words).slice(0, backwards));
  const grid = Array.from({ length: size }, () => Array<string>(size).fill(""));
  // Longest first: they have the fewest possible positions.
  for (const [turn, word] of [...words]
    .sort((a, b) => b.letters.length - a.letters.length)
    .entries()) {
    const { letters } = word;
    const allowed = reversed
      ? directions.filter(
          (direction) => isBackwards(direction) === reversed.has(word),
        )
      : directions;
    const spots = grid.flatMap((line, row) =>
      line.flatMap((_, column) =>
        allowed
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
    const words = shuffle(Object.entries(TITLES[theme]))
      .map(([name, gameId]) => ({ gameId, name, letters: name.toUpperCase() }))
      .filter(({ letters }) => letters.length <= size)
      .slice(0, count);
    if (words.length < count) continue;
    const rows = place(
      words,
      size,
      DIRECTIONS[difficulty],
      difficulty !== "easy",
      BACKWARDS[difficulty],
    );
    if (rows) return { theme, rows, words };
  }
};
