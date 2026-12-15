// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import {
  formatFeedRating,
  getReviewFeedIndexEntries,
  getReviewVariant,
  groupReviewFeedBlocks,
  isGroupedScoreOnlyBlock,
} from "../../../../../packages/ui/src/components/review/feed/feedModel";
import { RatingRuler } from "../../../../../packages/ui/src/components/review/feed/RatingRuler";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
    i18n: { resolvedLanguage: "pt-BR", language: "pt-BR" },
  }),
}));

afterEach(cleanup);

function makeItem(
  id: string,
  content: string | null,
  rating = 4,
): ReviewFeedItemDto {
  return {
    id,
    content,
    rating,
    gameId: 1,
    profileUserId: "user-1",
    profile: {} as ReviewFeedItemDto["profile"],
    game: {
      id: 1,
      name: `Game ${id}`,
      slug: `game-${id}`,
      cover: null,
    },
    authorContext: null,
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
    statisticsTargetId: null,
    statistics: {
      viewsCount: 0,
      likesCount: 0,
      commentsCount: 0,
      isLiked: false,
      isViewed: false,
    },
    translation: null,
    focus: {
      game: {
        id: 1,
        artUrl: null,
        year: null,
        developer: null,
        genre: null,
        platformIds: [],
      },
      scoreMedian: null,
      scoreCount: 0,
      timeToBeatSeconds: null,
      otherReviews: [],
      viewerEntry: null,
      viewerHasReview: false,
    },
  };
}

describe("review feed model", () => {
  it("classifies empty, short and long reviews", () => {
    expect(getReviewVariant({ content: null })).toBe("scoreOnly");
    expect(getReviewVariant({ content: "<p>   </p>" })).toBe("scoreOnly");
    expect(getReviewVariant({ content: "<p><img src='x'/></p>" })).toBe("text");
    expect(getReviewVariant({ content: "<p>Curto e direto.</p>" })).toBe(
      "phrase",
    );
    expect(getReviewVariant({ content: `<p>${"a".repeat(91)}</p>` })).toBe(
      "text",
    );
  });

  it("groups consecutive score-only reviews up to four at a time", () => {
    const items = [
      makeItem("1", null),
      makeItem("2", null),
      makeItem("3", null),
      makeItem("4", null),
      makeItem("5", null),
      makeItem("6", "<p>Texto</p>"),
      makeItem("7", null),
    ];

    const blocks = groupReviewFeedBlocks(items);

    expect(blocks.map((block) => block.kind)).toEqual([
      "group",
      "group",
      "review",
      "group",
    ]);
    expect(isGroupedScoreOnlyBlock(blocks[0])).toBe(true);
    expect(
      blocks[0].kind === "group" && blocks[0].items.map((item) => item.id),
    ).toEqual(["1", "2", "3", "4"]);
    expect(isGroupedScoreOnlyBlock(blocks[1])).toBe(false);
    expect(
      blocks[1].kind === "group" && blocks[1].items.map((item) => item.id),
    ).toEqual(["5"]);
  });

  it("formats ratings with the feed locale", () => {
    expect(formatFeedRating(4.5, "pt-BR")).toBe("4,5");
    expect(formatFeedRating(4.5, "en")).toBe("4.5");
    expect(formatFeedRating(4, "en")).toBe("4");
  });

  it("gives repeated non-consecutive days unique index keys", () => {
    const withDate = (id: string, monthIndex: number, day: number) => ({
      ...makeItem(id, "<p>Texto</p>"),
      createdAt: new Date(2025, monthIndex, day, 12).toISOString(),
    });
    const items = [
      withDate("1", 5, 6),
      withDate("2", 5, 5),
      withDate("3", 4, 31),
      withDate("4", 5, 5),
      withDate("5", 3, 2),
    ];
    const t = ((key: string) => key) as Parameters<
      typeof getReviewFeedIndexEntries
    >[2];

    const groups = getReviewFeedIndexEntries(items, "en", t);

    expect(groups).toHaveLength(5);
    expect(groups.map((group) => group.label)).toEqual([
      "June 6",
      "June 5",
      "May 31",
      "June 5",
      "April 2",
    ]);
    expect(groups.map((group) => group.items.map((item) => item.id))).toEqual([
      ["1"],
      ["2"],
      ["3"],
      ["4"],
      ["5"],
    ]);
    expect(new Set(groups.map((group) => group.key)).size).toBe(5);
    expect(groups.map((group) => group.key)).toEqual([
      "2025-5-6",
      "2025-5-5",
      "2025-4-31",
      "2025-5-5#1",
      "2025-3-2",
    ]);
  });

  it("still groups consecutive items of the same day", () => {
    const withDate = (id: string, monthIndex: number, day: number) => ({
      ...makeItem(id, "<p>Texto</p>"),
      createdAt: new Date(2025, monthIndex, day, 12).toISOString(),
    });
    const items = [
      withDate("1", 5, 5),
      withDate("2", 5, 5),
      withDate("3", 5, 4),
      withDate("4", 5, 5),
    ];
    const t = ((key: string) => key) as Parameters<
      typeof getReviewFeedIndexEntries
    >[2];

    const groups = getReviewFeedIndexEntries(items, "en", t);

    expect(groups.map((group) => group.key)).toEqual([
      "2025-5-5",
      "2025-5-4",
      "2025-5-5#1",
    ]);
    expect(groups.map((group) => group.items.map((item) => item.id))).toEqual([
      ["1", "2"],
      ["3"],
      ["4"],
    ]);
  });
});

describe("RatingRuler", () => {
  const bucket = (rating: number, count: number, covers = 0) => ({
    rating,
    count,
    covers: Array.from({ length: covers }, (_, index) => ({
      reviewId: `review-${rating}-${index}`,
      profileUserId: "user-1",
      username: "Luna",
      game: {
        id: index + 1,
        name: `Game ${index}`,
        slug: `game-${index}`,
        cover: null,
      },
    })),
  });

  it("exposes pressed state, full labels, disables empty columns and separates cover clicks", () => {
    const summary = {
      rangeDays: 7 as const,
      total: 2,
      buckets: [
        bucket(0.5, 0),
        bucket(4.5, 2, 2),
        ...([1, 1.5, 2, 2.5, 3, 3.5, 4, 5] as const).map((rating) =>
          bucket(rating, 0),
        ),
      ],
    };
    const onToggleRating = vi.fn();
    const onCoverClick = vi.fn();

    const view = render(
      <RatingRuler
        layout={"web"}
        summary={summary}
        activeRating={4.5}
        onToggleRating={onToggleRating}
        onCoverClick={onCoverClick}
      />,
    );

    const columns = view.container.querySelectorAll<HTMLButtonElement>(
      "button[data-rating]",
    );
    const empty = view.container.querySelector<HTMLButtonElement>(
      'button[data-rating="0.5"]',
    );
    const active = view.container.querySelector<HTMLButtonElement>(
      'button[data-rating="4.5"]',
    );
    const other = view.container.querySelector<HTMLButtonElement>(
      'button[data-rating="1"]',
    );
    expect(columns).toHaveLength(10);
    expect(empty?.disabled).toBe(true);
    expect(active?.disabled).toBe(false);
    expect(active?.getAttribute("aria-pressed")).toBe("true");
    expect(active?.getAttribute("aria-label")).toContain(
      "reviews.feed.ruler.rating",
    );
    expect(active?.getAttribute("aria-label")).toContain("4,5");
    expect(active?.getAttribute("data-dimmed")).toBe("false");
    expect(other?.getAttribute("data-dimmed")).toBe("true");

    fireEvent.click(active as HTMLButtonElement);
    expect(onToggleRating).toHaveBeenCalledWith(4.5);

    const cover = active?.querySelector<HTMLElement>("[data-ruler-review-id]");
    expect(cover).not.toBeNull();
    fireEvent.click(cover as HTMLElement);
    expect(onCoverClick).toHaveBeenCalledWith("review-4.5-0", 4.5);
    expect(onToggleRating).toHaveBeenCalledTimes(1);
  });
});
