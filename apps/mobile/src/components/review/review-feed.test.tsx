// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  GameReviewsFeedResponseDto,
  ProfileReviewsSummaryDto,
  ReviewFeedItemDto,
} from "@repo/wrapper/server";
import {
  CommentService,
  FindAllCommentsDto,
  ReviewFeedAuthorContextDto,
  ReviewsService,
  StatisticsSourceRequestDto,
  TranslationsService,
} from "@repo/wrapper/server";
import {
  formatFeedRating,
  getReviewFeedIndexEntries,
  getReviewVariant,
  groupReviewFeedBlocks,
  isGroupedScoreOnlyBlock,
} from "../../../../../packages/ui/src/components/review/feed/feedModel";
import { RatingRuler } from "../../../../../packages/ui/src/components/review/feed/RatingRuler";
import { useInfiniteComments } from "../../../../../packages/ui/src/components/comment/hooks/useInfiniteComments";
import {
  GAME_REVIEWS_FEED_PAGE_SIZE,
  GAME_REVIEWS_FEED_QUERY_KEY,
  useGameReviewsFeed,
} from "../../../../../packages/ui/src/components/review/feed/useGameReviewsFeed";
import {
  PROFILE_REVIEWS_FEED_PAGE_SIZE,
  PROFILE_REVIEWS_FEED_QUERY_KEY,
  useProfileReviewsFeed,
} from "../../../../../packages/ui/src/components/review/feed/useProfileReviewsFeed";
import { ReviewFeedCursorFooter } from "../../../../../packages/ui/src/components/review/feed/ReviewFeedCursorFooter";
import { ContextualReviewItem } from "../../../../../packages/ui/src/components/review/feed/ContextualReviewItem";
import {
  FeedCommentRow,
  ReviewCommentsThread,
} from "../../../../../packages/ui/src/components/review/feed/ReviewFeedComments";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
    i18n: { resolvedLanguage: "pt-BR", language: "pt-BR" },
  }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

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

function makeContextualItem(
  overrides: Partial<ReviewFeedItemDto> & {
    id: string;
    content: string | null;
  },
): ReviewFeedItemDto {
  const base = makeItem(overrides.id, overrides.content, overrides.rating ?? 4);
  const { profile, game, ...rest } = overrides;
  return {
    ...base,
    ...rest,
    gameId: overrides.gameId ?? 7,
    profile: {
      userId: "user-1",
      username: "Luna",
      slug: "luna",
      avatar: null,
      ...(profile ?? {}),
    } as unknown as ReviewFeedItemDto["profile"],
    game: {
      id: 7,
      name: "Hades",
      slug: "hades",
      cover: null,
      ...(game ?? {}),
    },
  };
}

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity },
      mutations: { retry: false },
    },
  });
}

function seedReviewStats(client: QueryClient, item: ReviewFeedItemDto) {
  client.setQueryData(
    [
      "statistics",
      StatisticsSourceRequestDto.sourceType.REVIEW,
      item.id,
      "anonymous",
    ],
    {
      viewsCount: item.statistics.viewsCount,
      likesCount: item.statistics.likesCount,
      commentsCount: item.statistics.commentsCount,
      isLiked: item.statistics.isLiked,
      isViewed: item.statistics.isViewed,
      sourceType: StatisticsSourceRequestDto.sourceType.REVIEW,
      sourceId: item.id,
    },
  );
}

function createHookWrapper(client = createClient()) {
  return {
    client,
    wrapper: function Wrapper({ children }: PropsWithChildren) {
      return (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      );
    },
  };
}

function createComponentWrapper(client = createClient()) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <MantineProvider>
        <QueryClientProvider client={client}>
          <UIProvider
            presenters={{
              Link: ({ href, children: linkChildren, ...others }) => (
                <a href={href} {...others}>
                  {linkChildren}
                </a>
              ),
            }}
            hooks={{
              useRouter: () => ({
                pathname: "/",
                asPath: "/",
                back: () => {},
                push: async () => {},
                query: new URLSearchParams(),
              }),
            }}
          >
            {children}
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    );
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

    const cover = view.container.querySelector<HTMLButtonElement>(
      'button[data-ruler-review-id="review-4.5-0"]',
    );
    expect(cover).not.toBeNull();
    expect(cover?.tagName).toBe("BUTTON");
    expect(cover?.getAttribute("aria-label")).toContain(
      "reviews.feed.ruler.openReview",
    );
    expect(view.container.querySelector("button button")).toBeNull();
    fireEvent.click(cover as HTMLButtonElement);
    expect(onCoverClick).toHaveBeenCalledWith("review-4.5-0", 4.5);
    expect(onToggleRating).toHaveBeenCalledTimes(1);
  });

  it("accepts a profile summary without rangeDays and toggles the filter on cover click when no cover handler is given", () => {
    const summary: ProfileReviewsSummaryDto = {
      total: 2,
      median: 4.5,
      buckets: [
        bucket(4.5, 2, 2),
        ...([0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5] as const).map((rating) =>
          bucket(rating, 0),
        ),
      ],
    };
    const onToggleRating = vi.fn();

    const view = render(
      <RatingRuler
        layout={"mobile"}
        summary={summary}
        activeRating={undefined}
        onToggleRating={onToggleRating}
      />,
    );

    const active = view.container.querySelector<HTMLButtonElement>(
      'button[data-rating="4.5"]',
    );
    expect(active?.getAttribute("aria-pressed")).toBe("false");
    const cover = view.container.querySelector<HTMLButtonElement>(
      "button[data-ruler-review-id]",
    );
    expect(cover).not.toBeNull();
    fireEvent.click(cover as HTMLButtonElement);
    expect(onToggleRating).toHaveBeenCalledWith(4.5);
  });
});

describe("review comments thread", () => {
  it("shows a retry action when the initial comments page fails", async () => {
    const commentsSpy = vi
      .spyOn(CommentService, "commentControllerFindAllCursorV1")
      .mockRejectedValueOnce(new Error("comments failed"))
      .mockResolvedValueOnce({
        data: [],
        nextCursor: null,
        hasNextPage: false,
        totalItems: 0,
      });
    const client = createClient();
    const { wrapper } = createHookWrapper(client);

    const { result } = renderHook(
      () =>
        useInfiniteComments({
          sourceId: "review-1",
          sourceType: FindAllCommentsDto.sourceType.REVIEW,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isError).toBe(true));
    const view = render(<ReviewCommentsThread query={result.current} />, {
      wrapper: createComponentWrapper(client),
    });
    expect(
      view.container.querySelector('[data-slot="review-comments-error"]'),
    ).not.toBeNull();
    fireEvent.click(view.getByRole("button", { name: "actions.retry" }));
    await waitFor(() => expect(commentsSpy).toHaveBeenCalledTimes(2));
  });
});

describe("review feed cursor footer", () => {
  it("renders the next-page loading skeleton with the requested anchor", () => {
    const view = render(
      <ReviewFeedCursorFooter
        layout={"web"}
        anchor={"cover"}
        context={"profile"}
        isLoading
      />,
    );

    const root = view.container.querySelector(
      '[data-slot="review-feed-cursor-footer"]',
    );
    expect(root?.getAttribute("data-state")).toBe("loading");
    expect(root?.getAttribute("data-anchor")).toBe("cover");
    expect(root?.getAttribute("data-layout")).toBe("web");
  });

  it("uses the contextual review geometry for the loading skeleton", () => {
    const web = render(
      <ReviewFeedCursorFooter layout={"web"} anchor={"person"} isLoading />,
    );
    const webRoot = web.container.querySelector(
      '[data-slot="review-feed-cursor-footer"]',
    ) as HTMLElement;
    const identity = webRoot.querySelector(
      '[data-slot="review-feed-skeleton-identity"]',
    );
    expect(identity).not.toBeNull();
    expect(
      identity?.querySelector('[data-slot="review-feed-skeleton-avatar"]'),
    ).not.toBeNull();
    expect(
      identity?.querySelector('[data-slot="review-feed-skeleton-name"]'),
    ).not.toBeNull();
    expect(
      identity?.querySelector('[data-slot="review-feed-skeleton-time"]'),
    ).not.toBeNull();
    expect(
      webRoot.querySelector('[data-slot="review-feed-skeleton-body"]'),
    ).not.toBeNull();
    cleanup();

    const mobile = render(
      <ReviewFeedCursorFooter layout={"mobile"} anchor={"cover"} isLoading />,
    );
    const mobileRoot = mobile.container.querySelector(
      '[data-slot="review-feed-cursor-footer"]',
    ) as HTMLElement;
    const header = mobileRoot.querySelector(
      '[data-slot="review-feed-skeleton-header"]',
    );
    expect(header).not.toBeNull();
    expect(
      header?.querySelector('[data-slot="review-feed-skeleton-cover"]'),
    ).not.toBeNull();
    expect(
      header?.querySelector('[data-slot="review-feed-skeleton-name"]'),
    ).not.toBeNull();
    expect(
      header?.querySelector('[data-slot="review-feed-skeleton-time"]'),
    ).not.toBeNull();
    const body = mobileRoot.querySelector(
      '[data-slot="review-feed-skeleton-body"]',
    );
    expect(body).not.toBeNull();
    expect(header?.contains(body ?? null)).toBe(false);
  });

  it("renders the next-page error bar and retries", () => {
    const onRetry = vi.fn();
    const view = render(
      <ReviewFeedCursorFooter
        layout={"mobile"}
        anchor={"person"}
        context={"game"}
        isError
        onRetry={onRetry}
      />,
    );

    expect(view.container.textContent).toContain(
      "reviews.game.states.loadMoreError",
    );
    const button = view.getByRole("button");
    expect(button.textContent).toContain("reviews.game.states.retry");
    fireEvent.click(button);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders the centered end-of-list caption with the count", () => {
    const view = render(
      <ReviewFeedCursorFooter
        layout={"mobile"}
        anchor={"person"}
        context={"profile"}
        endOfList
        count={12}
      />,
    );

    expect(view.container.textContent).toContain("reviews.profile.endOfList");
    expect(view.container.textContent).toContain('"count":12');
  });
});

describe("contextual review items", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.spyOn(
      TranslationsService,
      "translationControllerFindTranslationsV1",
    ).mockResolvedValue([]);
  });

  it("renders a game web text review with the author column, context and body", () => {
    const item = makeContextualItem({
      id: "r1",
      content: `<p>${"palavra ".repeat(30)}</p>`,
      authorContext: {
        status: ReviewFeedAuthorContextDto.status.FINISHED,
        platform: "PC",
        playtimeSeconds: 112 * 3600,
      },
    });
    const client = createClient();
    seedReviewStats(client, item);
    const view = render(
      <ContextualReviewItem item={item} context={"game"} layout={"web"} />,
      { wrapper: createComponentWrapper(client) },
    );

    const article = view.container.querySelector(
      '[data-slot="contextual-review-item"]',
    );
    expect(article?.getAttribute("data-context")).toBe("game");
    expect(article?.getAttribute("data-layout")).toBe("web");
    expect(view.getByText("Luna")).toBeTruthy();
    expect(
      view.container.querySelector('[data-slot="contextual-review-body"]'),
    ).not.toBeNull();
    expect(view.container.textContent).toContain("palavra");
    expect(view.container.textContent).toContain("reviews.feed.context.hours");
    expect(view.container.textContent).toContain(
      "reviews.feed.status.finished",
    );
    expect(view.container.textContent).toContain("PC");
    expect(
      Array.from(view.container.querySelectorAll("a")).some(
        (anchor) => anchor.getAttribute("href") === "/profile/user-1",
      ),
    ).toBe(true);
  });

  it("renders a short game web review through the shared body without a context element when authorContext is null", () => {
    const item = makeContextualItem({
      id: "r2",
      content: "<p>Jogo incrível</p>",
      authorContext: null,
    });
    const client = createClient();
    seedReviewStats(client, item);
    const view = render(
      <ContextualReviewItem item={item} context={"game"} layout={"web"} />,
      { wrapper: createComponentWrapper(client) },
    );

    const body = view.container.querySelector(
      '[data-slot="contextual-review-body"]',
    );
    expect(body?.textContent).toContain("Jogo incrível");
    expect(
      view.container.querySelector('[data-slot="contextual-review-phrase"]'),
    ).toBeNull();
    expect(
      view.container.querySelector('[data-slot="contextual-review-context"]'),
    ).toBeNull();
    expect(view.container.textContent).not.toContain(
      "reviews.feed.context.hours",
    );
    expect(
      view.container.querySelector('[data-slot="library-stars"]'),
    ).not.toBeNull();
  });

  it("opens the author sheet and comments sheet on game mobile", () => {
    const item = makeContextualItem({
      id: "r3",
      content: "<p>Bom demais</p>",
      statistics: {
        viewsCount: 0,
        likesCount: 0,
        commentsCount: 2,
        isLiked: false,
        isViewed: false,
      },
    });
    const client = createClient();
    seedReviewStats(client, item);
    const onOpenAuthorSheet = vi.fn();
    const onOpenCommentsSheet = vi.fn();
    const view = render(
      <ContextualReviewItem
        item={item}
        context={"game"}
        layout={"mobile"}
        onOpenAuthorSheet={onOpenAuthorSheet}
        onOpenCommentsSheet={onOpenCommentsSheet}
      />,
      { wrapper: createComponentWrapper(client) },
    );

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="contextual-review-author-avatar"]',
      ) as HTMLButtonElement,
    );
    expect(onOpenAuthorSheet).toHaveBeenCalledWith(item);

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="review-feed-comment-button"]',
      ) as HTMLButtonElement,
    );
    expect(onOpenCommentsSheet).toHaveBeenCalledWith(item);
    expect(
      view.container.querySelector('[data-slot="review-feed-comments"]'),
    ).toBeNull();
  });

  it("renders inline comments on game mobile when no comments sheet callback is given", async () => {
    const item = makeContextualItem({ id: "r4", content: "<p>Bom demais</p>" });
    const client = createClient();
    seedReviewStats(client, item);
    const commentsSpy = vi
      .spyOn(CommentService, "commentControllerFindAllCursorV1")
      .mockResolvedValue({
        data: [],
        nextCursor: null,
        hasNextPage: false,
        totalItems: 0,
      });
    const view = render(
      <ContextualReviewItem item={item} context={"game"} layout={"mobile"} />,
      { wrapper: createComponentWrapper(client) },
    );

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="review-feed-comment-button"]',
      ) as HTMLButtonElement,
    );
    expect(
      view.container.querySelector('[data-slot="review-feed-comments"]'),
    ).not.toBeNull();
    await waitFor(() => {
      expect(commentsSpy).toHaveBeenCalledWith("r4", "review", undefined, 20);
    });
  });

  it("renders a profile web review with cover and title links and no context element when authorContext is null", () => {
    const item = makeContextualItem({
      id: "r5",
      content: `<p>${"texto ".repeat(30)}</p>`,
      authorContext: null,
    });
    const client = createClient();
    seedReviewStats(client, item);
    const view = render(
      <ContextualReviewItem item={item} context={"profile"} layout={"web"} />,
      { wrapper: createComponentWrapper(client) },
    );

    const href = "/game/7?tab=reviews";
    const links = Array.from(view.container.querySelectorAll("a"));
    expect(
      links.some(
        (anchor) =>
          anchor.getAttribute("data-slot") === "contextual-review-cover" &&
          anchor.getAttribute("href") === href,
      ),
    ).toBe(true);
    expect(
      links.some(
        (anchor) =>
          anchor.getAttribute("data-slot") === "contextual-review-title" &&
          anchor.getAttribute("href") === href,
      ),
    ).toBe(true);
    expect(
      view.container.querySelector('[data-slot="contextual-review-context"]'),
    ).toBeNull();
    const time = view.container.querySelector(
      '[data-slot="contextual-review-time"]',
    );
    expect(time?.textContent?.length).toBeGreaterThan(0);
    expect(
      time?.closest('[data-slot="contextual-review-identity"]'),
    ).not.toBeNull();
  });

  it("renders a short profile web review through the shared body with context in the header and time in the identity", () => {
    const item = makeContextualItem({
      id: "r6",
      content: "<p>Curto e marcante</p>",
      authorContext: {
        status: ReviewFeedAuthorContextDto.status.FINISHED,
        platform: "PC",
        playtimeSeconds: 112 * 3600,
      },
    });
    const client = createClient();
    seedReviewStats(client, item);
    const view = render(
      <ContextualReviewItem item={item} context={"profile"} layout={"web"} />,
      { wrapper: createComponentWrapper(client) },
    );

    const body = view.container.querySelector(
      '[data-slot="contextual-review-body"]',
    );
    expect(body?.textContent).toContain("Curto e marcante");
    expect(
      view.container.querySelector('[data-slot="contextual-review-phrase"]'),
    ).toBeNull();
    const contextText = view.container.querySelector(
      '[data-slot="contextual-review-context"]',
    )?.textContent;
    expect(contextText).toContain("reviews.profile.contextHoursCompact");
    expect(contextText).toContain("reviews.feed.status.finished");
    expect(contextText).toContain("PC");
    const time = view.container.querySelector(
      '[data-slot="contextual-review-time"]',
    );
    expect(time?.textContent?.length).toBeGreaterThan(0);
    expect(contextText).not.toContain(time?.textContent ?? "");
    expect(
      Array.from(view.container.querySelectorAll("a")).some(
        (anchor) =>
          anchor.textContent === "Hades" &&
          anchor.getAttribute("href") === "/game/7?tab=reviews",
      ),
    ).toBe(true);
  });

  it("opens the game sheet from the cover on profile mobile and uses compact context", () => {
    const item = makeContextualItem({
      id: "r7",
      content: "<p>Muito bom</p>",
      authorContext: {
        status: ReviewFeedAuthorContextDto.status.FINISHED,
        platform: "PC",
        playtimeSeconds: 112 * 3600,
      },
    });
    const client = createClient();
    seedReviewStats(client, item);
    const onOpenGameSheet = vi.fn();
    const view = render(
      <ContextualReviewItem
        item={item}
        context={"profile"}
        layout={"mobile"}
        onOpenGameSheet={onOpenGameSheet}
      />,
      { wrapper: createComponentWrapper(client) },
    );

    const cover = view.container.querySelector<HTMLElement>(
      '[data-slot="contextual-review-cover"]',
    );
    expect(cover?.tagName).toBe("BUTTON");
    fireEvent.click(cover as HTMLElement);
    expect(onOpenGameSheet).toHaveBeenCalledWith(item);
    const contextText = view.container.querySelector(
      '[data-slot="contextual-review-context"]',
    )?.textContent;
    expect(contextText).toContain("reviews.profile.contextHoursCompact");
    expect(contextText).toContain("reviews.feed.status.finished");
    expect(contextText).toContain("PC");
    expect(
      view.container.querySelector('[data-slot="contextual-review-body"]')
        ?.textContent,
    ).toContain("Muito bom");
    const title = view.getByRole("link", { name: "Hades" });
    expect(title.getAttribute("href")).toBe("/game/7?tab=reviews");
  });

  it.each(["game", "profile"] as const)(
    "keeps one anatomy for %s reviews across every content length and layout",
    (context) => {
      const contents = [
        { key: "empty", content: null, hasContent: false, text: null },
        {
          key: "short",
          content: "<p>Jogo incrível</p>",
          hasContent: true,
          text: "Jogo incrível",
        },
        {
          key: "long",
          content: `<p>${"palavra ".repeat(55)}</p>`,
          hasContent: true,
          text: "palavra",
        },
      ] as const;

      (["web", "mobile"] as const).forEach((layout) => {
        const bodyClasses = new Map<string, string>();
        contents.forEach((contentCase) => {
          const item = makeContextualItem({
            id: `${context}-${layout}-${contentCase.key}`,
            content: contentCase.content,
            authorContext: {
              status: ReviewFeedAuthorContextDto.status.FINISHED,
              platform: "PC",
              playtimeSeconds: 112 * 3600,
            },
          });
          const client = createClient();
          seedReviewStats(client, item);
          const view = render(
            <ContextualReviewItem
              item={item}
              context={context}
              layout={layout}
            />,
            { wrapper: createComponentWrapper(client) },
          );

          const article = view.container.querySelector<HTMLElement>(
            '[data-slot="contextual-review-item"]',
          );
          expect(article).not.toBeNull();
          expect(article?.getAttribute("data-has-content")).toBe(
            String(contentCase.hasContent),
          );
          expect(article?.getAttribute("data-context")).toBe(context);
          expect(article?.getAttribute("data-layout")).toBe(layout);

          const slots = Array.from(
            article?.querySelectorAll<HTMLElement>("[data-slot]") ?? [],
          ).map((element) => element.getAttribute("data-slot"));
          if (layout === "web") {
            expect(slots).toContain("contextual-review-identity");
          }
          expect(slots).toContain("contextual-review-header");
          expect(slots).toContain("contextual-review-menu");
          expect(slots).toContain("contextual-review-actions");

          const leafSlots = slots.filter(
            (slot) =>
              slot !== "contextual-review-item" &&
              slot !== "contextual-review-identity" &&
              slot !== "contextual-review-header",
          );
          const expectedLeafSlots =
            context === "game"
              ? [
                  "contextual-review-author-avatar",
                  "contextual-review-author-name",
                  "contextual-review-time",
                  "library-stars",
                  "contextual-review-context",
                  "contextual-review-menu",
                  ...(contentCase.hasContent ? ["contextual-review-body"] : []),
                  "contextual-review-actions",
                  "review-feed-comment-button",
                ]
              : [
                  "contextual-review-cover",
                  "contextual-review-title",
                  "contextual-review-time",
                  "library-stars",
                  "contextual-review-context",
                  "contextual-review-menu",
                  ...(contentCase.hasContent ? ["contextual-review-body"] : []),
                  "contextual-review-actions",
                  "review-feed-comment-button",
                ];
          expect(leafSlots).toEqual(expectedLeafSlots);

          const time = article?.querySelector<HTMLElement>(
            '[data-slot="contextual-review-time"]',
          );
          expect(time?.textContent?.length).toBeGreaterThan(0);
          expect(
            time?.closest(
              '[data-slot="contextual-review-identity"], [data-slot="contextual-review-header"]',
            ),
          ).not.toBeNull();
          const contextElement = article?.querySelector<HTMLElement>(
            '[data-slot="contextual-review-context"]',
          );
          expect(contextElement).not.toBeNull();
          expect(
            contextElement?.querySelector(
              '[data-slot="contextual-review-time"]',
            ),
          ).toBeNull();
          expect(contextElement?.textContent).not.toContain(
            time?.textContent ?? "",
          );
          if (layout === "mobile" || context === "profile") {
            expect(contextElement?.textContent).toContain(
              "reviews.profile.contextHoursCompact",
            );
          } else {
            expect(contextElement?.textContent).toContain(
              "reviews.feed.context.hours",
            );
          }

          const body = article?.querySelector<HTMLElement>(
            '[data-slot="contextual-review-body"]',
          );
          if (contentCase.hasContent) {
            expect(body).not.toBeNull();
            expect(body?.querySelector(".ProseMirror")).not.toBeNull();
            expect(body?.textContent).toContain(contentCase.text);
            expect(
              article?.querySelector('[data-slot="contextual-review-phrase"]'),
            ).toBeNull();
            bodyClasses.set(contentCase.key, body?.className ?? "");
          } else {
            expect(body).toBeNull();
            expect(
              article?.querySelector('[data-slot="contextual-review-phrase"]'),
            ).toBeNull();
            expect(
              article?.querySelector('[data-slot^="contextual-score-"]'),
            ).toBeNull();
          }

          const actionButtons = article?.querySelectorAll(
            '[data-slot="contextual-review-actions"] button',
          );
          expect(actionButtons?.length).toBe(2);
          expect(
            article?.querySelector('[data-slot="review-feed-comment-button"]'),
          ).not.toBeNull();
          cleanup();
        });
        expect(bodyClasses.get("short")).toBeDefined();
        expect(bodyClasses.get("short")).toBe(bodyClasses.get("long"));
      });
    },
  );

  it("clamps an overflowing review and expands it on demand", () => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(162);
    const item = makeContextualItem({
      id: "overflow",
      content: `<p>${"palavra ".repeat(200)}</p>`,
    });
    const client = createClient();
    seedReviewStats(client, item);
    const view = render(
      <ContextualReviewItem item={item} context={"game"} layout={"web"} />,
      { wrapper: createComponentWrapper(client) },
    );
    const body = view.container.querySelector<HTMLElement>(
      '[data-slot="contextual-review-body"]',
    );
    expect(body?.className).toContain("textClamp");
    fireEvent.click(
      view.getByRole("button", {
        name: "reviews.feed.actions.continueReading",
      }),
    );
    expect(body?.className).not.toContain("textClamp");
    expect(
      view.queryByRole("button", {
        name: "reviews.feed.actions.continueReading",
      }),
    ).toBeNull();
  });

  it("treats media without text as a review without a body", () => {
    const item = makeContextualItem({
      id: "media-only",
      content: '<p><img src="https://example.com/a.png"></p>',
    });
    const client = createClient();
    seedReviewStats(client, item);
    const view = render(
      <ContextualReviewItem item={item} context={"game"} layout={"web"} />,
      { wrapper: createComponentWrapper(client) },
    );
    expect(
      view.container.querySelector('[data-slot="contextual-review-body"]'),
    ).toBeNull();
    expect(
      view.container.querySelector('[data-slot="contextual-review-actions"]'),
    ).not.toBeNull();
  });

  it("names the avatar link and reports keyboard focus", () => {
    const item = makeContextualItem({ id: "a11y", content: "<p>Bom</p>" });
    const client = createClient();
    seedReviewStats(client, item);
    const onFocused = vi.fn();
    const view = render(
      <ContextualReviewItem
        item={item}
        context={"game"}
        layout={"web"}
        onFocused={onFocused}
      />,
      { wrapper: createComponentWrapper(client) },
    );
    const links = view.getAllByRole("link", {
      name: item.profile.username,
    });
    expect(links).toHaveLength(2);
    links[0].focus();
    expect(onFocused).toHaveBeenCalledWith(item);
  });

  it.each(["game", "profile"] as const)(
    "renders a score-only %s review as a normal row and opens the mobile sheets",
    (context) => {
      const item = makeContextualItem({
        id: `score-${context}`,
        content: null,
      });
      const client = createClient();
      seedReviewStats(client, item);
      const onOpenAuthorSheet = vi.fn();
      const onOpenGameSheet = vi.fn();
      const onOpenCommentsSheet = vi.fn();
      const view = render(
        <ContextualReviewItem
          item={item}
          context={context}
          layout={"mobile"}
          onOpenAuthorSheet={onOpenAuthorSheet}
          onOpenGameSheet={onOpenGameSheet}
          onOpenCommentsSheet={onOpenCommentsSheet}
        />,
        { wrapper: createComponentWrapper(client) },
      );

      const article = view.container.querySelector<HTMLElement>(
        '[data-slot="contextual-review-item"]',
      );
      expect(article?.getAttribute("data-has-content")).toBe("false");
      expect(
        article?.querySelector('[data-slot="contextual-review-body"]'),
      ).toBeNull();
      expect(
        article?.querySelector('[data-slot="contextual-review-menu"]'),
      ).not.toBeNull();
      expect(article?.querySelectorAll("button").length).toBeGreaterThanOrEqual(
        3,
      );
      expect(
        article?.querySelector('[data-slot^="contextual-score-"]'),
      ).toBeNull();

      fireEvent.click(
        article?.querySelector<HTMLButtonElement>(
          '[data-slot="review-feed-comment-button"]',
        ) as HTMLButtonElement,
      );
      expect(onOpenCommentsSheet).toHaveBeenCalledWith(item);
      expect(
        view.container.querySelector('[data-slot="review-feed-comments"]'),
      ).toBeNull();

      if (context === "game") {
        fireEvent.click(
          article?.querySelector<HTMLButtonElement>(
            '[data-slot="contextual-review-author-avatar"]',
          ) as HTMLButtonElement,
        );
        expect(onOpenAuthorSheet).toHaveBeenCalledWith(item);
      } else {
        fireEvent.click(
          article?.querySelector<HTMLButtonElement>(
            '[data-slot="contextual-review-cover"]',
          ) as HTMLButtonElement,
        );
        expect(onOpenGameSheet).toHaveBeenCalledWith(item);
      }
    },
  );
});

describe("review feed hooks", () => {
  it("calls the game feed endpoint with exact filters and cursor pagination", async () => {
    const firstItem = makeContextualItem({ id: "g-r1", content: "<p>Um</p>" });
    const ownReview = makeContextualItem({ id: "g-own", content: null });
    const secondItem = makeContextualItem({
      id: "g-r2",
      content: "<p>Dois</p>",
    });
    const firstPage: GameReviewsFeedResponseDto = {
      data: [firstItem],
      nextCursor: "game-cursor-2",
      hasNextPage: true,
      score: null,
      ownReview,
    };
    const secondPage: GameReviewsFeedResponseDto = {
      data: [secondItem],
      nextCursor: null,
      hasNextPage: false,
      score: null,
      ownReview: null,
    };
    const spy = vi
      .spyOn(ReviewsService, "reviewsControllerFindGameFeedV1")
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(secondPage);
    const { wrapper, client } = createHookWrapper();

    const { result } = renderHook(
      () =>
        useGameReviewsFeed({
          gameId: 42,
          sort: "rating",
          rating: 4.5,
          withContent: true,
          limit: 10,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(GAME_REVIEWS_FEED_PAGE_SIZE).toBe(20);
    expect(GAME_REVIEWS_FEED_QUERY_KEY).toEqual(["reviews", "game-feed"]);
    expect(spy).toHaveBeenNthCalledWith(
      1,
      42,
      "rating",
      4.5,
      true,
      undefined,
      10,
    );
    expect(result.current.items.map((item) => item.id)).toEqual(["g-r1"]);
    expect(result.current.ownReview?.id).toBe("g-own");
    expect(result.current.queryKey.slice(0, 2)).toEqual([
      "reviews",
      "game-feed",
    ]);
    expect(
      client.getQueryData([
        "statistics",
        StatisticsSourceRequestDto.sourceType.REVIEW,
        "g-r1",
        "anonymous",
      ]),
    ).toBeTruthy();
    expect(
      client.getQueryData([
        "statistics",
        StatisticsSourceRequestDto.sourceType.REVIEW,
        "g-own",
        "anonymous",
      ]),
    ).toBeTruthy();

    act(() => {
      void result.current.fetchNextPage();
    });
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(spy).toHaveBeenNthCalledWith(
      2,
      42,
      "rating",
      4.5,
      true,
      "game-cursor-2",
      10,
    );
    expect(result.current.items.map((item) => item.id)).toEqual([
      "g-r1",
      "g-r2",
    ]);
  });

  it("does not paginate trending game feeds and uses the default limit", async () => {
    const page: GameReviewsFeedResponseDto = {
      data: [makeContextualItem({ id: "t1", content: null })],
      nextCursor: "ignored",
      hasNextPage: true,
      score: null,
      ownReview: null,
    };
    const spy = vi
      .spyOn(ReviewsService, "reviewsControllerFindGameFeedV1")
      .mockResolvedValue(page);
    const { wrapper } = createHookWrapper();

    const { result } = renderHook(
      () => useGameReviewsFeed({ gameId: 7, sort: "trending" }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith(
      7,
      "trending",
      undefined,
      undefined,
      undefined,
      20,
    );
    expect(result.current.hasNextPage).toBe(false);
  });

  it("calls the profile feed endpoint and paginates with its cursor", async () => {
    const firstItem = makeContextualItem({ id: "p-r1", content: "<p>Um</p>" });
    const secondItem = makeContextualItem({
      id: "p-r2",
      content: "<p>Dois</p>",
    });
    const summary = {
      total: 2,
      median: 4,
      buckets: [],
    };
    const firstPage = {
      data: [firstItem],
      nextCursor: "profile-cursor-2",
      hasNextPage: true,
      summary,
      viewer: { preferredPlatformIds: [1, 2] },
    };
    const secondPage = {
      data: [secondItem],
      nextCursor: null,
      hasNextPage: false,
      summary: null,
      viewer: null,
    };
    const spy = vi
      .spyOn(ReviewsService, "reviewsControllerFindProfileFeedV1")
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(secondPage);
    const { wrapper } = createHookWrapper();

    const { result } = renderHook(
      () =>
        useProfileReviewsFeed({
          userId: "user-9",
          sort: "recent",
          rating: 4,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(PROFILE_REVIEWS_FEED_PAGE_SIZE).toBe(20);
    expect(PROFILE_REVIEWS_FEED_QUERY_KEY).toEqual(["reviews", "profile-feed"]);
    expect(spy).toHaveBeenNthCalledWith(
      1,
      "user-9",
      "recent",
      4,
      undefined,
      undefined,
      20,
    );
    expect(result.current.items.map((item) => item.id)).toEqual(["p-r1"]);
    expect(result.current.summary).toEqual(summary);
    expect(result.current.viewer).toEqual({ preferredPlatformIds: [1, 2] });
    expect(result.current.queryKey.slice(0, 2)).toEqual([
      "reviews",
      "profile-feed",
    ]);

    act(() => {
      void result.current.fetchNextPage();
    });
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(spy).toHaveBeenNthCalledWith(
      2,
      "user-9",
      "recent",
      4,
      undefined,
      "profile-cursor-2",
      20,
    );
  });

  it("loads comments cursor pages through useInfiniteComments", async () => {
    const commentOne = {
      id: "c1",
      content: "<p>Primeiro</p>",
      profileUserId: "u1",
      createdAt: "2026-12-15T10:00:00.000Z",
      updatedAt: "2026-12-15T10:00:00.000Z",
      reviewId: "review-1",
      parentOf: null,
      statisticsTarget: null,
      statisticsTargetId: null,
      childOfId: null,
    };
    const commentTwo = {
      ...commentOne,
      id: "c2",
      content: "<p>Segundo</p>",
    };
    const spy = vi
      .spyOn(CommentService, "commentControllerFindAllCursorV1")
      .mockResolvedValueOnce({
        data: [commentOne],
        nextCursor: "comment-cursor-2",
        hasNextPage: true,
        totalItems: 2,
      })
      .mockResolvedValueOnce({
        data: [commentTwo],
        nextCursor: null,
        hasNextPage: false,
        totalItems: 2,
      });
    const { wrapper } = createHookWrapper();

    const { result } = renderHook(
      () =>
        useInfiniteComments({
          sourceId: "review-1",
          sourceType: FindAllCommentsDto.sourceType.REVIEW,
          limit: 15,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.queryKey).toEqual([
      "comments",
      "cursor",
      "review",
      "review-1",
      15,
    ]);
    expect(spy).toHaveBeenNthCalledWith(1, "review-1", "review", undefined, 15);
    expect(result.current.comments.map((comment) => comment.id)).toEqual([
      "c1",
    ]);
    expect(result.current.totalItems).toBe(2);

    act(() => {
      void result.current.fetchNextPage();
    });
    await waitFor(() => expect(result.current.comments).toHaveLength(2));
    expect(spy).toHaveBeenNthCalledWith(
      2,
      "review-1",
      "review",
      "comment-cursor-2",
      15,
    );
    expect(result.current.comments.map((comment) => comment.id)).toEqual([
      "c1",
      "c2",
    ]);
  });
});


describe("review role badge placements", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.spyOn(
      TranslationsService,
      "translationControllerFindTranslationsV1",
    ).mockResolvedValue([]);
  });

  it("shows a staff role badge outside the author link on game contextual reviews and hides it for plain users", async () => {
    const staffClient = createClient();
    staffClient.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["admin"],
    });
    const staffItem = makeContextualItem({
      id: "role-game",
      content: "<p>Bom demais</p>",
    });
    seedReviewStats(staffClient, staffItem);
    const staffView = render(
      <ContextualReviewItem item={staffItem} context={"game"} layout={"web"} />,
      { wrapper: createComponentWrapper(staffClient) },
    );
    await waitFor(() =>
      expect(
        staffView.getByTestId("user-role-badge").getAttribute("data-role"),
      ).toBe("admin"),
    );
    const badge = staffView.getByTestId("user-role-badge");
    const authorLink = staffView.container.querySelector(
      'a[href="/profile/user-1"]',
    );
    expect(authorLink?.contains(badge)).toBe(false);
    cleanup();

    const plainClient = createClient();
    plainClient.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["user"],
    });
    const plainItem = makeContextualItem({
      id: "role-game-user",
      content: "<p>Bom demais</p>",
    });
    seedReviewStats(plainClient, plainItem);
    const plainView = render(
      <ContextualReviewItem item={plainItem} context={"game"} layout={"web"} />,
      { wrapper: createComponentWrapper(plainClient) },
    );
    expect(plainView.container.textContent).toContain("Luna");
    expect(plainView.queryByTestId("user-role-badge")).toBeNull();
  });

  it("shows no role badge on profile-context reviews because the game title is not a user", () => {
    const client = createClient();
    client.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["admin"],
    });
    const item = makeContextualItem({
      id: "role-profile",
      content: "<p>Bom demais</p>",
    });
    seedReviewStats(client, item);
    const view = render(
      <ContextualReviewItem item={item} context={"profile"} layout={"web"} />,
      { wrapper: createComponentWrapper(client) },
    );
    expect(view.queryByTestId("user-role-badge")).toBeNull();
  });

  it("shows the staff role badge next to comment authors outside the profile link and hides it for plain users", async () => {
    const comment = {
      id: "comment-1",
      profileUserId: "user-1",
      content: "<p>Comentário</p>",
      createdAt: "2026-12-15T12:00:00.000Z",
    } as never;

    const staffClient = createClient();
    staffClient.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["mod"],
    });
    const staffView = render(<FeedCommentRow comment={comment} />, {
      wrapper: createComponentWrapper(staffClient),
    });
    await waitFor(() =>
      expect(
        staffView.getByTestId("user-role-badge").getAttribute("data-role"),
      ).toBe("mod"),
    );
    expect(staffView.container.textContent).toContain("Luna");
    const badge = staffView.getByTestId("user-role-badge");
    expect(
      Array.from(staffView.container.querySelectorAll("a")).some((anchor) =>
        anchor.contains(badge),
      ),
    ).toBe(false);
    expect(screen.queryByRole("dialog")).toBeNull();
    cleanup();

    const plainClient = createClient();
    plainClient.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["user"],
    });
    const plainView = render(<FeedCommentRow comment={comment} />, {
      wrapper: createComponentWrapper(plainClient),
    });
    expect(plainView.container.textContent).toContain("Luna");
    expect(plainView.queryByTestId("user-role-badge")).toBeNull();
  });
});
