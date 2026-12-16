// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { MantineProvider } from "@mantine/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HotkeyManager } from "@tanstack/react-hotkeys";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { ReviewFeedView } from "../../../../../packages/ui/src/components/review/feed/ReviewFeedView";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";

const feedState = vi.hoisted(() => ({
  items: [] as ReviewFeedItemDto[],
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
    i18n: { resolvedLanguage: "en", language: "en" },
  }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => undefined }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/useReviewFeed",
  () => ({
    useReviewFeed: () => ({
      items: feedState.items,
      summary: null,
      viewer: null,
      isLoading: false,
      isError: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: vi.fn(async () => {}),
      refetch: vi.fn(async () => {}),
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/useSettledGameArt",
  () => ({
    useSettledGameArt: () => ({
      gameId: undefined,
      base: undefined,
      current: undefined,
      hasChanged: false,
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/ReviewFeedToolbar",
  () => ({ ReviewFeedToolbar: () => <div data-testid="toolbar" /> }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/RatingRuler",
  () => ({
    RatingRuler: () => <div data-testid="rating-ruler" />,
    RatingRulerSkeleton: () => <div data-testid="rating-ruler-skeleton" />,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/ReviewFeedState",
  () => ({
    ReviewFeedState: () => <div data-testid="review-feed-state" />,
    ReviewFeedSkeleton: () => <div data-testid="review-feed-skeleton" />,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/ReviewFeedIndex",
  () => ({
    ReviewFeedIndex: ({
      focusedReviewId,
    }: {
      focusedReviewId: string | undefined;
    }) => (
      <div
        data-testid="review-feed-index"
        data-focused-review={focusedReviewId ?? ""}
      />
    ),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/ReviewFeedItem",
  () => ({
    ReviewFeedItem: ({ item }: { item: ReviewFeedItemDto }) => (
      <article data-review-id={item.id}>{item.id}</article>
    ),
    ReviewScoreOnlyGroup: () => null,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/review/feed/ReviewFocusPanel",
  () => ({
    ReviewFocusPanel: ({ item }: { item: ReviewFeedItemDto }) => (
      <div data-testid="review-focus-panel" data-focused-review={item.id} />
    ),
  }),
);

function makeItem(id: string): ReviewFeedItemDto {
  return {
    id,
    content: `<p>Review ${id}</p>`,
    rating: 4,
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

function renderFeed(layout: "web" | "mobile") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  const router = {
    pathname: "/reviews",
    asPath: "/reviews",
    back: () => {},
    push: async () => {},
    query: new URLSearchParams(),
  };

  function Wrapper({ children }: PropsWithChildren) {
    return (
      <MantineProvider>
        <QueryClientProvider client={client}>
          <UIProvider
            presenters={{
              Link: ({ href, children: linkChildren, ...rest }) => (
                <a href={href} {...rest}>
                  {linkChildren}
                </a>
              ),
            }}
            hooks={{ useRouter: () => router }}
          >
            {children}
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    );
  }

  return render(<ReviewFeedView layout={layout} />, { wrapper: Wrapper });
}

let scrollIntoView: ReturnType<typeof vi.fn>;

beforeEach(() => {
  setupDom();
  scrollIntoView = vi.fn();
  HTMLElement.prototype.scrollIntoView = scrollIntoView as never;
  feedState.items = [makeItem("review-1"), makeItem("review-2")];
});

afterEach(() => {
  cleanup();
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  vi.restoreAllMocks();
  HotkeyManager.resetInstance();
});

describe("ReviewFeedView keyboard navigation", () => {
  it("moves focus with J/K on the web feed and scrolls to the target review", async () => {
    renderFeed("web");

    await waitFor(() =>
      expect(screen.getByTestId("review-focus-panel")).toHaveAttribute(
        "data-focused-review",
        "review-1",
      ),
    );

    fireEvent.keyDown(document.body, { key: "j", code: "KeyJ" });

    await waitFor(() =>
      expect(screen.getByTestId("review-focus-panel")).toHaveAttribute(
        "data-focused-review",
        "review-2",
      ),
    );
    expect(screen.getByTestId("review-feed-index")).toHaveAttribute(
      "data-focused-review",
      "review-2",
    );
    expect(scrollIntoView).toHaveBeenCalled();
    const scrolled = scrollIntoView.mock.instances[0] as HTMLElement;
    expect(scrolled.getAttribute("data-review-id")).toBe("review-2");

    fireEvent.keyDown(document.body, { key: "k", code: "KeyK" });

    await waitFor(() =>
      expect(screen.getByTestId("review-focus-panel")).toHaveAttribute(
        "data-focused-review",
        "review-1",
      ),
    );
  });

  it("follows J on a non-Latin layout through its physical KeyJ code", async () => {
    renderFeed("web");

    await waitFor(() =>
      expect(screen.getByTestId("review-focus-panel")).toHaveAttribute(
        "data-focused-review",
        "review-1",
      ),
    );

    fireEvent.keyDown(document.body, { key: "о", code: "KeyJ" });

    await waitFor(() =>
      expect(screen.getByTestId("review-focus-panel")).toHaveAttribute(
        "data-focused-review",
        "review-2",
      ),
    );
  });

  it("ignores J while typing in a text field", async () => {
    renderFeed("web");

    await waitFor(() =>
      expect(screen.getByTestId("review-focus-panel")).toHaveAttribute(
        "data-focused-review",
        "review-1",
      ),
    );

    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireEvent.keyDown(input, { key: "j", code: "KeyJ" });

    expect(screen.getByTestId("review-focus-panel")).toHaveAttribute(
      "data-focused-review",
      "review-1",
    );
    expect(scrollIntoView).not.toHaveBeenCalled();
    input.remove();
  });

  it("ignores J/K on the mobile layout", async () => {
    renderFeed("mobile");
    expect(await screen.findByText("review-1")).toBeInTheDocument();

    const event = new KeyboardEvent("keydown", {
      key: "j",
      code: "KeyJ",
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
