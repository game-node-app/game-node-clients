// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GameInfoReviewList } from "../../../../../packages/ui/src/components/game/info/review/GameInfoReviewList";
import { TrendingGamesList } from "../../../../../packages/ui/src/components/game/trending/TrendingGamesList";
import { TrendingReviewCarousel } from "../../../../../packages/ui/src/components/review/trending/TrendingReviewCarousel";

const state = vi.hoisted(() => ({
  gameItems: [2, 1] as number[],
  reviewItems: ["pinned", "other"] as string[],
  emptyReviewIds: [] as string[],
  loadingReviewIds: [] as string[],
  reviewsArgs: vi.fn(),
  gameArgs: vi.fn(),
  rankingArgs: vi.fn(),
}));
vi.mock("@tanstack/react-query", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-query")>(
    "@tanstack/react-query",
  );
  return {
    ...actual,
    // The carousel pre-fetches each review to drop the ones without text.
    useQueries: ({
      queries,
    }: {
      queries: Array<{ queryKey: readonly unknown[] }>;
    }) =>
      queries.map((query) => ({
        isLoading: state.loadingReviewIds.includes(String(query.queryKey[1])),
        data: {
          content: state.emptyReviewIds.includes(String(query.queryKey[1]))
            ? "<p></p>"
            : "<p>Great game</p>",
        },
      })),
  };
});
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@mantine/core", async () => {
  const React = await import("react");
  const actual =
    await vi.importActual<typeof import("@mantine/core")>("@mantine/core");
  const C = ({ children }: import("react").PropsWithChildren) =>
    React.createElement("div", null, children);
  return {
    ...actual,
    SimpleGrid: C,
    Skeleton: C,
    Group: C,
    Stack: C,
    Pagination: ({
      total,
      onChange,
    }: {
      total: number;
      onChange: (page: number) => void;
    }) =>
      React.createElement(
        "button",
        { onClick: () => onChange(2) },
        String(total),
      ),
  };
});
vi.mock("@mantine/carousel", async () => {
  const React = await import("react");
  const C = ({ children }: import("react").PropsWithChildren) =>
    React.createElement("div", null, children);
  C.Slide = C;
  return { Carousel: C };
});
vi.mock(
  "../../../../../packages/ui/src/components/general/DetailsBox",
  async () => {
    const React = await import("react");
    return {
      DetailsBox: ({
        children,
        enabled = true,
      }: import("react").PropsWithChildren<{ enabled?: boolean }>) =>
        enabled ? React.createElement("div", null, children) : null,
    };
  },
);
vi.mock(
  "../../../../../packages/ui/src/components/game/trending/TrendingGamesHero",
  async () => {
    const React = await import("react");
    return {
      TRENDING_HERO_MAX_GAMES: 5,
      TrendingGamesHero: ({
        games,
      }: {
        games: import("@repo/wrapper/server").Game[];
      }) =>
        React.createElement(
          React.Fragment,
          null,
          games.map((game) =>
            React.createElement("span", { key: game.id }, game.name),
          ),
        ),
    };
  },
);
vi.mock(
  "../../../../../packages/ui/src/components/general/card/TrendingReviewCard",
  async () => {
    const React = await import("react");
    return {
      TrendingReviewCard: ({ reviewId }: { reviewId: string }) =>
        React.createElement("span", null, reviewId),
    };
  },
);
vi.mock(
  "../../../../../packages/ui/src/components/general/hooks/useOnMobile",
  () => ({ useOnMobile: () => false }),
);
vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "actor" }),
);
vi.mock(
  "../../../../../packages/ui/src/components/statistics/hooks/useTrendingGames",
  () => ({
    useTrendingGames: () => ({
      data: { items: state.gameItems.map((sourceId) => ({ sourceId })) },
      isLoading: false,
    }),
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/statistics/hooks/useTrendingReviews",
  () => ({
    useTrendingReviews: (
      dto: Parameters<typeof import("@repo/ui").useTrendingReviews>[0],
    ) => {
      state.rankingArgs(dto);
      return {
        data: {
          items: state.reviewItems.map((sourceId) => ({ sourceId })),
          pagination: {
            limit: 7,
            offset: dto.offset,
            hasNextPage: true,
          },
        },
        isLoading: false,
      };
    },
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useGames",
  () => ({
    useGames: (dto: Parameters<typeof import("@repo/ui").useGames>[0]) => {
      state.gameArgs(dto);
      return {
        data: dto.gameIds?.length
          ? [
              { id: 1, name: "first" },
              { id: 2, name: "second" },
            ]
          : [],
        isLoading: false,
      };
    },
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/review/hooks/useReviews",
  () => ({
    useReviews: (ids: Parameters<typeof import("@repo/ui").useReviews>[0]) => {
      state.reviewsArgs(ids);
      return {
        data: ids ? [{ id: "other" }, { id: "pinned" }] : [],
        isLoading: false,
      };
    },
  }),
);
vi.mock("../../../../../packages/ui/src/components/index", async () => {
  const React = await import("react");
  return {
    CenteredErrorMessage: ({ message }: { message: string }) =>
      React.createElement("span", null, message),
    CenteredLoading: () => null,
    ReviewListItem: ({
      review,
    }: {
      review: import("@repo/wrapper/server").Review;
    }) => React.createElement("span", null, review.id),
    ReviewListItemModal: () => null,
  };
});
afterEach(() => {
  cleanup();
  state.gameItems = [2, 1];
  state.reviewItems = ["pinned", "other"];
  state.emptyReviewIds = [];
  state.loadingReviewIds = [];
  state.reviewsArgs.mockClear();
  state.gameArgs.mockClear();
  state.rankingArgs.mockClear();
});

it("renders home games and reviews in ranking order and hides an empty ranking", () => {
  const games = render(<TrendingGamesList />);
  expect(games.container.textContent).toBe("secondfirst");
  games.unmount();
  const reviews = render(<TrendingReviewCarousel />);
  expect(reviews.container.textContent).toBe("pinnedother");
  reviews.unmount();
  state.emptyReviewIds = ["pinned"];
  const withoutRatingOnly = render(<TrendingReviewCarousel />);
  expect(withoutRatingOnly.container.textContent).toBe("other");
  withoutRatingOnly.unmount();
  state.emptyReviewIds = [];
  state.gameItems = [];
  const empty = render(<TrendingGamesList />);
  expect(empty.container.textContent).toBe("");
  expect(state.gameArgs).toHaveBeenLastCalledWith(
    expect.objectContaining({ gameIds: [] }),
  );
});

it("shows loaded reviews while other ranked reviews are pending", () => {
  state.loadingReviewIds = ["pinned"];
  const page = render(<TrendingReviewCarousel />);
  expect(page.container.textContent).toBe("other");

  state.loadingReviewIds = [];
  page.rerender(<TrendingReviewCarousel />);
  expect(page.container.textContent).toBe("pinnedother");
});

it("keeps eligible pins in order, respects exclusion and pages while more results exist", () => {
  const page = render(
    <GameInfoReviewList gameId={5} targetReviewId="pinned" />,
  );
  expect(page.container.textContent).toContain("pinnedother");
  expect(state.rankingArgs).toHaveBeenLastCalledWith(
    expect.objectContaining({
      gameId: 5,
      reviewId: "pinned",
      excludeOwn: true,
      period: "all",
      offset: 0,
    }),
  );
  // Page count follows `hasNextPage` (the ranking no longer returns a total).
  fireEvent.click(screen.getByText("2"));
  expect(state.rankingArgs).toHaveBeenLastCalledWith(
    expect.objectContaining({ offset: 7 }),
  );
  state.reviewItems = ["other"];
  page.rerender(<GameInfoReviewList gameId={6} targetReviewId="pinned" />);
  expect(state.rankingArgs).toHaveBeenLastCalledWith(
    expect.objectContaining({ gameId: 6, offset: 0 }),
  );
  expect(page.container.textContent).not.toContain("pinned");
  state.reviewItems = [];
  page.rerender(<GameInfoReviewList gameId={6} />);
  expect(state.reviewsArgs).toHaveBeenLastCalledWith(undefined);
});
