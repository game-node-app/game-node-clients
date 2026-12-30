import { expect, it } from "vitest";
import { pickGenreCharts } from "../../../../../packages/ui/src/components/explore/util/genreCharts";

it("lists each game once, skipping the ones already on screen", () => {
  expect(
    pickGenreCharts(
      [
        [1, 2, 3, 4, 5, 6],
        [2, 3, 6, 7],
      ],
      [1],
    ),
  ).toEqual([
    [2, 3, 4, 5],
    [6, 7],
  ]);
});
