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
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { FollowService } from "@repo/wrapper/server";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import { GameRatingFilter } from "../../../../../packages/ui/src/components/game/info/review/GameRatingFilter";
import { GameOwnReviewBlock } from "../../../../../packages/ui/src/components/game/info/review/GameOwnReviewBlock";
import { ReviewAuthorRail } from "../../../../../packages/ui/src/components/review/feed/ReviewAuthorRail";
import { GameAuthorSheet } from "../../../../../packages/ui/src/components/game/info/review/GameAuthorSheet";
import { GameReviewsFilterSheet } from "../../../../../packages/ui/src/components/game/info/review/GameReviewsFilterSheet";

const translations: Record<string, string | { one: string; other: string }> = {
  "reviews.game.title": "Avaliações da comunidade",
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
  editorProps: [] as Record<string, unknown>[],
  isFollowing: false,
  followStatusInvalidate: vi.fn(),
  invalidateFollowed: vi.fn(),
  modalCalls: [] as Record<string, unknown>[],
}));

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
  "../../../../../packages/ui/src/components/review/feed/ReviewFeedComments",
  () => ({
    ReviewFeedComments: (props: { reviewId: string }) =>
      React.createElement("div", {
        "data-slot": "review-feed-comments",
        "data-review-id": props.reviewId,
      }),
  }),
);

function TestModal(props: ModalComponentProps) {
  state.modalCalls.push({
    opened: props.opened,
    title: props.title,
    breakpoints: props.breakpoints,
    initialBreakpoint: props.initialBreakpoint,
    withCloseButton: props.withCloseButton,
    padding: props.padding,
  });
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

function createWrapper() {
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
                  query: new URLSearchParams(),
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
  options?: { hasContent?: boolean; gameName?: string; rating?: number },
) {
  return {
    id,
    rating: options?.rating ?? 4,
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

const distribution = (counts: Partial<Record<1 | 2 | 3 | 4 | 5, number>>) => ({
  "1": counts[1] ?? 0,
  "2": counts[2] ?? 0,
  "3": counts[3] ?? 0,
  "4": counts[4] ?? 0,
  "5": counts[5] ?? 0,
  total: Object.values(counts).reduce((sum, count) => sum + (count ?? 0), 0),
});

function resetState() {
  state.userId = undefined;
  state.entry = null;
  state.likesCount = 0;
  state.isLiked = false;
  state.commentsCount = 0;
  state.toggleLike.mockReset();
  state.editorProps = [];
  state.isFollowing = false;
  state.followStatusInvalidate.mockReset();
  state.invalidateFollowed.mockReset();
  state.modalCalls = [];
}

beforeEach(() => {
  resetState();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("GameRatingFilter", () => {
  it("renders 5 down to 1 rows with counts, progress and disabled empty rows", () => {
    const onToggleRating = vi.fn();
    const onClear = vi.fn();
    const view = render(
      <GameRatingFilter
        layout="web"
        distribution={distribution({ 2: 2, 3: 1, 4: 3, 5: 4 })}
        median={4}
        activeRating={null}
        onToggleRating={onToggleRating}
        onClear={onClear}
      />,
      { wrapper: createWrapper().wrapper },
    );

    expect(view.container.textContent).toContain("Notas");
    expect(view.container.textContent).toContain("Mediana 4.0");
    const rows = Array.from(
      view.container.querySelectorAll<HTMLButtonElement>(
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
    expect(rows[0].textContent).toContain("4.5–5.0");
    expect(rows[1].textContent).toContain("3.5–4.0");
    expect(rows[0].getAttribute("aria-label")).toContain("4.5–5.0 estrelas");
    expect(
      rows[0].querySelector<HTMLElement>(
        '[data-slot="game-rating-filter-fill"]',
      )?.style.width,
    ).toBe("40%");

    fireEvent.click(rows[0]);
    expect(onToggleRating).toHaveBeenCalledWith(5);
  });

  it("highlights the selected row, dims the others and shows the clear action", () => {
    const onToggleRating = vi.fn();
    const onClear = vi.fn();
    const view = render(
      <GameRatingFilter
        layout="mobile"
        distribution={distribution({ 2: 2, 3: 1, 4: 3, 5: 4 })}
        median={4}
        activeRating={5}
        onToggleRating={onToggleRating}
        onClear={onClear}
      />,
      { wrapper: createWrapper().wrapper },
    );

    expect(
      view.container
        .querySelector('[data-slot="game-rating-filter"]')
        ?.getAttribute("data-layout"),
    ).toBe("mobile");
    const selected = view.container.querySelector<HTMLButtonElement>(
      '[data-slot="game-rating-filter-row"][data-rating="5"]',
    );
    const other = view.container.querySelector<HTMLButtonElement>(
      '[data-slot="game-rating-filter-row"][data-rating="4"]',
    );
    expect(selected?.getAttribute("data-state")).toBe("selected");
    expect(selected?.getAttribute("aria-pressed")).toBe("true");
    expect(other?.getAttribute("data-state")).toBe("dimmed");
    expect(view.container.textContent).not.toContain("Mediana 4.0");

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-rating-filter-clear"]',
      ) as HTMLButtonElement,
    );
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

describe("GameOwnReviewBlock", () => {
  it("renders the viewer review with actions, inline comments and opens the editor", () => {
    state.userId = "actor";
    state.entry = { id: "entry-1" };
    state.likesCount = 3;
    state.commentsCount = 1;
    const ownReview = makeItem("own", {
      content: "<p>Curto e direto.</p>",
      username: "Cassio",
      authorContext: {
        status: "playing",
        platform: "PC",
        playtimeSeconds: 12 * 3600,
      } as ReviewFeedItemDto["authorContext"],
    });
    const view = render(
      <GameOwnReviewBlock
        gameId={7}
        gameName="Hades"
        ownReview={ownReview}
        layout="web"
      />,
      { wrapper: createWrapper().wrapper },
    );

    expect(view.container.textContent).toContain("Sua avaliação");
    expect(view.container.textContent).toContain("Curto e direto.");
    expect(view.container.textContent).toContain("12 h · Jogando");
    expect(view.container.textContent).toContain("3 curtidas");
    expect(view.container.textContent).toContain("1 comentário");

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-like"]',
      ) as HTMLButtonElement,
    );
    expect(state.toggleLike).toHaveBeenCalledTimes(1);

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-comments"]',
      ) as HTMLButtonElement,
    );
    expect(
      view.container.querySelector('[data-slot="review-feed-comments"]'),
    ).not.toBeNull();

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-edit"]',
      ) as HTMLButtonElement,
    );
    expect(
      view.container.querySelector('[data-slot="review-editor"]'),
    ).not.toBeNull();
    expect(state.editorProps.at(-1)).toEqual(
      expect.objectContaining({ gameId: 7 }),
    );
    fireEvent.click(screen.getByTestId("editor-save"));
    expect(
      view.container.querySelector('[data-slot="review-editor"]'),
    ).toBeNull();
  });

  it("uses the same body class for short and long text and omits the body for score-only reviews", () => {
    state.entry = { id: "entry-1" };
    const shortView = render(
      <GameOwnReviewBlock
        gameId={7}
        ownReview={makeItem("own", { content: "<p>Curto e direto.</p>" })}
        layout="web"
      />,
      { wrapper: createWrapper().wrapper },
    );
    const shortBody = shortView.container.querySelector(
      '[data-slot="game-own-review-text"]',
    );
    expect(shortBody?.textContent).toContain("Curto e direto.");
    expect(shortBody?.getAttribute("data-variant")).toBeNull();
    const shortClassName = shortBody?.className;
    expect(shortClassName).toBeTruthy();

    cleanup();
    const longContent = `<p>${"palavra ".repeat(20)}</p>`;
    const longView = render(
      <GameOwnReviewBlock
        gameId={7}
        ownReview={makeItem("own", { content: longContent })}
        layout="web"
      />,
      { wrapper: createWrapper().wrapper },
    );
    const longBody = longView.container.querySelector(
      '[data-slot="game-own-review-text"]',
    );
    expect(longBody?.textContent).toContain("palavra");
    expect(longBody?.getAttribute("data-variant")).toBeNull();
    expect(longBody?.className).toBe(shortClassName);

    cleanup();
    const scoreOnlyView = render(
      <GameOwnReviewBlock
        gameId={7}
        ownReview={makeItem("own", { content: null })}
        layout="web"
      />,
      { wrapper: createWrapper().wrapper },
    );
    expect(
      scoreOnlyView.container.querySelector(
        '[data-slot="game-own-review-text"]',
      ),
    ).toBeNull();
  });

  it("shows the empty CTA and opens the editor when the game is in the library", () => {
    state.userId = "actor";
    state.entry = { id: "entry-1" };
    const view = render(
      <GameOwnReviewBlock
        gameId={7}
        gameName="Hades"
        ownReview={null}
        layout="web"
      />,
      { wrapper: createWrapper().wrapper },
    );

    expect(view.container.textContent).toContain("Já jogou Hades?");
    expect(view.container.textContent).toContain(
      "Dê sua nota. O texto é opcional.",
    );
    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-start"]',
      ) as HTMLButtonElement,
    );
    expect(
      view.container.querySelector('[data-slot="review-editor"]'),
    ).not.toBeNull();
  });

  it("opens the collection entry modal instead of a blank editor when there is no entry", () => {
    state.userId = "actor";
    state.entry = null;
    const view = render(
      <GameOwnReviewBlock
        gameId={7}
        gameName="Hades"
        ownReview={null}
        layout="mobile"
      />,
      { wrapper: createWrapper().wrapper },
    );

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-own-review-start"]',
      ) as HTMLButtonElement,
    );
    expect(
      view.container
        .querySelector('[data-slot="collection-entry-edit-modal"]')
        ?.getAttribute("data-game-id"),
    ).toBe("7");
    expect(
      view.container.querySelector('[data-slot="review-editor"]'),
    ).toBeNull();
  });
});

describe("ReviewAuthorRail", () => {
  it("shows up to three other reviews from the focused author", () => {
    const view = render(
      <ReviewAuthorRail
        layout="web"
        item={makeItem("r1", {
          username: "Luna",
          otherReviews: [
            makeOtherReview("o1", { gameName: "Celeste" }),
            makeOtherReview("o2", { hasContent: false, gameName: "Braid" }),
            makeOtherReview("o3", { gameName: "Journey" }),
            makeOtherReview("o4", { gameName: "Inside" }),
          ],
        })}
      />,
      { wrapper: createWrapper().wrapper },
    );

    const rail = view.container.querySelector(
      '[data-slot="review-author-rail"]',
    ) as HTMLElement;
    expect(rail.textContent).toContain("Mais de Luna");
    expect(
      rail
        .querySelector('[data-slot="review-author-rail-profile-link"]')
        ?.getAttribute("href"),
    ).toBe("/profile/user-luna");
    expect(rail.textContent).toContain("Celeste");
    expect(rail.textContent).toContain("com texto");
    expect(rail.textContent).toContain("só a nota");
    expect(rail.textContent).not.toContain("Inside");
    expect(
      rail.querySelectorAll('[data-slot="review-author-rail-item"]'),
    ).toHaveLength(3);
  });

  it("renders nothing when the author has no other reviews", () => {
    const view = render(
      <ReviewAuthorRail
        layout="web"
        item={makeItem("r1", { otherReviews: [] })}
      />,
      { wrapper: createWrapper().wrapper },
    );
    expect(
      view.container.querySelector('[data-slot="review-author-rail"]'),
    ).toBeNull();
  });
});

describe("GameAuthorSheet", () => {
  it("renders the author context, follow toggle, profile link and other reviews", async () => {
    state.userId = "viewer";
    state.isFollowing = false;
    const followSpy = vi
      .spyOn(FollowService, "followControllerRegisterFollowV1")
      .mockResolvedValue({ isFollowing: true } as never);
    const removeSpy = vi
      .spyOn(FollowService, "followControllerRemoveFollowV1")
      .mockResolvedValue({ isFollowing: false } as never);
    const onLinkClick = vi.fn(
      (_href: string, event: { preventDefault: () => void }) =>
        event.preventDefault(),
    );
    const { wrapper } = createWrapper();
    const item = makeItem("r1", {
      username: "Luna",
      authorContext: {
        status: "finished",
        platform: "PC",
        playtimeSeconds: 12 * 3600,
      } as ReviewFeedItemDto["authorContext"],
      otherReviews: [makeOtherReview("o1", { gameName: "Celeste" })],
    });

    const view = render(
      <GameAuthorSheet
        item={item}
        onClose={vi.fn()}
        onLinkClick={onLinkClick}
      />,
      { wrapper },
    );

    expect(
      state.modalCalls.filter((call) => call.breakpoints != null).at(-1),
    ).toEqual(
      expect.objectContaining({
        breakpoints: [0.9, 1],
        initialBreakpoint: 0.9,
        withCloseButton: false,
      }),
    );
    const sheet = view.container.querySelector(
      '[data-slot="game-author-sheet"]',
    ) as HTMLElement;
    expect(sheet.textContent).toContain("Luna");
    expect(sheet.textContent).toContain("12 h em Hades · Finalizado · PC");
    expect(sheet.textContent).toContain("Mais de Luna");

    const follow = sheet.querySelector<HTMLButtonElement>(
      '[data-slot="game-author-sheet-follow"]',
    ) as HTMLButtonElement;
    expect(follow.textContent).toBe("Seguir");
    fireEvent.click(follow);
    await waitFor(() => expect(followSpy).toHaveBeenCalledTimes(1));
    expect(followSpy).toHaveBeenCalledWith({ followedUserId: "user-luna" });
    await waitFor(() => expect(state.invalidateFollowed).toHaveBeenCalled());
    expect(state.followStatusInvalidate).toHaveBeenCalled();

    state.isFollowing = true;
    view.rerender(
      <GameAuthorSheet
        item={item}
        onClose={vi.fn()}
        onLinkClick={onLinkClick}
      />,
    );
    const following = view.container.querySelector<HTMLButtonElement>(
      '[data-slot="game-author-sheet-follow"]',
    ) as HTMLButtonElement;
    expect(following.textContent).toBe("Seguindo");
    expect(following.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(following);
    await waitFor(() => expect(removeSpy).toHaveBeenCalledTimes(1));
    expect(removeSpy).toHaveBeenCalledWith({ followedUserId: "user-luna" });

    const profile = sheet.querySelector<HTMLAnchorElement>(
      '[data-slot="game-author-sheet-profile"]',
    ) as HTMLAnchorElement;
    expect(profile.getAttribute("href")).toBe("/profile/user-luna");
    fireEvent.click(profile);
    expect(onLinkClick).toHaveBeenCalledWith(
      "/profile/user-luna",
      expect.any(Object),
    );
  });

  it("hides the other reviews hairline when there are no other reviews", () => {
    state.userId = "viewer";
    const item = makeItem("r1", { otherReviews: [] });
    const view = render(
      <GameAuthorSheet item={item} onClose={vi.fn()} onLinkClick={vi.fn()} />,
      { wrapper: createWrapper().wrapper },
    );

    expect(
      view.container.querySelector('[data-slot="game-author-sheet"]'),
    ).not.toBeNull();
    expect(
      view.container.querySelector('[data-slot="game-author-sheet-hairline"]'),
    ).toBeNull();
    expect(
      view.container.querySelector('[data-slot="review-author-rail"]'),
    ).toBeNull();
  });
});

describe("GameReviewsFilterSheet", () => {
  it("updates the apply label for rating and text filters and applies the draft", () => {
    const onApply = vi.fn();
    const onClear = vi.fn();
    const onClose = vi.fn();
    const view = render(
      <GameReviewsFilterSheet
        opened
        onClose={onClose}
        distribution={distribution({ 2: 2, 3: 1, 4: 3, 5: 4 })}
        total={10}
        onApply={onApply}
        onClear={onClear}
      />,
      { wrapper: createWrapper().wrapper },
    );

    const sheet = view.container.querySelector(
      '[data-slot="game-reviews-filter-sheet"]',
    ) as HTMLElement;
    expect(sheet.textContent).toContain("Filtrar avaliações");
    expect(sheet.textContent).toContain("Só com texto");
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
    expect(onApply).toHaveBeenCalledWith({ rating: 5, withContent: true });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("discards unapplied draft changes when closed and reopened", () => {
    const props = {
      onClose: vi.fn(),
      distribution: distribution({ 5: 4, 4: 3 }),
      total: 7,
      onApply: vi.fn(),
      onClear: vi.fn(),
    };
    const wrapper = createWrapper().wrapper;
    const view = render(<GameReviewsFilterSheet opened {...props} />, {
      wrapper,
    });

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-rating-filter-row"][data-rating="5"]',
      ) as HTMLButtonElement,
    );
    expect(
      view.container.querySelector('[data-slot="game-reviews-filter-apply"]')
        ?.textContent,
    ).toBe("Ver 4 avaliações");

    view.rerender(<GameReviewsFilterSheet opened={false} {...props} />);
    view.rerender(<GameReviewsFilterSheet opened {...props} />);

    expect(
      view.container
        .querySelector('[data-slot="game-rating-filter-row"][data-rating="5"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      view.container.querySelector('[data-slot="game-reviews-filter-apply"]')
        ?.textContent,
    ).toBe("Ver avaliações");
  });

  it("clears both draft and applied filters through the clear action", () => {
    const onApply = vi.fn();
    const onClear = vi.fn();
    const onClose = vi.fn();
    const view = render(
      <GameReviewsFilterSheet
        opened
        onClose={onClose}
        distribution={distribution({ 4: 3, 5: 4 })}
        total={7}
        rating={4}
        withContent
        onApply={onApply}
        onClear={onClear}
      />,
      { wrapper: createWrapper().wrapper },
    );

    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>(
        '[data-slot="game-reviews-filter-clear"]',
      ) as HTMLButtonElement,
    );
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onApply).not.toHaveBeenCalled();
  });
});
