/**
 * A slot of the numeric pagination: a page number, or the gap that hides the
 * pages between the visible blocks.
 */
export type TReviewPageItem = number | "gap";

/**
 * Numeric pagination of the reviews list: first and last page always visible,
 * the current page and its neighbours in the middle, gaps in between. Mirrors
 * the design `1 2 3 … 19` footer.
 */
export function buildReviewPageItems(
  currentPage: number,
  totalPages: number,
): TReviewPageItem[] {
  const total = Math.max(1, Math.floor(totalPages));
  const current = Math.min(Math.max(1, Math.floor(currentPage)), total);

  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  if (current <= 3) {
    return [1, 2, 3, "gap", total];
  }

  if (current >= total - 2) {
    return [1, "gap", total - 2, total - 1, total];
  }

  return [1, "gap", current - 1, current, current + 1, "gap", total];
}
