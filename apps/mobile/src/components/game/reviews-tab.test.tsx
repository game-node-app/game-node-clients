// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { GameInfoReviewList } from "../../../../../packages/ui/src/components/game/info/review/GameInfoReviewList";

const state = vi.hoisted(() => ({
  ownReview: null as { id: string } | null,
  rankingIds: ["r1", "r2", "own"] as string[],
  reviewsById: [{ id: "r1" }, { id: "r2" }, { id: "own" }],
  reviewsPage: { data: [] as { id: string }[], totalItems: 0 },
  total: 10,
  trendingArgs: vi.fn(),
  reviewsByIdArgs: vi.fn(),
  reviewsPageArgs: vi.fn(),
  modalIds: [] as (string | undefined)[],
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { resolvedLanguage: "en", language: "en" },
  }),
}));

vi.mock("../../../../../packages/ui/src/components/index", () => ({
  CenteredErrorMessage: ({ message }: { message: string }) =>
    React.createElement("span", null, message),
  CenteredLoading: () => null,
  ReviewListItemModal: ({ reviewId }: { reviewId?: string }) => {
    state.modalIds.push(reviewId);
    return null;
  },
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "actor" }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/hooks/useReviewForUserIdAndGameId",
  () => ({
    useReviewForUserIdAndGameId: () => ({ data: state.ownReview }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/statistics/hooks/useTrendingReviews",
  () => ({
    useTrendingReviews: (
      dto: Parameters<typeof import("@repo/ui").useTrendingReviews>[0],
      options?: { enabled?: boolean },
    ) => {
      state.trendingArgs(dto, options);
      return {
        data:
          (options?.enabled ?? true)
            ? { items: state.rankingIds.map((sourceId) => ({ sourceId })) }
            : undefined,
        isLoading: false,
        isError: false,
      };
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/hooks/useReviews",
  () => ({
    useReviews: (ids: string[] | undefined) => {
      state.reviewsByIdArgs(ids);
      return {
        data: ids ? state.reviewsById : undefined,
        isLoading: false,
        isError: false,
      };
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/hooks/useReviewsForGameId",
  () => ({
    default: (gameId: number, dto: unknown, enabled: boolean) => {
      state.reviewsPageArgs(gameId, dto, enabled);
      return {
        data: enabled ? state.reviewsPage : undefined,
        isLoading: false,
        isError: false,
      };
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/hooks/useReviewsScore",
  () => ({
    useReviewsScore: () => ({
      data: { distribution: { total: state.total } },
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/game/info/review/GameReviewCard",
  () => ({
    GameReviewCard: ({ review }: { review: { id: string } }) =>
      React.createElement("span", { "data-testid": "review-card" }, review.id),
  }),
);

const cardIds = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-testid="review-card"]')].map(
    (node) => node.textContent,
  );

afterEach(() => {
  cleanup();
  state.ownReview = null;
  state.rankingIds = ["r1", "r2", "own"];
  state.reviewsPage = { data: [], totalItems: 0 };
  state.total = 10;
  state.trendingArgs.mockClear();
  state.reviewsByIdArgs.mockClear();
  state.reviewsPageArgs.mockClear();
  state.modalIds = [];
});

it("orders by 'Em alta' through the review rankings and keeps the own review out", () => {
  state.ownReview = { id: "own" };

  const page = render(
    <GameInfoReviewList gameId={5} targetReviewId="pinned" />,
  );

  expect(state.trendingArgs).toHaveBeenLastCalledWith(
    expect.objectContaining({
      period: "all",
      gameId: 5,
      reviewId: "pinned",
      excludeOwn: true,
      offset: 0,
      limit: 7,
    }),
    { enabled: true },
  );
  // The ranking is ordered server-side; the cards follow that order.
  expect(cardIds(page.container)).toEqual(["r1", "r2"]);
  // The deep link still opens the review in its modal.
  expect(state.modalIds.at(-1)).toBe("pinned");
  // Caption reflects the total and the current ordering.
  expect(page.container.textContent).toContain("game.page.reviews.caption");
  expect(page.container.textContent).toContain(
    "game.page.reviews.sort.trending",
  );
});

it("maps 'Recentes' and 'Nota' to the server orderBy and hides the own review", () => {
  state.ownReview = { id: "own" };
  state.reviewsPage = { data: [{ id: "r3" }, { id: "own" }], totalItems: 2 };

  const page = render(<GameInfoReviewList gameId={5} />);

  fireEvent.click(screen.getByText("game.page.reviews.sort.recent"));
  expect(state.reviewsPageArgs).toHaveBeenLastCalledWith(
    5,
    expect.objectContaining({
      offset: 0,
      limit: 7,
      orderBy: { createdAt: "DESC" },
    }),
    true,
  );
  expect(cardIds(page.container)).toEqual(["r3"]);

  fireEvent.click(screen.getByText("game.page.reviews.sort.rating"));
  expect(state.reviewsPageArgs).toHaveBeenLastCalledWith(
    5,
    expect.objectContaining({ orderBy: { rating: "DESC" } }),
    true,
  );
});

it("pages the community list on the server with numeric pages and a gap", () => {
  state.total = 100; // 15 pages of 7

  const page = render(<GameInfoReviewList gameId={5} />);
  const pagination = page.container.querySelector(
    '[data-slot="game-review-pagination"]',
  ) as HTMLElement;

  expect(pagination.textContent).toBe("123…15");
  const pages = pagination.querySelectorAll(
    '[data-slot="game-review-pagination-page"]',
  );
  expect(pages).toHaveLength(4);

  // Third button is page 3.
  fireEvent.click(pages[2]);
  expect(state.trendingArgs).toHaveBeenLastCalledWith(
    expect.objectContaining({ offset: 14, gameId: 5 }),
    { enabled: true },
  );
  expect(pages[2].getAttribute("aria-current")).toBe("page");

  // Changing the ordering starts over from the first page.
  fireEvent.click(screen.getByText("game.page.reviews.sort.recent"));
  expect(state.reviewsPageArgs).toHaveBeenLastCalledWith(
    5,
    expect.objectContaining({ offset: 0 }),
    true,
  );
});
