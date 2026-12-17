// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MantineProvider } from "@mantine/core";
import type {
  ReviewFeedItemDto,
  ReviewScoreResponseDto,
} from "@repo/wrapper/server";
import { FollowService } from "@repo/wrapper/server";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import { GameInfoReviewScreen } from "../../../../../packages/ui/src/components/game/info/review/GameInfoReviewScreen";

const translations: Record<string, string | { one: string; other: string }> = {
  "reviews.game.title": "Avaliações da comunidade",
  "reviews.game.summary": {
    one: "{{count}} avaliação de quem jogou",
    other: "{{count}} avaliações de quem jogou",
  },
  "reviews.game.summaryMobile": {
    one: "{{count}} avaliação, mediana {{median}}",
    other: "{{count}} avaliações, mediana {{median}}",
  },
  "reviews.game.summaryMobileNoMedian": {
    one: "{{count}} avaliação",
    other: "{{count}} avaliações",
  },
  "reviews.game.summaryFiltered":
    "{{count}} de {{total}} avaliações de quem jogou",
  "reviews.game.tabs.label": "Ordenar avaliações",
  "reviews.game.tabs.trending": "Em alta",
  "reviews.game.tabs.recent": "Recentes",
  "reviews.game.tabs.rating": "Maior nota",
  "reviews.game.ratingsFilter.title": "Notas",
  "reviews.game.ratingsFilter.median": "Mediana {{median}}",
  "reviews.game.ratingsFilter.clear": "Limpar",
  "reviews.game.ratingsFilter.rowLabel":
    "{{range}} estrelas, {{count}} avaliações",
  "reviews.game.ratingsFilter.filterButton": "Filtrar",
  "reviews.game.ratingsFilter.filterButtonActive": "Filtrar · {{count}}",
  "reviews.game.ratingsFilter.sheetTitle": "Filtrar avaliações",
  "reviews.game.ratingsFilter.onlyWithTextTitle": "Só com texto",
  "reviews.game.ratingsFilter.onlyWithTextDesc":
    "Esconde quem deixou só a nota",
  "reviews.game.ratingsFilter.applyWithCount": {
    one: "Ver {{count}} avaliação",
    other: "Ver {{count}} avaliações",
  },
  "reviews.game.ratingsFilter.apply": "Ver avaliações",
  "reviews.game.ratingsFilter.activeSummaryStar": {
    one: "{{count}} avaliação com {{rating}} estrelas",
    other: "{{count}} avaliações com {{rating}} estrelas",
  },
  "reviews.game.ratingsFilter.activeSummaryStarOne": {
    one: "{{count}} avaliação com 1 estrela",
    other: "{{count}} avaliações com 1 estrela",
  },
  "reviews.game.ratingsFilter.activeSummaryWithText": "Avaliações com texto",
  "reviews.game.ratingsFilter.activeSummaryStarAndText":
    "Avaliações com texto e nota {{rating}}",
  "reviews.game.ownReview.title": "Sua avaliação",
  "reviews.game.ownReview.edit": "Editar avaliação",
  "reviews.game.ownReview.emptyTitle": "Já jogou {{game}}?",
  "reviews.game.ownReview.emptyBody": "Dê sua nota. O texto é opcional.",
  "reviews.game.ownReview.emptyAction": "Avaliar jogo",
  "reviews.game.ownReview.likes": {
    one: "1 curtida",
    other: "{{count}} curtidas",
  },
  "reviews.feed.actions.like": "Curtir",
  "reviews.feed.actions.comment": "Comentar",
  "reviews.feed.actions.comments": {
    one: "1 comentário",
    other: "{{count}} comentários",
  },
  "reviews.feed.focus.moreFrom": "Mais de {{username}}",
  "reviews.feed.focus.viewProfile": "Ver perfil →",
  "reviews.feed.focus.withText": "com texto",
  "reviews.feed.focus.scoreOnly": "só a nota",
  "reviews.feed.context.hours": "{{hours}} h jogadas",
  "reviews.profile.contextHoursCompact": "{{hours}} h",
  "reviews.feed.status.finished": "Finalizado",
  "reviews.feed.status.playing": "Jogando",
  "reviews.game.authorSheet.hoursInGame": "{{hours}} h em {{game}}",
  "reviews.game.authorSheet.follow": "Seguir",
  "reviews.game.authorSheet.following": "Seguindo",
  "reviews.game.authorSheet.viewProfile": "Ver perfil",
  "reviews.game.states.emptyTitle": "Nenhuma avaliação ainda",
  "reviews.game.states.emptyBody": "Seja o primeiro a avaliar este jogo.",
  "reviews.game.states.filterEmptyRatingTitle":
    "Nenhuma avaliação com {{rating}}",
  "reviews.game.states.filterEmptyTextTitle": "Nenhuma avaliação com texto",
  "reviews.game.states.filterEmptyBothTitle":
    "Nenhuma avaliação com texto e nota {{rating}}",
  "reviews.game.states.filterEmptyBody":
    "Escolha outra nota ou desligue Só com texto.",
  "reviews.game.states.clearFilter": "Limpar filtro",
  "reviews.game.states.loadMoreError":
    "Não foi possível carregar mais avaliações.",
  "reviews.game.states.retry": "Tentar novamente",
  "reviews.game.states.endOfList": {
    one: "Você viu a avaliação.",
    other: "Você viu todas as {{count}} avaliações.",
  },
  "reviews.feed.empty.errorTitle": "Não foi possível carregar",
  "reviews.feed.empty.errorBody": "Verifique sua conexão.",
  "reviews.feed.empty.errorAction": "Tentar novamente",
  "review.titles.yourReview": "Sua avaliação",
};

function translate(key: string, options?: Record<string, unknown>) {
  const entry = translations[key];
  if (entry == null) return key;
  const template =
    typeof entry === "string"
      ? entry
      : Number(options?.count) === 1
        ? entry.one
        : entry.other;
  if (!options) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    String(options[name] ?? ""),
  );
}

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: translate,
    i18n: { resolvedLanguage: "en", language: "en" },
  }),
}));

const state = vi.hoisted(() => ({
  userId: undefined as string | undefined,
  entry: null as { id: string } | null,
  likesCount: 0,
  isLiked: false,
  commentsCount: 0,
  toggleLike: vi.fn(),
  feedArgs: [] as Record<string, unknown>[],
  items: [] as ReviewFeedItemDto[],
  score: null as ReviewScoreResponseDto | null,
  ownReview: null as ReviewFeedItemDto | null,
  isLoading: false,
  isError: false,
  hasNextPage: false,
  isFetchingNextPage: false,
  isFetchNextPageError: false,
  fetchNextPage: vi.fn(),
  refetch: vi.fn(),
  editorProps: [] as Record<string, unknown>[],
  commentsSheetProps: [] as Record<string, unknown>[],
  isFollowing: false,
  followStatusInvalidate: vi.fn(),
  invalidateFollowed: vi.fn(),
  modalCalls: [] as Record<string, unknown>[],
}));

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/useGameReviewsFeed",
  () => ({
    useGameReviewsFeed: (options: Record<string, unknown>) => {
      state.feedArgs.push(options);
      return {
        items: state.items,
        score: state.score,
        ownReview: state.ownReview,
        isLoading: state.isLoading,
        isError: state.isError,
        hasNextPage: state.hasNextPage,
        isFetchingNextPage: state.isFetchingNextPage,
        isFetchNextPageError: state.isFetchNextPageError,
        fetchNextPage: state.fetchNextPage,
        refetch: state.refetch,
        invalidate: vi.fn(),
        queryKey: ["reviews", "game-feed"],
      };
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => state.userId }),
);

vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId",
  () => ({
    useOwnCollectionEntryForGameId: () => ({
      data: state.entry,
      invalidate: vi.fn(),
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/form/modal/CollectionEntryEditModal",
  () => ({
    CollectionEntryEditModal: (props: { opened: boolean; gameId: number }) =>
      props.opened
        ? React.createElement(
            "div",
            {
              "data-slot": "collection-entry-edit-modal",
              "data-game-id": props.gameId,
            },
            "add game",
          )
        : null,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/game/info/review/editor/GameInfoReviewEditorView",
  () => ({
    GameInfoReviewEditorView: (props: Record<string, unknown>) => {
      state.editorProps.push(props);
      return React.createElement(
        "div",
        { "data-slot": "review-editor", "data-game-id": props.gameId },
        React.createElement(
          "button",
          {
            type: "button",
            "data-testid": "editor-save",
            onClick: () => (props.onSaved as (() => void) | undefined)?.(),
          },
          "save",
        ),
      );
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/statistics/hooks/useItemStatistics",
  () => ({
    useItemStatistics: () => ({
      data: {
        viewsCount: 0,
        likesCount: state.likesCount,
        commentsCount: state.commentsCount,
        isLiked: state.isLiked,
        isViewed: false,
      },
      queryKey: ["statistics"],
      invalidate: vi.fn(),
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/statistics/hooks/useUserLike",
  () => ({
    useUserLike: () => [state.likesCount, state.isLiked, state.toggleLike],
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/follow/hooks/useFollowStatus",
  () => ({
    useFollowStatus: () => ({
      data: { isFollowing: state.isFollowing },
      invalidate: state.followStatusInvalidate,
      queryKey: ["follow", "status"],
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/follow/hooks/useUserFollow",
  () => ({
    invalidateFollowedUserQueries: state.invalidateFollowed,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/view/ReviewListItemDropdownButton",
  () => ({
    ReviewListItemDropdownButton: (props: { onEditStart?: () => void }) =>
      React.createElement(
        "button",
        {
          type: "button",
          "data-slot": "review-dropdown-edit",
          onClick: () => props.onEditStart?.(),
        },
        "menu",
      ),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/ReviewCommentsSheet",
  () => ({
    ReviewCommentsSheet: (props: Record<string, unknown>) => {
      state.commentsSheetProps.push(props);
      if (!props.opened) return null;
      return React.createElement(
        "div",
        {
          "data-slot": "review-comments-sheet",
          "data-review-id": props.reviewId,
          "data-context": props.context,
        },
        React.createElement(
          "button",
          {
            type: "button",
            "data-testid": "comments-sheet-close",
            onClick: props.onClose as () => void,
          },
          "close",
        ),
      );
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/ReviewFeedComments",
  () => ({
    ReviewFeedComments: (props: { reviewId: string }) =>
      React.createElement("div", {
        "data-slot": "review-feed-comments",
        "data-review-id": props.reviewId,
      }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/ContextualReviewItem",
  () => ({
    ContextualReviewItem: (props: {
      item: ReviewFeedItemDto;
      layout: string;
      context: string;
      onFocused?: (item: ReviewFeedItemDto) => void;
      onOpenAuthorSheet?: (item: ReviewFeedItemDto) => void;
      onOpenCommentsSheet?: (item: ReviewFeedItemDto) => void;
    }) =>
      React.createElement(
        "article",
        {
          "data-slot": "contextual-review-item",
          "data-review-id": props.item.id,
          "data-layout": props.layout,
          "data-context": props.context,
          onMouseEnter: () => props.onFocused?.(props.item),
        },
        React.createElement(
          "button",
          {
            type: "button",
            "data-slot": "mock-author",
            onClick: () => props.onOpenAuthorSheet?.(props.item),
          },
          props.item.profile?.username,
        ),
        React.createElement(
          "button",
          {
            type: "button",
            "data-slot": "mock-comments",
            onClick: () => props.onOpenCommentsSheet?.(props.item),
          },
          "comments",
        ),
      ),
  }),
);

vi.mock("@mantine/hooks", () => ({
  useMediaQuery: () => false,
}));

function TestModal(props: ModalComponentProps) {
  state.modalCalls.push({
    opened: props.opened,
    title: props.title,
    breakpoints: props.breakpoints,
    initialBreakpoint: props.initialBreakpoint,
    withCloseButton: props.withCloseButton,
  });
  const { opened, onClose, onDismissed } = props;
  const wasOpened = React.useRef(opened);
  React.useEffect(() => {
    if (wasOpened.current && !opened) {
      onClose?.();
      onDismissed?.();
    }
    wasOpened.current = opened;
  }, [opened, onClose, onDismissed]);
  if (!props.opened) return null;
  return React.createElement(
    "div",
    {
      "data-testid": "app-modal",
      "data-title": typeof props.title === "string" ? props.title : "",
      "data-breakpoints": props.breakpoints
        ? JSON.stringify(props.breakpoints)
        : undefined,
      "data-initial-breakpoint": props.initialBreakpoint,
      "data-with-close": String(props.withCloseButton),
    },
    props.children,
  );
}

function createWrapper(initialQuery = "") {
  const query = new URLSearchParams(initialQuery);
  const push = vi.fn();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    push,
    wrapper: function Wrapper({ children }: { children: React.ReactNode }) {
      return (
        <MantineProvider>
          <QueryClientProvider client={client}>
            <UIProvider
              presenters={{
                Link: ({
                  href,
                  children: linkChildren,
                  ...others
                }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
                  href: string;
                }) => (
                  <a href={href} {...others}>
                    {linkChildren}
                  </a>
                ),
                Modal: TestModal,
              }}
              hooks={{
                useRouter: () => ({
                  pathname: "/game/7",
                  asPath: "/game/7",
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
    },
  };
}

function makeOtherReview(
  id: string,
  options?: { hasContent?: boolean; gameName?: string },
) {
  return {
    id,
    rating: 4,
    createdAt: "2025-03-04T12:00:00.000Z",
    hasContent: options?.hasContent ?? true,
    game: {
      id: 8,
      name: options?.gameName ?? `Outro ${id}`,
      slug: `outro-${id}`,
      cover: null,
    },
  };
}

function makeItem(
  id: string,
  overrides: Partial<ReviewFeedItemDto> & {
    content?: string | null;
    username?: string;
    otherReviews?: ReturnType<typeof makeOtherReview>[];
  } = {},
) {
  const {
    content = `<p>Review ${id}</p>`,
    username = "Luna",
    otherReviews = [],
    ...rest
  } = overrides;
  return {
    id,
    content,
    rating: 5,
    gameId: 7,
    profileUserId: `user-${username.toLowerCase()}`,
    profile: {
      userId: `user-${username.toLowerCase()}`,
      username,
      slug: username.toLowerCase(),
      avatar: null,
    } as unknown as ReviewFeedItemDto["profile"],
    game: {
      id: 7,
      name: "Hades",
      slug: "hades",
      cover: null,
    },
    authorContext: null,
    createdAt: "2025-03-04T12:00:00.000Z",
    updatedAt: "2025-03-04T12:00:00.000Z",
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
      otherReviews,
      viewerEntry: null,
      viewerHasReview: false,
    },
    ...rest,
  } as ReviewFeedItemDto;
}

function makeScore(
  total: number,
  median: number | null,
  counts: Partial<Record<1 | 2 | 3 | 4 | 5, number>> = {},
): ReviewScoreResponseDto {
  return {
    median: median ?? 0,
    distribution: {
      "1": counts[1] ?? 0,
      "2": counts[2] ?? 0,
      "3": counts[3] ?? 0,
      "4": counts[4] ?? 0,
      "5": counts[5] ?? 0,
      total,
    },
  };
}

function setReviewRect(
  container: HTMLElement,
  id: string,
  top: number,
  bottom: number,
) {
  const element = container.querySelector(
    `[data-review-id="${id}"]`,
  ) as HTMLElement;
  element.getBoundingClientRect = () =>
    ({
      top,
      bottom,
      height: bottom - top,
      left: 0,
      right: 0,
      width: 0,
      x: 0,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
}

function mockScrollMetrics(metrics: {
  innerHeight: number;
  scrollHeight: number;
  scrollY: number;
}) {
  const original = {
    innerHeight: Object.getOwnPropertyDescriptor(window, "innerHeight"),
    scrollHeight: Object.getOwnPropertyDescriptor(
      document.documentElement,
      "scrollHeight",
    ),
    scrollY: Object.getOwnPropertyDescriptor(window, "scrollY"),
  };
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    value: metrics.innerHeight,
  });
  Object.defineProperty(document.documentElement, "scrollHeight", {
    configurable: true,
    value: metrics.scrollHeight,
  });
  Object.defineProperty(window, "scrollY", {
    configurable: true,
    value: metrics.scrollY,
  });
  return () => {
    if (original.innerHeight) {
      Object.defineProperty(window, "innerHeight", original.innerHeight);
    }
    if (original.scrollHeight) {
      Object.defineProperty(
        document.documentElement,
        "scrollHeight",
        original.scrollHeight,
      );
    }
    if (original.scrollY) {
      Object.defineProperty(window, "scrollY", original.scrollY);
    }
  };
}

function resetState() {
  state.userId = undefined;
  state.entry = null;
  state.likesCount = 0;
  state.isLiked = false;
  state.commentsCount = 0;
  state.toggleLike.mockReset();
  state.feedArgs = [];
  state.items = [];
  state.score = null;
  state.ownReview = null;
  state.isLoading = false;
  state.isError = false;
  state.hasNextPage = false;
  state.isFetchingNextPage = false;
  state.isFetchNextPageError = false;
  state.fetchNextPage.mockReset();
  state.refetch.mockReset();
  state.editorProps = [];
  state.commentsSheetProps = [];
  state.isFollowing = false;
  state.followStatusInvalidate.mockReset();
  state.invalidateFollowed.mockReset();
  state.modalCalls = [];
}

beforeEach(() => {
  resetState();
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
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("GameInfoReviewScreen desktop", () => {
  it("renders the header and wires the sort tabs and switch", () => {
    state.items = [makeItem("r1"), makeItem("r2", { username: "Sol" })];
    state.score = makeScore(12, 4.5, { 5: 4, 4: 3, 3: 2, 2: 2, 1: 1 });
    const { wrapper, push } = createWrapper("tab=reviews");

    const page = render(<GameInfoReviewScreen gameId={7} gameName="Hades" />, {
      wrapper,
    });

    expect(
      screen.getByRole("heading", { name: "Avaliações da comunidade" }),
    ).toBeTruthy();
    expect(
      page.container.querySelector('[data-slot="game-reviews-summary"]')
        ?.textContent,
    ).toBe("12 avaliações de quem jogou");

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Em alta",
      "Recentes",
      "Maior nota",
    ]);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");

    fireEvent.click(screen.getByRole("tab", { name: "Recentes" }));
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ gameId: 7, sort: "recent" }),
    );
    expect(push).toHaveBeenCalledWith(
      expect.stringContaining("reviewSort=recent"),
      expect.objectContaining({ shallow: true, scroll: false }),
    );
    // The existing query parameters are preserved when review state changes.
    const pushedUrl = String(push.mock.calls.at(-1)?.[0]);
    expect(pushedUrl).toContain("tab=reviews");
    expect(pushedUrl).not.toContain("reviewId=");

    fireEvent.click(screen.getByRole("tab", { name: "Maior nota" }));
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ sort: "rating" }),
    );

    const withContent = screen.getByRole("switch", { name: "Só com texto" });
    expect(withContent.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(withContent);
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ withContent: true }),
    );
    expect(withContent.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(withContent);
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ withContent: false }),
    );
  });

  it("renders the interactive ratings filter with counts, disabled empty rows, selection and clear", () => {
    state.items = [makeItem("r1")];
    state.score = makeScore(10, 4, { 5: 4, 4: 3, 3: 2, 2: 1, 1: 0 });
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} />, { wrapper });

    const filter = page.container.querySelector(
      '[data-slot="game-rating-filter"]',
    ) as HTMLElement;
    expect(filter.textContent).toContain("Notas");
    expect(filter.textContent).toContain("Mediana 4.0");

    const rows = Array.from(
      filter.querySelectorAll<HTMLButtonElement>(
        '[data-slot="game-rating-filter-row"]',
      ),
    );
    expect(rows.map((row) => row.getAttribute("data-rating"))).toEqual([
      "5",
      "4",
      "3",
      "2",
      "1",
    ]);
    expect(rows[4].disabled).toBe(true);
    expect(rows[0].textContent).toContain("4");

    fireEvent.click(rows[0]);
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ rating: 5 }),
    );
    expect(rows[0].getAttribute("data-state")).toBe("selected");
    expect(rows[1].getAttribute("data-state")).toBe("dimmed");
    expect(rows[0].getAttribute("aria-pressed")).toBe("true");
    expect(
      filter.querySelector('[data-slot="game-rating-filter-clear"]')
        ?.textContent,
    ).toBe("Limpar");
    expect(filter.textContent).not.toContain("Mediana 4.0");

    // Clicking the active rating toggles it off.
    const selectedRow = filter.querySelector<HTMLButtonElement>(
      '[data-slot="game-rating-filter-row"][data-rating="5"]',
    );
    fireEvent.click(selectedRow as HTMLButtonElement);
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ rating: undefined }),
    );
    expect(filter.textContent).toContain("Mediana 4.0");

    fireEvent.click(
      filter.querySelector<HTMLButtonElement>(
        '[data-slot="game-rating-filter-row"][data-rating="4"]',
      ) as HTMLButtonElement,
    );
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ rating: 4 }),
    );
    fireEvent.click(
      filter.querySelector<HTMLButtonElement>(
        '[data-slot="game-rating-filter-clear"]',
      ) as HTMLButtonElement,
    );
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ rating: undefined }),
    );
    expect(filter.textContent).toContain("Mediana 4.0");
  });

  it("shows the logged-in own review with actions, inline comments and the editor modal", () => {
    state.userId = "actor";
    state.likesCount = 3;
    state.commentsCount = 1;
    state.entry = { id: "entry-1" };
    state.ownReview = makeItem("own", {
      content: "<p>Curto e direto.</p>",
      username: "Cassio",
      authorContext: {
        status: "playing",
        platform: "PC",
        playtimeSeconds: 12 * 3600,
      } as ReviewFeedItemDto["authorContext"],
    });
    state.items = [makeItem("r1")];
    state.score = makeScore(10, 4, { 5: 4, 4: 3, 3: 2, 2: 1 });
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} gameName="Hades" />, {
      wrapper,
    });

    const own = page.container.querySelector(
      '[data-slot="game-own-review"]',
    ) as HTMLElement;
    expect(own).not.toBeNull();
    const toolbar = page.container.querySelector(
      '[data-slot="review-list-toolbar"]',
    ) as HTMLElement;
    const sideColumn = page.container.querySelector(
      '[data-slot="game-reviews-side"]',
    ) as HTMLElement;
    expect(
      own.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(sideColumn.contains(own)).toBe(false);
    expect(own.textContent).toContain("Sua avaliação");
    expect(own.textContent).toContain("Curto e direto.");
    expect(own.textContent).toContain("12 h · Jogando");
    expect(own.textContent).toContain("3 curtidas");
    expect(own.textContent).toContain("1 comentário");
    expect(
      page.container.querySelector('[data-slot="game-own-review-edit"]')
        ?.textContent,
    ).toBe("Editar avaliação");

    fireEvent.click(
      own.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-like"]',
      ) as HTMLButtonElement,
    );
    expect(state.toggleLike).toHaveBeenCalledTimes(1);

    fireEvent.click(
      own.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-comments"]',
      ) as HTMLButtonElement,
    );
    expect(
      own.querySelector('[data-slot="review-feed-comments"]'),
    ).not.toBeNull();

    fireEvent.click(
      own.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-edit"]',
      ) as HTMLButtonElement,
    );
    expect(
      page.container.querySelector('[data-slot="review-editor"]'),
    ).not.toBeNull();
    expect(state.editorProps.at(-1)).toEqual(
      expect.objectContaining({ gameId: 7 }),
    );
    fireEvent.click(screen.getByTestId("editor-save"));
    expect(
      page.container.querySelector('[data-slot="review-editor"]'),
    ).toBeNull();
  });

  it("shows the empty own-review CTA only when logged in and opens the editor or add modal", () => {
    state.userId = "actor";
    state.items = [makeItem("r1")];
    state.score = makeScore(10, 4, { 5: 4 });
    state.entry = { id: "entry-1" };
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} gameName="Hades" />, {
      wrapper,
    });

    expect(
      page.container.querySelector('[data-slot="game-own-review"]')
        ?.textContent,
    ).toContain("Já jogou Hades?");
    expect(page.container.textContent).toContain(
      "Dê sua nota. O texto é opcional.",
    );

    fireEvent.click(
      page.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-start"]',
      ) as HTMLButtonElement,
    );
    expect(
      page.container.querySelector('[data-slot="review-editor"]'),
    ).not.toBeNull();
    expect(
      page.container.querySelector('[data-slot="collection-entry-edit-modal"]'),
    ).toBeNull();
  });

  it("opens the collection entry modal instead of a blank editor when the game is not in the library", () => {
    state.userId = "actor";
    state.entry = null;
    state.items = [makeItem("r1")];
    state.score = makeScore(10, 4, { 5: 4 });
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} gameName="Hades" />, {
      wrapper,
    });

    fireEvent.click(
      page.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-start"]',
      ) as HTMLButtonElement,
    );
    expect(
      page.container
        .querySelector('[data-slot="collection-entry-edit-modal"]')
        ?.getAttribute("data-game-id"),
    ).toBe("7");
    expect(
      page.container.querySelector('[data-slot="review-editor"]'),
    ).toBeNull();
  });

  it("hides the own review block and its hairline when logged out", () => {
    state.userId = undefined;
    state.ownReview = makeItem("own", { username: "Cassio" });
    state.items = [makeItem("r1")];
    state.score = makeScore(10, 4, { 5: 4 });
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} gameName="Hades" />, {
      wrapper,
    });

    expect(
      page.container.querySelector('[data-slot="game-own-review"]'),
    ).toBeNull();
    expect(
      page.container.querySelector('[data-slot="game-reviews-own-hairline"]'),
    ).toBeNull();
    expect(page.container.textContent).not.toContain("Avaliar jogo");
  });

  it("follows the focused review in the author rail and hides it when the author has no other reviews", () => {
    state.items = [
      makeItem("r1", {
        username: "Luna",
        otherReviews: [
          makeOtherReview("o1", { gameName: "Celeste" }),
          makeOtherReview("o2", { hasContent: false }),
          makeOtherReview("o3"),
          makeOtherReview("o4"),
        ],
      }),
      makeItem("r2", {
        username: "Sol",
        otherReviews: [makeOtherReview("s1", { gameName: "Hollow Knight" })],
      }),
      makeItem("r3", { username: "Ivo", otherReviews: [] }),
    ];
    state.score = makeScore(10, 4, { 5: 4 });
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} />, { wrapper });

    const rail = () =>
      page.container.querySelector(
        '[data-slot="review-author-rail"]',
      ) as HTMLElement | null;

    expect(rail()?.textContent).toContain("Mais de Luna");
    expect(
      rail()
        ?.querySelector('[data-slot="review-author-rail-profile-link"]')
        ?.getAttribute("href"),
    ).toBe("/profile/user-luna");
    expect(rail()?.textContent).toContain("Celeste");
    expect(rail()?.textContent).toContain("com texto");
    expect(rail()?.textContent).toContain("só a nota");
    expect(
      rail()?.querySelectorAll('[data-slot="review-author-rail-item"]'),
    ).toHaveLength(3);

    const restoreMetrics = mockScrollMetrics({
      innerHeight: 900,
      scrollHeight: 2400,
      scrollY: 0,
    });
    try {
      // Reading line at 297 crosses r2.
      setReviewRect(page.container, "r1", -300, -100);
      setReviewRect(page.container, "r2", 150, 400);
      setReviewRect(page.container, "r3", 500, 600);
      fireEvent.scroll(window);
      expect(rail()?.textContent).toContain("Mais de Sol");
      expect(rail()?.textContent).toContain("Hollow Knight");
      expect(rail()?.textContent).not.toContain("Celeste");

      // Hovering another review does not steal focus from the reading line.
      fireEvent.mouseEnter(
        page.container.querySelector('[data-review-id="r3"]') as HTMLElement,
      );
      expect(rail()?.textContent).toContain("Mais de Sol");

      // Reading line crosses r3, whose author has no other reviews.
      setReviewRect(page.container, "r1", -400, -200);
      setReviewRect(page.container, "r2", -150, -30);
      setReviewRect(page.container, "r3", 150, 420);
      fireEvent.scroll(window);
      expect(rail()).toBeNull();
      expect(
        page.container.querySelector(
          '[data-slot="game-reviews-author-hairline"]',
        ),
      ).toBeNull();
      // The reserved slot stays in the layout so the rail does not shift.
      expect(
        page.container.querySelector('[data-slot="game-reviews-author-slot"]'),
      ).not.toBeNull();
    } finally {
      restoreMetrics();
    }
  });

  it("follows the closest review while scrolling and the last review at the bottom", () => {
    state.items = [
      makeItem("r1", {
        username: "Luna",
        otherReviews: [makeOtherReview("o1")],
      }),
      makeItem("r2", {
        username: "Sol",
        otherReviews: [makeOtherReview("s1", { gameName: "Hollow Knight" })],
      }),
      makeItem("r3", { username: "Ivo", otherReviews: [] }),
      makeItem("r4", {
        username: "Nova",
        otherReviews: [makeOtherReview("n1", { gameName: "Celeste" })],
      }),
    ];
    state.score = makeScore(10, 4, { 5: 4 });
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} />, { wrapper });
    const rail = () =>
      page.container.querySelector(
        '[data-slot="review-author-rail"]',
      ) as HTMLElement | null;
    const restoreMetrics = mockScrollMetrics({
      innerHeight: 900,
      scrollHeight: 2400,
      scrollY: 0,
    });
    try {
      // Reading line at 297 falls in the gap between r1 and r2, closer to r2.
      setReviewRect(page.container, "r1", -100, 250);
      setReviewRect(page.container, "r2", 260, 420);
      setReviewRect(page.container, "r3", 500, 640);
      setReviewRect(page.container, "r4", 800, 900);
      fireEvent.scroll(window);
      expect(rail()?.textContent).toContain("Mais de Sol");

      // Reading line crosses r3, whose author has no other reviews.
      setReviewRect(page.container, "r1", -400, -200);
      setReviewRect(page.container, "r2", -150, -30);
      setReviewRect(page.container, "r3", 150, 420);
      fireEvent.scroll(window);
      expect(rail()).toBeNull();
      expect(
        page.container.querySelector('[data-slot="game-reviews-author-slot"]'),
      ).not.toBeNull();

      // The bottom of the page activates the last review, which never reaches
      // the reading line.
      Object.defineProperty(window, "scrollY", {
        configurable: true,
        value: 1500,
      });
      setReviewRect(page.container, "r3", 50, 200);
      setReviewRect(page.container, "r4", 420, 650);
      fireEvent.scroll(window);
      expect(rail()?.textContent).toContain("Mais de Nova");
    } finally {
      restoreMetrics();
    }
  });

  it("renders one contextual-review-item per consecutive score-only review without a group on both layouts", () => {
    state.items = [
      makeItem("s1", { content: null }),
      makeItem("s2", { content: null }),
      makeItem("r1"),
    ];
    state.score = makeScore(10, 4, { 5: 4 });

    (["web", "mobile"] as const).forEach((layout) => {
      const { wrapper } = createWrapper();
      const page = render(<GameInfoReviewScreen gameId={7} layout={layout} />, {
        wrapper,
      });

      expect(
        page.container.querySelector(
          '[data-slot="contextual-score-only-group"]',
        ),
      ).toBeNull();
      expect(
        page.container.querySelector(
          '[data-slot="contextual-score-only-item"]',
        ),
      ).toBeNull();
      const articles = Array.from(
        page.container.querySelectorAll(
          '[data-slot="contextual-review-item"][data-context="game"]',
        ),
      );
      expect(
        articles.map((article) => article.getAttribute("data-review-id")),
      ).toEqual(["s1", "s2", "r1"]);
      cleanup();
    });
  });

  it("shows the empty, filtered-empty, error and loading states with retry and clear actions", () => {
    state.score = makeScore(0, null);
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} />, { wrapper });

    expect(page.container.textContent).toContain("Nenhuma avaliação ainda");
    expect(page.container.textContent).toContain(
      "Seja o primeiro a avaliar este jogo.",
    );

    state.isLoading = true;
    page.rerender(<GameInfoReviewScreen gameId={7} />);
    expect(
      page.container.querySelectorAll(
        '[data-slot="review-feed-cursor-footer"][data-state="loading"]',
      ),
    ).toHaveLength(3);

    state.isLoading = false;
    state.isError = true;
    page.rerender(<GameInfoReviewScreen gameId={7} />);
    expect(page.container.textContent).toContain("Não foi possível carregar");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(state.refetch).toHaveBeenCalled();

    state.isError = false;
    state.items = [];
    state.score = makeScore(10, 4, { 5: 4 });
    const filtered = createWrapper("reviewRating=4");
    cleanup();
    const filteredPage = render(<GameInfoReviewScreen gameId={7} />, {
      wrapper: filtered.wrapper,
    });
    expect(filteredPage.container.textContent).toContain(
      "Nenhuma avaliação com 4",
    );
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtro" }));
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ rating: undefined, withContent: false }),
    );

    const both = createWrapper("reviewRating=4&reviewWithContent=true");
    cleanup();
    const bothPage = render(<GameInfoReviewScreen gameId={7} />, {
      wrapper: both.wrapper,
    });
    expect(bothPage.container.textContent).toContain(
      "Nenhuma avaliação com texto e nota 4",
    );
  });

  it("does not claim all reviews were seen on the Trending tab", () => {
    state.items = [makeItem("r1")];
    state.score = makeScore(12, 4, { 5: 4 });
    state.hasNextPage = false;
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} />, { wrapper });

    expect(
      page.container.querySelector('[data-slot="review-feed-end"]'),
    ).toBeNull();
  });

  it("shows the load-more error retry and the end-of-list caption on Recentes", () => {
    state.items = [makeItem("r1")];
    state.score = makeScore(12, 4, { 5: 4 });
    state.hasNextPage = false;
    const { wrapper } = createWrapper("reviewSort=recent");
    const page = render(<GameInfoReviewScreen gameId={7} />, { wrapper });

    expect(
      page.container.querySelector('[data-slot="review-feed-end"]')
        ?.textContent,
    ).toBe("Você viu todas as 12 avaliações.");

    state.hasNextPage = true;
    state.isError = true;
    state.isFetchNextPageError = true;
    page.rerender(<GameInfoReviewScreen gameId={7} />);
    expect(
      page.container.querySelector('[data-review-id="r1"]'),
    ).not.toBeNull();
    expect(page.container.textContent).toContain(
      "Não foi possível carregar mais avaliações.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(state.fetchNextPage).toHaveBeenCalledTimes(1);
  });
});

describe("GameInfoReviewScreen mobile", () => {
  it("renders the compact header, own review above the toolbar and the mobile filter summary", () => {
    state.userId = "actor";
    state.entry = { id: "entry-1" };
    state.ownReview = makeItem("own", { username: "Cassio" });
    state.items = [makeItem("r1")];
    state.score = makeScore(12, 4.5, { 5: 4, 4: 3, 3: 2, 2: 2, 1: 1 });
    const { wrapper } = createWrapper("reviewRating=4");
    const page = render(<GameInfoReviewScreen gameId={7} layout="mobile" />, {
      wrapper,
    });

    expect(page.container.textContent).toContain(
      "3 de 12 avaliações de quem jogou",
    );
    const own = page.container.querySelector(
      '[data-slot="game-own-review"]',
    ) as HTMLElement;
    const toolbar = page.container.querySelector(
      '[data-slot="review-list-toolbar"]',
    ) as HTMLElement;
    expect(own).not.toBeNull();
    expect(
      own.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(
      page.container.querySelector('[data-slot="game-reviews-filter-summary"]')
        ?.textContent,
    ).toContain("3 avaliações com 4 estrelas");
    expect(
      page.container.querySelector('[data-slot="game-reviews-filter-button"]')
        ?.textContent,
    ).toBe("Filtrar · 1");
  });

  it("opens the filter sheet, applies draft rating and text filters and shows the active summary", () => {
    state.userId = "actor";
    state.items = [makeItem("r1")];
    state.score = makeScore(12, 4.5, { 5: 4, 4: 3, 3: 2, 2: 2, 1: 1 });
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} layout="mobile" />, {
      wrapper,
    });

    fireEvent.click(
      page.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-reviews-filter-button"]',
      ) as HTMLButtonElement,
    );
    const sheet = page.container.querySelector(
      '[data-slot="game-reviews-filter-sheet"]',
    ) as HTMLElement;
    expect(sheet).not.toBeNull();
    expect(sheet.textContent).toContain("Filtrar avaliações");
    expect(
      sheet
        .querySelector('[data-slot="game-rating-filter"]')
        ?.getAttribute("data-layout"),
    ).toBe("mobile");
    expect(
      sheet.querySelector('[data-slot="game-reviews-filter-apply"]')
        ?.textContent,
    ).toBe("Ver avaliações");

    fireEvent.click(
      sheet.querySelector<HTMLButtonElement>(
        '[data-slot="game-rating-filter-row"][data-rating="5"]',
      ) as HTMLButtonElement,
    );
    expect(
      sheet.querySelector('[data-slot="game-reviews-filter-apply"]')
        ?.textContent,
    ).toBe("Ver 4 avaliações");

    fireEvent.click(
      sheet.querySelector<HTMLButtonElement>(
        '[data-slot="game-reviews-filter-with-content"]',
      ) as HTMLButtonElement,
    );
    expect(
      sheet.querySelector('[data-slot="game-reviews-filter-apply"]')
        ?.textContent,
    ).toBe("Ver avaliações");

    fireEvent.click(
      sheet.querySelector<HTMLButtonElement>(
        '[data-slot="game-reviews-filter-apply"]',
      ) as HTMLButtonElement,
    );
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ rating: 5, withContent: true }),
    );
    expect(
      page.container.querySelector('[data-slot="game-reviews-filter-sheet"]'),
    ).toBeNull();
    expect(
      page.container.querySelector('[data-slot="game-reviews-filter-summary"]')
        ?.textContent,
    ).toContain("Avaliações com texto e nota 5");
    expect(
      page.container.querySelector('[data-slot="game-reviews-filter-button"]')
        ?.textContent,
    ).toBe("Filtrar · 2");

    fireEvent.click(
      page.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-reviews-clear-filters"]',
      ) as HTMLButtonElement,
    );
    expect(state.feedArgs.at(-1)).toEqual(
      expect.objectContaining({ rating: undefined, withContent: false }),
    );
    expect(
      page.container.querySelector('[data-slot="game-reviews-filter-summary"]'),
    ).toBeNull();
  });

  it("opens the author sheet with follow actions and navigates after closing on profile link click", async () => {
    state.userId = "viewer";
    state.items = [
      makeItem("r1", {
        username: "Luna",
        authorContext: {
          status: "finished",
          platform: "PC",
          playtimeSeconds: 12 * 3600,
        } as ReviewFeedItemDto["authorContext"],
        otherReviews: [makeOtherReview("o1", { gameName: "Celeste" })],
      }),
    ];
    state.score = makeScore(12, 4.5, { 5: 4 });
    const followSpy = vi
      .spyOn(FollowService, "followControllerRegisterFollowV1")
      .mockResolvedValue({} as never);
    const { wrapper, push } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} layout="mobile" />, {
      wrapper,
    });

    fireEvent.click(
      page.container.querySelector<HTMLButtonElement>(
        '[data-slot="mock-author"]',
      ) as HTMLButtonElement,
    );
    const sheet = page.container.querySelector(
      '[data-slot="game-author-sheet"]',
    ) as HTMLElement;
    expect(sheet).not.toBeNull();
    expect(sheet.textContent).toContain("Luna");
    expect(sheet.textContent).toContain("12 h em Hades · Finalizado · PC");
    expect(sheet.textContent).toContain("Mais de Luna");
    expect(
      page.container
        .querySelector('[data-testid="app-modal"]')
        ?.getAttribute("data-breakpoints"),
    ).toBe("[0.9,1]");

    fireEvent.click(
      sheet.querySelector<HTMLButtonElement>(
        '[data-slot="game-author-sheet-follow"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() => expect(followSpy).toHaveBeenCalled());
    expect(followSpy).toHaveBeenCalledWith({ followedUserId: "user-luna" });
    expect(state.invalidateFollowed).toHaveBeenCalled();
    expect(state.followStatusInvalidate).toHaveBeenCalled();

    const profileLink = sheet.querySelector<HTMLAnchorElement>(
      '[data-slot="game-author-sheet-profile"]',
    ) as HTMLAnchorElement;
    expect(profileLink.getAttribute("href")).toBe("/profile/user-luna");
    fireEvent.click(profileLink);
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/profile/user-luna"),
    );
  });

  it("opens the comments sheet from a mobile review", () => {
    state.userId = "viewer";
    state.items = [makeItem("r1")];
    state.score = makeScore(12, 4.5, { 5: 4 });
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} layout="mobile" />, {
      wrapper,
    });

    fireEvent.click(
      page.container.querySelector<HTMLButtonElement>(
        '[data-slot="mock-comments"]',
      ) as HTMLButtonElement,
    );
    expect(
      page.container
        .querySelector('[data-slot="review-comments-sheet"]')
        ?.getAttribute("data-review-id"),
    ).toBe("r1");
    expect(
      page.container
        .querySelector('[data-slot="review-comments-sheet"]')
        ?.getAttribute("data-context"),
    ).toBe("game");
    fireEvent.click(screen.getByTestId("comments-sheet-close"));
    expect(
      page.container.querySelector('[data-slot="review-comments-sheet"]'),
    ).toBeNull();
  });

  it("shows the no-median summary when there are no reviews", () => {
    state.items = [];
    state.score = makeScore(0, null);
    const { wrapper } = createWrapper();
    const page = render(<GameInfoReviewScreen gameId={7} layout="mobile" />, {
      wrapper,
    });
    expect(
      page.container.querySelector('[data-slot="game-reviews-summary"]')
        ?.textContent,
    ).toBe("0 avaliações");
  });

  it("passes the filtered review count (not activeFilterCount) to the cursor footer", () => {
    state.items = [makeItem("r1"), makeItem("r2")];
    state.score = makeScore(50, 4.5, { 4: 18, 5: 20 });
    const { wrapper } = createWrapper("reviewRating=4&reviewSort=recent");
    const page = render(<GameInfoReviewScreen gameId={7} layout="web" />, {
      wrapper,
    });
    const footer = page.container.querySelector(
      '[data-slot="review-feed-cursor-footer"]',
    );
    expect(footer?.textContent).toContain("18");
    expect(footer?.textContent).not.toContain("Você viu a avaliação.");
  });

  it("renders the review toolbar as non-sticky in both layouts", () => {
    state.items = [makeItem("r1")];
    state.score = makeScore(1, 4, { 4: 1 });
    const { wrapper } = createWrapper();

    for (const layout of ["web", "mobile"] as const) {
      const page = render(<GameInfoReviewScreen gameId={7} layout={layout} />, {
        wrapper,
      });
      const toolbar = page.container.querySelector(
        '[data-slot="review-list-toolbar"]',
      );
      expect(toolbar).not.toBeNull();
      expect(toolbar?.getAttribute("data-sticky")).toBeNull();
      expect(toolbar?.getAttribute("data-scrolled")).toBeNull();
      expect(
        page.container.querySelector(
          '[data-slot="review-feed-toolbar-sentinel"]',
        ),
      ).toBeNull();
      page.unmount();
    }
  });
});
