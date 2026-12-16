// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PropsWithChildren, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ProfileReviewsFeedResponseDto,
  ProfileReviewsSummaryDto,
  ReviewFeedItemDto,
} from "@repo/wrapper/server";
import {
  CommentService,
  ReviewsService,
  StatisticsSourceRequestDto,
  TranslationsService,
} from "@repo/wrapper/server";
import { ProfileViewMainPage } from "../../../../../packages/ui/src/components/profile/view/pages/ProfileViewMainPage";
import { ProfileReviewListView } from "../../../../../packages/ui/src/components/profile/review/ProfileReviewListView";
import type { useProfileReviewsFeed } from "../../../../../packages/ui/src/components/review/feed/useProfileReviewsFeed";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";

const authState = vi.hoisted(() => ({
  userId: "viewer-1" as string | undefined,
}));

const profileState = vi.hoisted(() => ({
  username: "Luna",
  userId: "user-1",
}));

vi.mock("@repo/locales", () => ({
  useI18nContext: () => ({ language: "pt-BR" }),
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
    i18n: { resolvedLanguage: "pt-BR", language: "pt-BR" },
  }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({
    useUserId: () => authState.userId,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/profile/hooks/useUserProfile",
  () => ({
    useUserProfile: () => ({
      data: {
        userId: profileState.userId,
        username: profileState.username,
        canViewLibrary: true,
        libraryVisibility: "public",
      },
      isLoading: false,
      isError: false,
      isSuccess: true,
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/library/hooks/useIsLibraryHidden",
  () => ({
    useIsLibraryHidden: () => ({
      isHidden: false,
      isOwner: false,
      profile: undefined,
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/activity/RecentActivityList",
  () => ({
    RecentActivityList: () => <div data-slot={"recent-activity-list"} />,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/captures/CapturesViews",
  () => ({
    ProfileCapturesSection: () => (
      <div data-slot={"profile-captures-section"} />
    ),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/journal/heatmap/view/JournalHeatmap",
  () => ({
    JournalHeatmap: () => <div data-slot={"journal-heatmap"} />,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/profile/view/ProfileAchievementHighlights",
  () => ({
    ProfileAchievementHighlights: () => (
      <div data-slot={"profile-achievements"} />
    ),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/profile/view/ProfileFavoriteGames",
  () => ({
    ProfileFavoriteGames: () => <div data-slot={"profile-favorite-games"} />,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/profile/view/ProfileFooter",
  () => ({
    ProfileFooter: () => <div data-slot={"profile-footer"} />,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/comment/editor/CommentEditor",
  () => ({
    CommentEditor: () => <div data-slot={"comment-editor"} />,
  }),
);

let viewportWidth = 1440;

function installMatchMedia() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => {
      const max = /max-width:\s*([\d.]+)px/.exec(query);
      const min = /min-width:\s*([\d.]+)px/.exec(query);
      let matches = true;
      if (max) matches = matches && viewportWidth <= Number(max[1]);
      if (min) matches = matches && viewportWidth >= Number(min[1]);
      return {
        matches,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      } as unknown as MediaQueryList;
    }),
  );
}

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  callback: IntersectionObserverCallback;
  targets = new Set<Element>();

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    MockIntersectionObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.add(target);
  }

  unobserve(target: Element) {
    this.targets.delete(target);
  }

  disconnect() {
    this.targets.clear();
  }

  takeRecords() {
    return [];
  }
}

function resetIntersectionObserver() {
  MockIntersectionObserver.instances = [];
  vi.stubGlobal(
    "IntersectionObserver",
    MockIntersectionObserver as unknown as typeof IntersectionObserver,
  );
}

function triggerIntersection(target: Element, isIntersecting = true) {
  for (const instance of MockIntersectionObserver.instances) {
    if (instance.targets.has(target)) {
      instance.callback(
        [{ isIntersecting, target } as unknown as IntersectionObserverEntry],
        instance as unknown as IntersectionObserver,
      );
    }
  }
}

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
        id: 7,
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

function withOtherReview(item: ReviewFeedItemDto): ReviewFeedItemDto {
  return {
    ...item,
    focus: {
      ...item.focus,
      otherReviews: [
        {
          id: "other-1",
          rating: 5,
          createdAt: "2026-12-14T12:00:00.000Z",
          hasContent: true,
          game: {
            id: 8,
            name: "Celeste",
            slug: "celeste",
            cover: null,
          },
        },
      ],
    },
  };
}

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
}

function seedStats(client: QueryClient, items: ReviewFeedItemDto[]) {
  const actorKey = authState.userId ?? "anonymous";
  for (const item of items) {
    client.setQueryData(
      [
        "statistics",
        StatisticsSourceRequestDto.sourceType.REVIEW,
        item.id,
        actorKey,
      ],
      {
        ...item.statistics,
        sourceType: StatisticsSourceRequestDto.sourceType.REVIEW,
        sourceId: item.id,
      },
    );
  }
}

type FeedCall = Parameters<
  typeof ReviewsService.reviewsControllerFindProfileFeedV1
>;

function mockProfileFeed(
  handler: (...args: FeedCall) => ProfileReviewsFeedResponseDto,
) {
  return vi
    .spyOn(ReviewsService, "reviewsControllerFindProfileFeedV1")
    .mockImplementation(
      (...args) =>
        Promise.resolve(handler(...args)) as unknown as ReturnType<
          typeof ReviewsService.reviewsControllerFindProfileFeedV1
        >,
    );
}

const DEFAULT_SUMMARY: ProfileReviewsSummaryDto = {
  total: 65,
  median: 4,
  buckets: [
    { rating: 4, count: 17, covers: [] },
    { rating: 5, count: 10, covers: [] },
  ],
};

function makeResponse(
  items: ReviewFeedItemDto[],
  overrides?: Partial<ProfileReviewsFeedResponseDto>,
): ProfileReviewsFeedResponseDto {
  return {
    data: items,
    nextCursor: null,
    hasNextPage: false,
    summary: DEFAULT_SUMMARY,
    viewer: { preferredPlatformIds: [1, 2] },
    ...overrides,
  };
}

function createFeed(
  items: ReviewFeedItemDto[],
  overrides?: {
    summary?: ProfileReviewsSummaryDto | null;
    isLoading?: boolean;
    isError?: boolean;
  },
): ReturnType<typeof useProfileReviewsFeed> {
  return {
    items,
    summary: overrides?.summary ?? DEFAULT_SUMMARY,
    viewer: { preferredPlatformIds: [1, 2] },
    isLoading: overrides?.isLoading ?? false,
    isError: overrides?.isError ?? false,
    isSuccess: !(overrides?.isError ?? false),
    hasNextPage: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    fetchNextPage: vi.fn(),
    refetch: vi.fn(),
    invalidate: vi.fn(),
    queryKey: [],
  } as unknown as ReturnType<typeof useProfileReviewsFeed>;
}

const PresenterLink = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

const MockModal = ({
  opened,
  children,
}: ModalComponentProps & { children?: ReactNode }) =>
  opened ? <div data-testid={"mobile-sheet-modal"}>{children}</div> : null;

function renderWithProviders(
  ui: React.ReactElement,
  options?: { viewport?: number; client?: QueryClient; query?: string },
) {
  if (options?.viewport != null) viewportWidth = options.viewport;
  const client = options?.client ?? createClient();
  const query = new URLSearchParams(options?.query ?? "");
  const push = vi.fn(async () => {});
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <MantineProvider>
        <QueryClientProvider client={client}>
          <UIProvider
            presenters={{
              Link: PresenterLink,
              Modal: MockModal,
            }}
            hooks={{
              useRouter: () => ({
                pathname: "/profile/user-1",
                asPath: `/profile/user-1${options?.query ? `?${options.query}` : ""}`,
                back: () => {},
                push,
                query,
              }),
            }}
          >
            {children}
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    );
  }
  return { ...render(ui, { wrapper: Wrapper }), push, client };
}

beforeEach(() => {
  authState.userId = "viewer-1";
  profileState.username = "Luna";
  profileState.userId = "user-1";
  viewportWidth = 1440;
  installMatchMedia();
  resetIntersectionObserver();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = vi.fn();
  }
  vi.spyOn(
    TranslationsService,
    "translationControllerFindTranslationsV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    TranslationsService,
    "translationControllerGetPreferencesV1",
  ).mockResolvedValue({ autoTranslate: false, keepOriginal: [] });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ProfileViewMainPage overview reviews", () => {
  it("renders the three recent written reviews, the count tab, the see-all link and keeps the activity tab", async () => {
    const items = [
      makeContextualItem({
        id: "overview-1",
        content: "<p>Primeiro texto</p>",
      }),
      makeContextualItem({
        id: "overview-2",
        content: "<p>Segundo texto</p>",
      }),
      makeContextualItem({
        id: "overview-3",
        content: "<p>Terceiro texto</p>",
      }),
    ];
    const client = createClient();
    seedStats(client, items);
    const onNavigate = vi.fn();

    const { container } = renderWithProviders(
      <ProfileViewMainPage
        userId={"user-1"}
        reviewsFeed={createFeed(items)}
        totalReviews={65}
        onNavigate={onNavigate}
      />,
      { client },
    );

    const articles = container.querySelectorAll(
      '[data-slot="contextual-review-item"][data-context="profile"]',
    );
    expect(articles).toHaveLength(3);
    articles.forEach((article) => {
      expect(article.getAttribute("data-layout")).toBe("web");
      expect(article.parentElement?.className).toContain("py-5");
      expect(article.parentElement?.className).toContain("md:py-7");
    });

    const reviewsTab = screen.getByRole("tab", {
      name: /profile\.tabs\.reviews/,
    });
    expect(within(reviewsTab).getByText("65")).toBeTruthy();

    const seeAll = screen.getByRole("button", {
      name: /reviews\.profile\.overviewViewAll/,
    });
    expect(seeAll.textContent).toContain('"count":65');
    fireEvent.click(seeAll);
    expect(onNavigate).toHaveBeenCalledWith("reviews");

    const activityTab = screen.getByRole("tab", {
      name: /profile\.overview\.activity/,
    });
    fireEvent.click(activityTab);
    await waitFor(() => {
      expect(
        container.querySelector('[data-slot="recent-activity-list"]'),
      ).not.toBeNull();
    });
  });

  it("keeps the see-all link when the profile only has score-only reviews", () => {
    renderWithProviders(
      <ProfileViewMainPage
        userId={"user-1"}
        reviewsFeed={createFeed([], {
          summary: { total: 12, median: 4, buckets: [] },
        })}
        totalReviews={12}
        onNavigate={vi.fn()}
      />,
      { client: createClient() },
    );

    const seeAll = screen.getByRole("button", {
      name: /reviews\.profile\.overviewViewAll/,
    });
    expect(seeAll.textContent).toContain('"count":12');
    expect(screen.getByText("reviews.profile.overviewNoText")).toBeTruthy();
    expect(
      screen.queryByText(
        /reviews\.profile\.emptyOwnTitle|reviews\.profile\.emptyTitle/,
      ),
    ).toBeNull();
  });

  it("shows a retry action when the overview reviews query fails", () => {
    const feed = createFeed([], {
      isError: true,
      summary: { total: 0, median: null, buckets: [] },
    });
    renderWithProviders(
      <ProfileViewMainPage
        userId={"user-1"}
        reviewsFeed={feed}
        totalReviews={0}
        onNavigate={vi.fn()}
      />,
      { client: createClient() },
    );

    expect(screen.getByText("reviews.feed.empty.errorTitle")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "reviews.feed.empty.errorAction" }),
    );
    expect(feed.refetch).toHaveBeenCalledTimes(1);
  });

  it("renders the empty reviews state on the overview for own and other profiles", () => {
    const emptyFeed = createFeed([], {
      summary: { total: 0, median: null, buckets: [] },
    });
    authState.userId = "user-1";
    renderWithProviders(
      <ProfileViewMainPage
        userId={"user-1"}
        reviewsFeed={emptyFeed}
        totalReviews={0}
        onNavigate={vi.fn()}
      />,
      { client: createClient() },
    );

    expect(screen.getByText("reviews.profile.emptyOwnTitle")).toBeTruthy();
    expect(screen.getByText("reviews.profile.emptyBody")).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: /reviews\.profile\.overviewViewAll/,
      }),
    ).toBeNull();

    cleanup();
    authState.userId = "viewer-1";
    renderWithProviders(
      <ProfileViewMainPage
        userId={"user-1"}
        reviewsFeed={emptyFeed}
        totalReviews={0}
        onNavigate={vi.fn()}
      />,
      { client: createClient() },
    );

    expect(
      screen.getByText(/reviews\.profile\.emptyTitle/).textContent,
    ).toContain('"username":"Luna"');
    expect(screen.getByText("reviews.profile.emptyBody")).toBeTruthy();
  });
});

describe("ProfileReviewListView", () => {
  it("renders header, ruler, filters instantly with the active filter bar and clear, and switches sort and text filters", async () => {
    const items = [
      makeContextualItem({ id: "list-1", content: "<p>Review um</p>" }),
      makeContextualItem({ id: "list-2", content: "<p>Review dois</p>" }),
    ];
    const calls: FeedCall[] = [];
    const spy = mockProfileFeed((...args) => {
      calls.push(args);
      return makeResponse(items);
    });
    const client = createClient();
    seedStats(client, items);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1440 },
    );

    expect(
      screen.getByRole("heading", { name: /reviews\.profile\.mobileTitle/ }),
    ).toBeTruthy();

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="list-1"]'),
      ).not.toBeNull();
    });
    expect(container.textContent).toContain("reviews.profile.summaryWeb");
    expect(container.textContent).toContain('"count":65');
    expect(container.textContent).toContain('"median":"4"');

    const ruler = screen.getByRole("group", {
      name: "reviews.feed.ruler.label",
    });
    expect(within(ruler).getAllByRole("button")).toHaveLength(10);
    const fourColumn = container.querySelector<HTMLButtonElement>(
      'button[data-rating="4"]',
    );
    expect(fourColumn?.disabled).toBe(false);

    fireEvent.click(fourColumn as HTMLElement);
    expect(container.textContent).toContain("reviews.profile.filterSummary");
    expect(container.textContent).toContain('"count":17');
    expect(container.textContent).toContain('"rating":"4"');
    const clear = screen.getByRole("button", {
      name: "reviews.feed.ruler.clear",
    });
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(
        "user-1",
        "recent",
        4,
        undefined,
        undefined,
        20,
      );
    });

    fireEvent.click(clear);
    expect(container.textContent).not.toContain(
      "reviews.profile.filterSummary",
    );
    expect(fourColumn?.getAttribute("aria-pressed")).toBe("false");

    const ratingTab = screen.getByRole("tab", {
      name: "reviews.profile.tabs.rating",
    });
    fireEvent.click(ratingTab);
    await waitFor(() => {
      expect(spy).toHaveBeenLastCalledWith(
        "user-1",
        "rating",
        undefined,
        undefined,
        undefined,
        20,
      );
    });
    expect(ratingTab.getAttribute("aria-selected")).toBe("true");
    expect(
      screen
        .getByRole("tab", { name: "reviews.profile.tabs.recent" })
        .getAttribute("aria-selected"),
    ).toBe("false");

    const toggle = screen.getByRole("switch", {
      name: "reviews.feed.filters.withContentWeb",
    });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(spy).toHaveBeenLastCalledWith(
        "user-1",
        "rating",
        undefined,
        true,
        undefined,
        20,
      );
    });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(calls.length).toBeGreaterThanOrEqual(4);
  });

  it("renders the profile identity heading at the requested level with a back link and full ARIA tabs", async () => {
    const items = [
      makeContextualItem({ id: "aria-1", content: "<p>Review aria</p>" }),
    ];
    const calls: FeedCall[] = [];
    const spy = mockProfileFeed((...args) => {
      calls.push(args);
      return makeResponse(items);
    });
    const client = createClient();
    seedStats(client, items);
    const { container } = renderWithProviders(
      <ProfileReviewListView
        userId={"user-1"}
        layout={"web"}
        headingLevel={2}
        showBackLink
      />,
      { client, viewport: 1440 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="aria-1"]'),
      ).not.toBeNull();
    });
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /reviews\.profile\.mobileTitle/,
      }),
    ).toBeTruthy();
    expect(container.querySelector("h1")).toBeNull();
    const backLink = screen.getByRole("link", {
      name: /profile\.overview\.back/,
    });
    expect(backLink.getAttribute("href")).toBe("/profile/user-1");

    const recentTab = screen.getByRole("tab", {
      name: "reviews.profile.tabs.recent",
    });
    const ratingTab = screen.getByRole("tab", {
      name: "reviews.profile.tabs.rating",
    });
    const panel = screen.getByRole("tabpanel");
    expect(recentTab.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(recentTab.id);
    expect(recentTab.tabIndex).toBe(0);
    expect(ratingTab.tabIndex).toBe(-1);

    recentTab.focus();
    fireEvent.keyDown(recentTab, { key: "ArrowRight" });
    await waitFor(() => {
      expect(ratingTab.getAttribute("aria-selected")).toBe("true");
      expect(spy).toHaveBeenLastCalledWith(
        "user-1",
        "rating",
        undefined,
        undefined,
        undefined,
        20,
      );
    });
    expect(document.activeElement).toBe(ratingTab);
    expect(panel.getAttribute("aria-labelledby")).toBe(ratingTab.id);

    fireEvent.keyDown(ratingTab, { key: "Home" });
    await waitFor(() => {
      expect(recentTab.getAttribute("aria-selected")).toBe("true");
    });
    expect(calls.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps the title on mobile web viewports when showTitle is enabled", async () => {
    const items = [
      makeContextualItem({ id: "mobile-title-1", content: "<p>Review</p>" }),
    ];
    mockProfileFeed(() => makeResponse(items));
    const client = createClient();
    seedStats(client, items);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 390 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="mobile-title-1"]'),
      ).not.toBeNull();
    });
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /reviews\.profile\.mobileTitle/,
      }),
    ).toBeTruthy();
  });

  it("renders one contextual-review-item per consecutive score-only review without a group", async () => {
    const items = [
      makeContextualItem({ id: "score-1", content: null }),
      makeContextualItem({ id: "score-2", content: null }),
      makeContextualItem({ id: "text-1", content: "<p>Review com texto</p>" }),
    ];
    mockProfileFeed(() =>
      makeResponse(items, {
        summary: { total: 3, median: 4, buckets: [] },
      }),
    );
    const client = createClient();
    seedStats(client, items);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1440 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="text-1"]'),
      ).not.toBeNull();
    });
    const articles = Array.from(
      container.querySelectorAll<HTMLElement>(
        '[data-slot="contextual-review-item"][data-context="profile"]',
      ),
    );
    expect(
      articles.map((article) => article.getAttribute("data-review-id")),
    ).toEqual(["score-1", "score-2", "text-1"]);
    expect(
      container.querySelector('[data-slot="contextual-score-only-group"]'),
    ).toBeNull();
    expect(
      container.querySelector('[data-slot="contextual-score-only-item"]'),
    ).toBeNull();
    articles.forEach((article) => {
      expect(
        article.querySelector('[data-slot="contextual-review-menu"]'),
      ).not.toBeNull();
      expect(
        article.querySelector('[data-slot="contextual-review-actions"]'),
      ).not.toBeNull();
    });
    expect(articles[0].getAttribute("data-has-content")).toBe("false");
    expect(
      articles[0].querySelector('[data-slot="contextual-review-body"]'),
    ).toBeNull();
    expect(articles[1].getAttribute("data-has-content")).toBe("false");
    expect(
      articles[1].querySelector('[data-slot="contextual-review-body"]'),
    ).toBeNull();
    expect(articles[2].getAttribute("data-has-content")).toBe("true");
    expect(
      articles[2].querySelector('[data-slot="contextual-review-body"]'),
    ).not.toBeNull();
  });

  it("uses three contextual footers as the initial loading skeleton", () => {
    vi.spyOn(
      ReviewsService,
      "reviewsControllerFindProfileFeedV1",
    ).mockReturnValue(new Promise(() => {}) as never);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client: createClient(), viewport: 1440 },
    );

    const wrapper = container.querySelector(
      '[data-slot="profile-reviews-skeleton"]',
    );
    expect(wrapper).not.toBeNull();
    expect(
      wrapper?.querySelectorAll(
        '[data-slot="review-feed-cursor-footer"][data-state="loading"]',
      ),
    ).toHaveLength(3);
    expect(
      container.querySelector('[data-slot="review-feed-loading"]'),
    ).toBeNull();
  });

  it("shows the desktop focus panel without other reviews and uses the edit action on the own profile", async () => {
    authState.userId = "user-1";
    const item = withOtherReview(
      makeContextualItem({
        id: "own-1",
        content: "<p>Minha review</p>",
        profileUserId: "user-1",
      }),
    );
    mockProfileFeed(() =>
      makeResponse([item], {
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1440 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="own-1"]'),
      ).not.toBeNull();
    });
    const panel = container.querySelector(
      '[data-slot="review-feed-focus-panel"]',
    );
    expect(panel).not.toBeNull();
    expect(panel?.textContent).toContain("reviews.profile.editReview");
    expect(panel?.textContent).not.toContain("reviews.feed.focus.moreFrom");
    const primary = panel?.querySelector(
      '[data-slot="review-feed-focus-primary"]',
    );
    expect(primary?.textContent).toBe("reviews.profile.editReview");
  });

  it("shows the shelf action in the desktop focus panel on another user's profile", async () => {
    const item = makeContextualItem({
      id: "other-profile-1",
      content: "<p>Review do perfil</p>",
      profileUserId: "user-1",
    });
    mockProfileFeed(() =>
      makeResponse([item], {
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1440 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="other-profile-1"]'),
      ).not.toBeNull();
    });
    const panel = container.querySelector(
      '[data-slot="review-feed-focus-panel"]',
    );
    const primary = panel?.querySelector(
      '[data-slot="review-feed-focus-primary"]',
    );
    expect(primary?.textContent).toBe("reviews.feed.focus.wantToPlay");
    expect(panel?.textContent).not.toContain("reviews.profile.editReview");
  });

  it("hides the focus rail below 1280px", async () => {
    const item = makeContextualItem({
      id: "tablet-1",
      content: "<p>Review tablet</p>",
    });
    mockProfileFeed(() =>
      makeResponse([item], {
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1024 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="tablet-1"]'),
      ).not.toBeNull();
    });
    expect(
      container.querySelector('[data-slot="review-feed-focus-panel"]'),
    ).toBeNull();
  });

  it("opens the mobile focus sheet from the cover tap and uses the mobile labels", async () => {
    authState.userId = "user-1";
    const item = withOtherReview(
      makeContextualItem({
        id: "mobile-1",
        content: "<p>Review mobile</p>",
        profileUserId: "user-1",
      }),
    );
    mockProfileFeed(() =>
      makeResponse([item], {
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView
        userId={"user-1"}
        layout={"mobile"}
        showTitle={false}
      />,
      { client, viewport: 390 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="mobile-1"]'),
      ).not.toBeNull();
    });
    expect(screen.queryByRole("heading")).toBeNull();
    expect(container.textContent).toContain("reviews.profile.summaryMobile");
    expect(
      screen.getByRole("switch", {
        name: "reviews.feed.filters.withContentWeb",
      }),
    ).toBeTruthy();

    const cover = container.querySelector<HTMLButtonElement>(
      '[data-slot="contextual-review-cover"]',
    );
    expect(cover?.tagName).toBe("BUTTON");
    fireEvent.click(cover as HTMLElement);

    const modal = screen.getByTestId("mobile-sheet-modal");
    const focusPanel = modal.querySelector(
      '[data-slot="review-feed-focus-panel"]',
    );
    expect(focusPanel).not.toBeNull();
    expect(modal.textContent).toContain("Hades");
    expect(modal.textContent).toContain("reviews.profile.editReview");
    expect(modal.textContent).not.toContain("reviews.feed.focus.moreFrom");
  });

  it("opens the mobile comments sheet from a review comment tap", async () => {
    const item = makeContextualItem({
      id: "mobile-comments-1",
      content: "<p>Review comentada</p>",
      statistics: {
        viewsCount: 0,
        likesCount: 0,
        commentsCount: 2,
        isLiked: false,
        isViewed: false,
      },
    });
    mockProfileFeed(() =>
      makeResponse([item], {
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    const commentSpy = vi
      .spyOn(CommentService, "commentControllerFindAllCursorV1")
      .mockResolvedValue({
        data: [],
        nextCursor: null,
        hasNextPage: false,
        totalItems: 0,
      });
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView
        userId={"user-1"}
        layout={"mobile"}
        showTitle={false}
      />,
      { client, viewport: 390 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="mobile-comments-1"]'),
      ).not.toBeNull();
    });
    const commentButton = container.querySelector<HTMLButtonElement>(
      '[data-slot="review-feed-comment-button"]',
    );
    fireEvent.click(commentButton as HTMLElement);

    const modal = await screen.findByTestId("mobile-sheet-modal");
    expect(
      modal.querySelector('[data-slot="review-comments-sheet"]'),
    ).not.toBeNull();
    expect(modal.textContent).toContain("reviews.comments.sheetTitle");
    expect(modal.textContent).toContain("Hades");
    await waitFor(() => {
      expect(commentSpy).toHaveBeenCalledWith(
        "mobile-comments-1",
        "review",
        undefined,
        20,
      );
    });
  });

  it("uses the translated excerpt in the mobile comments sheet", async () => {
    vi.spyOn(
      TranslationsService,
      "translationControllerGetPreferencesV1",
    ).mockResolvedValue({ autoTranslate: true, keepOriginal: [] });
    vi.spyOn(
      TranslationsService,
      "translationControllerFindTranslationsV1",
    ).mockResolvedValue([
      {
        sourceId: "mobile-comments-translated",
        sourceLanguage: "pt",
        targetLocale: "pt-BR",
        content: "<p>Trecho traduzido</p>",
      },
    ] as never);
    const item = makeContextualItem({
      id: "mobile-comments-translated",
      content: "<p>Review comentada</p>",
      statistics: {
        viewsCount: 0,
        likesCount: 0,
        commentsCount: 1,
        isLiked: false,
        isViewed: false,
      },
    });
    mockProfileFeed(() =>
      makeResponse([item], {
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    vi.spyOn(
      CommentService,
      "commentControllerFindAllCursorV1",
    ).mockResolvedValue({
      data: [],
      nextCursor: null,
      hasNextPage: false,
      totalItems: 0,
    });
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView
        userId={"user-1"}
        layout={"mobile"}
        showTitle={false}
      />,
      { client, viewport: 390 },
    );

    await waitFor(() => {
      expect(
        container.querySelector(
          '[data-review-id="mobile-comments-translated"]',
        ),
      ).not.toBeNull();
    });
    fireEvent.click(
      container.querySelector<HTMLButtonElement>(
        '[data-slot="review-feed-comment-button"]',
      ) as HTMLButtonElement,
    );
    const modal = await screen.findByTestId("mobile-sheet-modal");
    const excerpt = modal.querySelector(
      '[data-slot="review-comments-sheet-summary"] p:nth-of-type(2)',
    );
    await waitFor(() => {
      expect(excerpt?.textContent).toBe("Trecho traduzido");
    });
  });

  it("opens the mobile comments sheet from a score-only review", async () => {
    const item = makeContextualItem({
      id: "score-mobile-comments",
      content: null,
      statistics: {
        viewsCount: 0,
        likesCount: 0,
        commentsCount: 1,
        isLiked: false,
        isViewed: false,
      },
    });
    mockProfileFeed(() =>
      makeResponse([item], {
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    vi.spyOn(
      CommentService,
      "commentControllerFindAllCursorV1",
    ).mockResolvedValue({
      data: [],
      nextCursor: null,
      hasNextPage: false,
      totalItems: 0,
    });
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView
        userId={"user-1"}
        layout={"mobile"}
        showTitle={false}
      />,
      { client, viewport: 390 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="score-mobile-comments"]'),
      ).not.toBeNull();
    });
    const article = container.querySelector(
      '[data-review-id="score-mobile-comments"]',
    ) as HTMLElement;
    expect(article.getAttribute("data-has-content")).toBe("false");
    fireEvent.click(
      article.querySelector<HTMLButtonElement>(
        '[data-slot="review-feed-comment-button"]',
      ) as HTMLButtonElement,
    );

    const modal = await screen.findByTestId("mobile-sheet-modal");
    expect(
      modal.querySelector('[data-slot="review-comments-sheet"]'),
    ).not.toBeNull();
    expect(modal.textContent).toContain("Hades");
  });

  it("renders the empty profile state without ruler or toolbar", async () => {
    mockProfileFeed(() =>
      makeResponse([], {
        summary: { total: 0, median: null, buckets: [] },
        viewer: null,
      }),
    );
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client: createClient(), viewport: 1440 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-slot="review-feed-state"]'),
      ).not.toBeNull();
    });
    expect(container.textContent).toContain("reviews.profile.emptyTitle");
    expect(container.textContent).toContain('"username":"Luna"');
    expect(container.textContent).toContain("reviews.profile.emptyBody");
    expect(container.querySelector("button[data-rating]")).toBeNull();
    expect(
      container.querySelector('[data-slot="review-list-toolbar"]'),
    ).toBeNull();
  });

  it("renders the empty filter state and clears rating and text filters", async () => {
    const item = makeContextualItem({
      id: "filter-1",
      content: "<p>Review filtrada</p>",
    });
    mockProfileFeed((...args) => {
      const [, , rating, withContent] = args;
      if (rating == null && withContent == null) {
        return makeResponse([item], {
          summary: {
            total: 65,
            median: 4,
            buckets: [{ rating: 4, count: 17, covers: [] }],
          },
        });
      }
      return makeResponse([], {
        summary: {
          total: 65,
          median: 4,
          buckets: [{ rating: 4, count: 17, covers: [] }],
        },
      });
    });
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1440 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="filter-1"]'),
      ).not.toBeNull();
    });
    const fourColumn = container.querySelector<HTMLButtonElement>(
      'button[data-rating="4"]',
    );
    fireEvent.click(fourColumn as HTMLElement);
    await waitFor(() => {
      expect(container.textContent).toContain(
        "reviews.profile.filterEmptyRatingTitle",
      );
    });
    expect(container.textContent).toContain('"rating":"4"');

    const toggle = screen.getByRole("switch", {
      name: "reviews.feed.filters.withContentWeb",
    });
    fireEvent.click(toggle);
    await waitFor(() => {
      expect(container.textContent).toContain(
        "reviews.profile.filterEmptyBothTitle",
      );
    });
    expect(container.textContent).toContain("reviews.profile.filterEmptyBody");

    const clearButton = screen.getByRole("button", {
      name: "reviews.feed.empty.filterAction",
    });
    fireEvent.click(clearButton);
    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="filter-1"]'),
      ).not.toBeNull();
    });
    expect(container.textContent).not.toContain(
      "reviews.profile.filterSummary",
    );
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  });

  it("retries a failed next page and then shows the end-of-list caption", async () => {
    const first = makeContextualItem({
      id: "page-1",
      content: "<p>Página um</p>",
    });
    const second = makeContextualItem({
      id: "page-2",
      content: "<p>Página dois</p>",
    });
    let call = 0;
    const spy = mockProfileFeed(() => {
      call += 1;
      if (call === 1) {
        return makeResponse([first], {
          hasNextPage: true,
          nextCursor: "cursor-2",
          summary: { total: 2, median: 4, buckets: [] },
        });
      }
      if (call === 2) {
        throw new Error("page failed");
      }
      return makeResponse([second], {
        hasNextPage: false,
        nextCursor: null,
        summary: null,
      });
    });
    const client = createClient();
    seedStats(client, [first, second]);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"mobile"} />,
      { client, viewport: 390 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="page-1"]'),
      ).not.toBeNull();
    });
    const sentinel = container.querySelector(
      '[data-slot="profile-reviews-load-more"]',
    );
    expect(sentinel).not.toBeNull();
    act(() => {
      triggerIntersection(sentinel as Element);
    });

    await waitFor(() => {
      expect(
        container
          .querySelector('[data-slot="review-feed-cursor-footer"]')
          ?.getAttribute("data-state"),
      ).toBe("error");
    });
    expect(container.textContent).toContain("reviews.profile.loadMoreError");
    const retry = screen.getByRole("button", { name: "actions.retry" });
    fireEvent.click(retry);

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="page-2"]'),
      ).not.toBeNull();
    });
    await waitFor(() => {
      expect(
        container
          .querySelector('[data-slot="review-feed-cursor-footer"]')
          ?.getAttribute("data-state"),
      ).toBe("end");
    });
    expect(container.textContent).toContain("reviews.profile.endOfList");
    expect(container.textContent).toContain('"count":2');
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("shows the end-of-list caption when the first page has no next page", async () => {
    const item = makeContextualItem({ id: "end-1", content: "<p>Fim</p>" });
    mockProfileFeed(() =>
      makeResponse([item], {
        hasNextPage: false,
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1440 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="end-1"]'),
      ).not.toBeNull();
    });
    const footer = container.querySelector(
      '[data-slot="review-feed-cursor-footer"]',
    );
    expect(footer?.getAttribute("data-state")).toBe("end");
    expect(container.textContent).toContain("reviews.profile.endOfList");
    expect(container.textContent).toContain('"count":1');
  });

  it("opens the focus sheet on cover tap at tablet widths when the side rail is hidden", async () => {
    const item = makeContextualItem({
      id: "tablet-1",
      gameId: 88,
      content: "<p>Masterpiece</p>",
    });
    mockProfileFeed(() => makeResponse([item]));
    const client = createClient();
    seedStats(client, [item]);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1024 },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="tablet-1"]'),
      ).not.toBeNull();
    });
    expect(
      container.querySelector('[data-slot="review-feed-focus-panel"]'),
    ).toBeNull();
    const coverBtn = container.querySelector<HTMLButtonElement>(
      'button[data-slot="contextual-review-cover"]',
    );
    expect(coverBtn).not.toBeNull();
    fireEvent.click(coverBtn as HTMLButtonElement);
    await waitFor(() => {
      expect(screen.getByTestId("mobile-sheet-modal")).toBeTruthy();
    });
  });

  it("drops the text filter and loads later pages to reach a ruler cover", async () => {
    const written = makeContextualItem({ id: "w1", content: "<p>Texto</p>" });
    const target = makeContextualItem({ id: "target", content: null });
    const summary: ProfileReviewsSummaryDto = {
      total: 3,
      median: 4,
      buckets: [
        {
          rating: 4,
          count: 3,
          covers: [
            { reviewId: "target", game: target.game },
          ] as unknown as ProfileReviewsSummaryDto["buckets"][number]["covers"],
        },
      ],
    };
    const spy = mockProfileFeed((_user, _sort, _rating, withContent, cursor) =>
      cursor
        ? makeResponse([target], { summary })
        : makeResponse([written], {
            summary,
            hasNextPage: !withContent,
            nextCursor: withContent ? null : "page-2",
          }),
    );
    const client = createClient();
    seedStats(client, [written, target]);
    const { container } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1440, query: "reviewWithContent=true" },
    );
    await waitFor(() => {
      expect(container.querySelector('[data-review-id="w1"]')).not.toBeNull();
    });
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    fireEvent.click(
      container.querySelector('[data-ruler-review-id="target"]') as Element,
    );
    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="target"]'),
      ).not.toBeNull();
      expect(scroll).toHaveBeenCalled();
    });
    expect(spy).toHaveBeenCalledWith(
      "user-1",
      "recent",
      4,
      undefined,
      "page-2",
      20,
    );
  });

  it("shows the filter summary and clears withContent when Only with text is active", async () => {
    const item = makeContextualItem({
      id: "txt-1",
      content: "<p>Written review</p>",
    });
    mockProfileFeed(() => makeResponse([item]));
    const client = createClient();
    seedStats(client, [item]);
    const { container, push } = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 1440, query: "reviewWithContent=true" },
    );

    await waitFor(() => {
      expect(
        container.querySelector('[data-review-id="txt-1"]'),
      ).not.toBeNull();
    });
    expect(container.textContent).toContain(
      "reviews.game.ratingsFilter.activeSummaryWithText",
    );
    expect(container.textContent).toContain('"count":1');
    fireEvent.click(
      screen.getByRole("button", { name: "reviews.feed.ruler.clear" }),
    );
    await waitFor(() => {
      expect(push).toHaveBeenCalled();
    });
  });

  it("only sticks the toolbar on the native mobile app, not on web viewports", async () => {
    const item = makeContextualItem({
      id: "sticky-1",
      content: "<p>Sticky review</p>",
    });
    mockProfileFeed(() =>
      makeResponse([item], {
        summary: { total: 1, median: 4, buckets: [] },
      }),
    );
    const client = createClient();
    seedStats(client, [item]);

    const web = renderWithProviders(
      <ProfileReviewListView userId={"user-1"} layout={"web"} />,
      { client, viewport: 390 },
    );
    await waitFor(() => {
      expect(
        web.container.querySelector('[data-review-id="sticky-1"]'),
      ).not.toBeNull();
    });
    const webToolbar = web.container.querySelector(
      '[data-slot="review-list-toolbar"]',
    );
    expect(webToolbar?.getAttribute("data-layout")).toBe("mobile");
    expect(webToolbar?.getAttribute("data-sticky")).toBeNull();
    expect(
      web.container.querySelector('[data-slot="review-feed-toolbar-sentinel"]'),
    ).toBeNull();
    web.unmount();

    const mobile = renderWithProviders(
      <ProfileReviewListView
        userId={"user-1"}
        layout={"mobile"}
        showTitle={false}
      />,
      { client, viewport: 390 },
    );
    await waitFor(() => {
      expect(
        mobile.container.querySelector('[data-review-id="sticky-1"]'),
      ).not.toBeNull();
    });
    const mobileToolbar = mobile.container.querySelector(
      '[data-slot="review-list-toolbar"]',
    );
    const sentinel = mobile.container.querySelector(
      '[data-slot="review-feed-toolbar-sentinel"]',
    );
    expect(mobileToolbar?.getAttribute("data-sticky")).toBe("true");
    expect(mobileToolbar?.getAttribute("data-scrolled")).not.toBeNull();
    expect(sentinel).not.toBeNull();
    expect(sentinel?.nextElementSibling).toBe(mobileToolbar);

    act(() => {
      triggerIntersection(sentinel as Element, false);
    });
    expect(mobileToolbar?.getAttribute("data-scrolled")).toBe("true");
  });
});
