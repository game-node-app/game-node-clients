/** Games listed under each genre. */
export const GENRE_CHART_SIZE = 4;

/**
 * Picks each genre's games in order, skipping the ones already on screen, so
 * the same hits are not repeated under every genre.
 */
export const pickGenreCharts = (
  rankings: readonly (readonly number[])[],
  shownIds: readonly number[],
) => {
  const seen = new Set(shownIds);
  return rankings.map((ids) => {
    const picked = ids.filter((id) => !seen.has(id)).slice(0, GENRE_CHART_SIZE);
    for (const id of picked) seen.add(id);
    return picked;
  });
};
