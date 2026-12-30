/**
 * Where each letter of a shuffled board comes from: the cell of the old board
 * that flies to each new one. Cells in `still` (found words) don't move.
 */
export const shuffleOrigins = (
  before: string,
  after: string,
  still: ReadonlySet<number>,
) => {
  const origins = [...after].map((_, cell) => cell);
  const free = new Set(origins.filter((cell) => !still.has(cell)));
  let waiting = [...free];

  const claim = (matches: (from: number, to: number) => boolean) => {
    waiting = waiting.filter((to) => {
      const from = [...free].find((from) => matches(from, to));
      if (from === undefined) return true;
      free.delete(from);
      origins[to] = from;
      return false;
    });
  };

  // The same letter from elsewhere first, then any that leaves its place.
  claim((from, to) => from !== to && before[from] === after[to]);
  claim((from, to) => from !== to);
  claim(() => true);
  return origins;
};
