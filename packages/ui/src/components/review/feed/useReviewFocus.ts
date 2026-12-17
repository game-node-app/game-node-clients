import { useEffect, useState, type RefObject } from "react";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";

const FOCUS_LINE_RATIO = 0.33;

/**
 * Picks the review being read: the one nearest the viewport reading line, or
 * the last review once the page is scrolled to the bottom (the last cards
 * never reach the reading line).
 */
export function pickFocusedReviewId(
  elements: Array<{ id: string; top: number; bottom: number }>,
  viewportHeight: number,
  atBottom: boolean,
) {
  if (elements.length === 0) return undefined;
  if (atBottom) return elements[elements.length - 1].id;
  const targetLine = viewportHeight * FOCUS_LINE_RATIO;
  let bestId: string | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const element of elements) {
    const distance =
      targetLine < element.top
        ? element.top - targetLine
        : targetLine > element.bottom
          ? targetLine - element.bottom
          : 0;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestId = element.id;
    }
  }
  return bestId;
}

export interface UseReviewFocusOptions {
  items: ReviewFeedItemDto[];
  rootRef: RefObject<HTMLElement | null>;
  /** Changes when the feed scope (sort, filters, layout) changes. */
  scopeKey?: string;
}

/**
 * Shared focus tracking for the review feed screens. Focus follows the review
 * nearest the reading line of the viewport while scrolling and falls back to
 * the first item until the list renders.
 */
export function useReviewFocus({
  items,
  rootRef,
  scopeKey,
}: UseReviewFocusOptions) {
  const [focusedReviewId, setFocusedReviewId] = useState<string | undefined>(
    undefined,
  );
  const itemIdsKey = items.map((item) => item.id).join("|");

  // Keep focus on an item that still exists after a tab/filter change.
  useEffect(() => {
    if (items.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- focus must follow the new feed list
    setFocusedReviewId((previous) => {
      if (previous && items.some((item) => item.id === previous)) {
        return previous;
      }
      return items[0].id;
    });
  }, [itemIdsKey, items]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const updateFocusedReview = () => {
      const elements = Array.from(
        root.querySelectorAll<HTMLElement>("[data-review-id]"),
      ).flatMap((element) => {
        const id = element.dataset.reviewId;
        if (!id) return [];
        const rect = element.getBoundingClientRect();
        return [{ id, top: rect.top, bottom: rect.bottom }];
      });
      if (elements.length === 0) return;
      const documentHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body?.scrollHeight ?? 0,
      );
      const atBottom =
        documentHeight > window.innerHeight + 1 &&
        window.scrollY + window.innerHeight >= documentHeight - 2;
      const nextId = pickFocusedReviewId(
        elements,
        window.innerHeight,
        atBottom,
      );
      if (nextId) {
        setFocusedReviewId((previous) =>
          previous === nextId ? previous : nextId,
        );
      }
    };

    updateFocusedReview();
    window.addEventListener("scroll", updateFocusedReview, { passive: true });
    document.addEventListener("scroll", updateFocusedReview, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", updateFocusedReview);
    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateFocusedReview);
      resizeObserver.observe(root);
    }
    return () => {
      window.removeEventListener("scroll", updateFocusedReview);
      document.removeEventListener("scroll", updateFocusedReview, true);
      window.removeEventListener("resize", updateFocusedReview);
      resizeObserver?.disconnect();
    };
  }, [rootRef, itemIdsKey, scopeKey]);

  const focusedItem =
    items.find((item) => item.id === focusedReviewId) ?? items[0];

  return { focusedReviewId, focusedItem, setFocusedReviewId };
}
