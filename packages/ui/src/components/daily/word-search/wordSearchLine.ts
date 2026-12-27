/**
 * Cell indexes of the straight line between two cells of a `size` grid, or
 * nothing when they don't share a row, column or diagonal.
 */
export const wordSearchLine = (from: number, to: number, size: number) => {
  const rows = Math.floor(to / size) - Math.floor(from / size);
  const columns = (to % size) - (from % size);
  if (rows !== 0 && columns !== 0 && Math.abs(rows) !== Math.abs(columns))
    return undefined;
  const length = Math.max(Math.abs(rows), Math.abs(columns));
  const step = Math.sign(rows) * size + Math.sign(columns);
  return Array.from({ length: length + 1 }, (_, index) => from + step * index);
};
