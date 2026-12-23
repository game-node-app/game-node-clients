// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CapturesService,
  FeedService,
  PostsService,
  StatisticsService,
  type FeedResponseDto,
} from "@repo/wrapper/server";
import { FeedPageView } from "../../../../../packages/ui/src/components/feed/view/FeedPageView";
import { FeedLeftRail } from "../../../../../packages/ui/src/components/feed/rails/FeedLeftRail";
import { FeedComposerContext } from "../../../../../packages/ui/src/components/feed/composer/FeedComposerContext";
import { feedOptions, getFeedQueryKey } from "../../../../../packages/ui/src/components/feed/hooks/useFeed";
import { QueryClient } from "@tanstack/react-query";
import {
  makeCapture,
  makeCaptureItem,
  makeGroup,
  makePostItem,
  makeRouter,
  mockBaseServices,
  renderFeed,
  stubBrowserEnvironment,
} from "./feed-test-helpers";

const sessionStore = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  let state: {
    data: { user: { id: string } } | null;
    isPending: boolean;
  } = { data: null, isPending: false };
  return {
    get: () => state,
    set(id: string | null) {
      state = id
        ? { data: { user: { id } }, isPending: false }
        : { data: null, isPending: false };
      listeners.forEach((listener) => listener());
    },
    setPending(id: string | null) {
      state = {
        data: id ? { user: { id } } : null,
        isPending: true,
      };
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
});

const experienceState = vi.hoisted(() => ({ current: "default" as string }));

vi.mock(
  "../../../../../packages/ui/src/theme/AppThemeProvider",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../../../../packages/ui/src/theme/AppThemeProvider")
      >();
    return {
      ...actual,
      useAppExperience: () => experienceState.current,
    };
  },
);

const composerMock = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  let override: number | null = null;
  return {
    get: () => override,
    set(value: number | null) {
      override = value;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
});

vi.mock(
  "../../../../../packages/ui/src/components/feed/composer/FeedComposerContext",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import(
          "../../../../../packages/ui/src/components/feed/composer/FeedComposerContext"
        )
      >();
    const React = await import("react");
    return {
      ...actual,
      useFeedComposer: () => {
        const base = actual.useFeedComposer();
        const override = React.useSyncExternalStore(
          composerMock.subscribe,
          composerMock.get,
          composerMock.get,
        );
        return override === null
          ? base
          : { ...base, publishCount: override };
      },
    };
  },
);

vi.mock("../../../../../packages/ui/src/components/auth/authClient", async () => {
  const React = await import("react");
  return {
    authClient: {
      useSession: () =>
        React.useSyncExternalStore(
          sessionStore.subscribe,
          sessionStore.get,
          sessionStore.get,
        ),
    },
  };
});

function page(
  items: FeedResponseDto["data"],
  overrides: Partial<FeedResponseDto> = {},
): FeedResponseDto {
  return {
    data: items,
    nextCursor: overrides.nextCursor ?? null,
    hasNextPage: overrides.hasNextPage ?? false,
  };
}

function postWithText(id: string, text: string) {
  return makePostItem({ id, content: `<p>${text}</p>` });
}

describe("FeedPageView", () => {
  beforeEach(() => {
    sessionStore.set(null);
    experienceState.current = "default";
    composerMock.set(null);
    stubBrowserEnvironment();
    mockBaseServices();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    sessionStore.set(null);
    experienceState.current = "default";
    composerMock.set(null);
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders posts and capture groups in one merged list", async () => {
    vi.spyOn(
      FeedService,
      "feedControllerGetFeedV1",
    ).mockResolvedValue(
      page([
        postWithText("post-1", "Texto único da postagem"),
        makeCaptureItem(
          makeGroup(
            [makeCapture({ id: "cap-1", caption: "Legenda única da captura" })],
            { id: "grp-1" },
          ),
        ),
      ]),
    );

    renderFeed(<FeedPageView layout="web" />);

    expect(await screen.findByText("Texto único da postagem")).toBeTruthy();
    expect(screen.getByText(/Legenda única da captura/)).toBeTruthy();
    expect(document.querySelectorAll("[data-feed-type]")).toHaveLength(2);
    expect(document.querySelector('[data-feed-type="post"]')).toBeTruthy();
    expect(document.querySelector('[data-feed-type="captures"]')).toBeTruthy();
  });

  it("shows a loading skeleton while the first page loads", () => {
    vi.spyOn(
      FeedService,
      "feedControllerGetFeedV1",
    ).mockReturnValue(new Promise(() => undefined) as never);

    renderFeed(<FeedPageView layout="web" />);

    expect(
      screen.getByRole("status", { name: "Carregando o feed" }),
    ).toBeTruthy();
  });

  it("shows the empty state when the feed has no items", async () => {
    vi.spyOn(
      FeedService,
      "feedControllerGetFeedV1",
    ).mockResolvedValue(page([]));

    renderFeed(<FeedPageView layout="web" />);

    expect(await screen.findByText("Faça o primeiro post")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Criar" })).toBeTruthy();
  });

  it("shows the following-empty state and returns to For you", async () => {
    sessionStore.set("viewer-1");
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValue(page([]));

    renderFeed(<FeedPageView layout="web" />);
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith("all", 10, undefined, undefined),
    );

    fireEvent.click(screen.getByRole("tab", { name: "Seguindo" }));

    expect(
      await screen.findByText("Nada de quem você segue ainda"),
    ).toBeTruthy();
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith("following", 10, undefined, undefined),
    );

    fireEvent.click(screen.getByRole("button", { name: "Ver Para você" }));

    await waitFor(() =>
      expect(
        screen.getByRole("tab", { name: "Para você", selected: true }),
      ).toBeTruthy(),
    );
  });

  it("shows the error state and retries cleanly", async () => {
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(page([postWithText("post-1", "Depois do erro")]));

    renderFeed(<FeedPageView layout="web" />);

    expect(
      await screen.findByText("Não foi possível carregar o feed"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Depois do erro")).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("shows the end state after the last page", async () => {
    vi.spyOn(
      FeedService,
      "feedControllerGetFeedV1",
    ).mockResolvedValue(page([postWithText("post-1", "Última postagem")]));

    renderFeed(<FeedPageView layout="web" />);

    expect(await screen.findByText("Você viu tudo")).toBeTruthy();
  });

  it("hides the left rail when signed out and sends Following to login", async () => {
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValue(page([]));
    const router = makeRouter();

    renderFeed(<FeedPageView layout="web" />, { router });

    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
    expect(document.querySelector('[data-slot="feed-left-rail"]')).toBeNull();
    expect(screen.queryByText("Suas últimas capturas")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Seguindo" }));

    expect(router.push).toHaveBeenCalled();
    expect(String(router.push.mock.calls[0]?.[0])).toContain("/auth");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("shows the left rail for the signed-in viewer", async () => {
    sessionStore.set("viewer-1");
    vi.spyOn(
      FeedService,
      "feedControllerGetFeedV1",
    ).mockResolvedValue(page([]));

    renderFeed(<FeedPageView layout="web" />);

    expect(
      await screen.findByText("Suas últimas capturas"),
    ).toBeTruthy();
    expect(screen.getByText("Ver todas")).toBeTruthy();
    expect(document.querySelector('[data-slot="feed-left-rail"]')).toBeTruthy();
  });

  it("keeps loading when a page is empty but has a next page", async () => {
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValueOnce(
        page([], { hasNextPage: true, nextCursor: "cursor-2" }),
      )
      .mockResolvedValueOnce(
        page([postWithText("post-2", "Segunda página carregada")]),
      );

    renderFeed(<FeedPageView layout="web" />);

    expect(
      await screen.findByText("Segunda página carregada"),
    ).toBeTruthy();
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
    expect(spy).toHaveBeenNthCalledWith(2, "all", 10, "cursor-2", undefined);
  });

  it("shows load more instead of the empty state when the empty-page continuation caps", async () => {
    let pageNumber = 0;
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockImplementation((async () => {
        pageNumber += 1;
        if (pageNumber <= 6) {
          return page([], {
            hasNextPage: true,
            nextCursor: `cursor-${pageNumber + 1}`,
          });
        }
        return page(
          [postWithText("late-post", "Postagem depois do limite")],
          { hasNextPage: false },
        );
      }) as never);

    const { client } = renderFeed(<FeedPageView layout="web" />);

    await screen.findByRole("button", { name: "Carregar mais" });
    expect(screen.queryByText("Faça o primeiro post")).toBeNull();
    const callsAtCap = spy.mock.calls.length;
    expect(callsAtCap).toBeGreaterThan(1);
    expect(callsAtCap).toBeLessThanOrEqual(8);

    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(spy.mock.calls.length).toBe(callsAtCap);

    // Coming back to the cached feed must not start the loop again.
    cleanup();
    renderFeed(<FeedPageView layout="web" />, { client });
    const loadMoreAgain = await screen.findByRole("button", {
      name: "Carregar mais",
    });
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(spy.mock.calls.length).toBe(callsAtCap);

    fireEvent.click(loadMoreAgain);

    expect(await screen.findByText("Postagem depois do limite")).toBeTruthy();
  });

  it("shows the skeleton, not the empty state, while the session is pending", async () => {
    vi.spyOn(FeedService, "feedControllerGetFeedV1").mockResolvedValue(
      page([postWithText("post-pending", "Postagem da sessão")]),
    );
    sessionStore.setPending(null);
    renderFeed(<FeedPageView layout="web" />);

    expect(
      document.querySelector('[data-slot="feed-skeleton"]'),
    ).not.toBeNull();
    expect(screen.queryByText("Faça o primeiro post")).toBeNull();

    await act(async () => sessionStore.set("viewer-1"));
    expect(await screen.findByText("Postagem da sessão")).toBeTruthy();
  });

  it("waits for a pending session before fetching the feed or sending Following to login", async () => {
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValue(page([]));
    const router = makeRouter();
    sessionStore.setPending(null);

    renderFeed(<FeedPageView layout="web" />, { router });

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(spy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("tab", { name: "Seguindo" }));
    expect(router.push).not.toHaveBeenCalled();
    expect(spy).not.toHaveBeenCalled();

    await act(async () => sessionStore.set("viewer-1"));

    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith("following", 10, undefined, undefined),
    );
    expect(spy).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("does not lift the tabs into the painted console topbar at xl", async () => {
    experienceState.current = "console";
    vi.spyOn(FeedService, "feedControllerGetFeedV1").mockResolvedValue(
      page([]),
    );

    renderFeed(<FeedPageView layout="web" />);

    const tab = await screen.findByRole("tab", { name: "Para você" });
    const column = tab.closest('[data-slot="feed-tabs"]')
      ?.parentElement as HTMLElement;
    expect(column.className).toContain(
      "max-xl:mt-[calc(-1*var(--app-shell-padding,0px))]",
    );
    expect(column.className).not.toContain(
      "xl:mt-[calc(-1*var(--app-shell-header-offset,0px)-24px)]",
    );
  });

  it("scrolls the feed to the top after a publish, respecting reduced motion, but not on mount", async () => {
    vi.spyOn(FeedService, "feedControllerGetFeedV1").mockResolvedValue(
      page([postWithText("post-scroll", "Feed para rolar")]),
    );
    renderFeed(<FeedPageView layout="web" />);
    await screen.findByText("Feed para rolar");

    const scrollIntoView = HTMLElement.prototype
      .scrollIntoView as ReturnType<typeof vi.fn>;
    expect(scrollIntoView).not.toHaveBeenCalled();

    const root = document.querySelector('[data-slot="feed-page"]') as HTMLElement;
    act(() => composerMock.set(1));

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(root);
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: "start",
      behavior: "smooth",
    });

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    })) as never;
    act(() => composerMock.set(2));

    expect(scrollIntoView).toHaveBeenLastCalledWith({
      block: "start",
      behavior: "auto",
    });
  });

  it("updates POST like and comment counters when the feed refetches without per-card statistics requests", async () => {
    sessionStore.set("viewer-1");
    const feedSpy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValueOnce(
        page([
          makePostItem({
            id: "post-refetch",
            content: "<p>Contador do feed</p>",
            likesCount: 2,
            commentsCount: 1,
          }),
        ]),
      )
      .mockResolvedValueOnce(
        page([
          makePostItem({
            id: "post-refetch",
            content: "<p>Contador do feed</p>",
            likesCount: 5,
            commentsCount: 4,
          }),
        ]),
      );
    const summary = vi.spyOn(
      StatisticsService,
      "statisticsControllerFindSummaryV1",
    );
    const status = vi.spyOn(
      StatisticsService,
      "statisticsControllerGetStatusV1",
    );
    const batch = vi.spyOn(
      StatisticsService,
      "statisticsControllerFindBatchSummaryV1",
    );

    const { client } = renderFeed(<FeedPageView layout="web" />);

    expect(await screen.findByText("Contador do feed")).toBeTruthy();
    const like = screen.getByRole("button", { name: "Curtir" });
    const comments = screen.getByRole("button", { name: "Ver comentários" });
    expect(like.textContent).toContain("2");
    expect(comments.textContent).toContain("1");
    expect(summary).not.toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();

    await act(async () => {
      await client.refetchQueries({ queryKey: ["feed"] });
    });

    await waitFor(() => expect(like.textContent).toContain("5"));
    await waitFor(() => expect(comments.textContent).toContain("4"));
    expect(feedSpy).toHaveBeenCalledTimes(2);
    expect(summary).not.toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
    const cached = client.getQueryData<{
      pages: Array<{ data: Array<{ post?: { likesCount: number; commentsCount: number } }> }>;
    }>(["feed", "all", "viewer-1", null]);
    expect(cached?.pages[0]?.data[0]?.post?.likesCount).toBe(5);
    expect(cached?.pages[0]?.data[0]?.post?.commentsCount).toBe(4);
  });

  it("keeps a like made while an older feed response is still loading", async () => {
    sessionStore.set("viewer-1");
    const stale = () =>
      page([
        makePostItem({
          id: "race-post",
          content: "<p>Corrida de curtida</p>",
          likesCount: 2,
          isLiked: false,
          commentsCount: 1,
        }),
      ]);
    let finishRefetch: () => void = () => {};
    vi.spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValueOnce(stale())
      .mockImplementationOnce(
        (() =>
          new Promise((resolve) => {
            finishRefetch = () =>
              resolve({ ...stale() });
          })) as never,
      );
    vi.spyOn(
      StatisticsService,
      "statisticsControllerAddLikeV1",
    ).mockResolvedValue({ isLiked: true, likesCount: 3 } as never);
    vi.spyOn(
      StatisticsService,
      "statisticsControllerFindBatchSummaryV1",
    ).mockReturnValue(new Promise(() => {}) as never);

    const { client } = renderFeed(<FeedPageView layout="web" />);
    const like = await screen.findByRole("button", { name: "Curtir" });

    let refetch: Promise<void> = Promise.resolve();
    await act(async () => {
      refetch = client.refetchQueries({ queryKey: ["feed"] });
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    fireEvent.click(like);
    await waitFor(() => expect(like.textContent).toContain("3"));
    await waitFor(() => {
      const cached = client.getQueryData<{
        pages: Array<{ data: Array<{ post?: { likesCount: number } }> }>;
      }>(["feed", "all", "viewer-1", null]);
      expect(cached?.pages[0]?.data[0]?.post?.likesCount).toBe(3);
    });

    await act(async () => {
      finishRefetch();
      await refetch;
      await new Promise((resolve) => setTimeout(resolve, 30));
    });

    expect(like.getAttribute("aria-pressed")).toBe("true");
    expect(like.textContent).toContain("3");
    const cached = client.getQueryData<{
      pages: Array<{ data: Array<{ post?: { likesCount: number; isLiked: boolean } }> }>;
    }>(["feed", "all", "viewer-1", null]);
    expect(cached?.pages[0]?.data[0]?.post).toMatchObject({
      likesCount: 3,
      isLiked: true,
    });
  });

  it("shows load more when the empty-page cap is reached after loaded items", async () => {
    let calls = 0;
    vi.spyOn(FeedService, "feedControllerGetFeedV1").mockImplementation(
      (async () => {
        calls += 1;
        return calls === 1
          ? page([postWithText("first", "Primeira")], {
              hasNextPage: true,
              nextCursor: "c1",
            })
          : calls <= 7
            ? page([], { hasNextPage: true, nextCursor: `c${calls}` })
            : page([postWithText("late", "Depois das vazias")]);
      }) as never,
    );
    const { client } = renderFeed(<FeedPageView layout="web" />);
    await screen.findByText("Primeira");
    const observer = client
      .getQueryCache()
      .find({ queryKey: ["feed", "all", sessionStore.get().data?.user.id ?? null, null] })
      ?.observers[0] as unknown as { fetchNextPage: () => Promise<unknown> };
    await act(async () => {
      await observer.fetchNextPage();
    });

    fireEvent.click(
      await screen.findByRole("button", { name: "Carregar mais" }),
    );
    expect(await screen.findByText("Depois das vazias")).toBeTruthy();
  });

  it("shows Seguir in the right rail for guests and sends them to login", async () => {
    vi.spyOn(FeedService, "feedControllerGetFeedV1").mockResolvedValue(
      page([
        makePostItem({
          id: "guest-post",
          content: "<p>Post público</p>",
          profileUserId: "author-1",
        }),
      ]),
    );
    const router = makeRouter();

    renderFeed(<FeedPageView layout="web" />, { router });

    await screen.findByText("Post público");
    const rail = document.querySelector(
      '[data-slot="feed-right-rail"]',
    ) as HTMLElement;
    const follow = within(rail).getByRole("button", { name: "Seguir" });
    fireEvent.click(follow);

    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(String(router.push.mock.calls[0]?.[0])).toContain("/auth");
  });

  it("stops continuing empty pages when fetching the next page fails", async () => {
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValueOnce(
        page([], { hasNextPage: true, nextCursor: "cursor-2" }),
      )
      .mockRejectedValueOnce(new Error("network"));

    renderFeed(<FeedPageView layout="web" />);

    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("places the targeted post first, scrolls to it and focuses it", async () => {
    const scrollIntoView = HTMLElement.prototype
      .scrollIntoView as ReturnType<typeof vi.fn>;
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValue(
        page([
          makeCaptureItem(makeGroup([makeCapture()], { id: "grp-1" })),
          postWithText("target-post", "Postagem alvo"),
        ]),
      );

    renderFeed(<FeedPageView layout="web" postId="target-post" />);

    const post = await screen.findByText("Postagem alvo");
    const wrapper = post.closest("[data-feed-type]") as HTMLElement;
    expect(wrapper.getAttribute("data-feed-type")).toBe("post");
    expect(wrapper.getAttribute("data-feed-post-id")).toBe("target-post");
    expect(wrapper.getAttribute("data-targeted")).toBe("true");
    expect(document.querySelector("[data-feed-type]")).toBe(wrapper);
    expect(scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(wrapper);
    expect(spy).toHaveBeenCalledWith("all", 10, undefined, "target-post");
  });

  it("counts posts and capture groups together in the right rail", async () => {
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValue(
        page([
          makePostItem({
            id: "p1",
            game: { id: 1, name: "Outer Wilds", coverUrl: null },
          }),
          makeCaptureItem(
            makeGroup([makeCapture({ id: "c1" })], {
              id: "g1",
              game: { id: 1, name: "Outer Wilds", coverUrl: null },
            }),
          ),
          makeCaptureItem(
            makeGroup([makeCapture({ id: "c2", gameId: 2 })], {
              id: "g2",
              game: { id: 2, name: "Hades", coverUrl: null },
            }),
          ),
        ]),
      );

    renderFeed(<FeedPageView layout="web" />);

    expect(await screen.findByText("Jogos em destaque")).toBeTruthy();
    expect(screen.getByText("2 posts")).toBeTruthy();
    expect(screen.getByText("1 post")).toBeTruthy();
    expect(screen.getByText("Hades")).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("does not show the previous user's feed after sign-in or sign-out", async () => {
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValueOnce(
        page([postWithText("post-a", "Feed do usuário A")]),
      )
      .mockResolvedValueOnce(
        page([postWithText("post-b", "Feed do usuário B")]),
      )
      .mockResolvedValueOnce(page([postWithText("post-guest", "Feed visitante")]));

    sessionStore.set("user-a");
    renderFeed(<FeedPageView layout="web" />);
    expect(await screen.findByText("Feed do usuário A")).toBeTruthy();

    await act(async () => sessionStore.set("user-b"));
    await waitFor(() =>
      expect(screen.getByText("Feed do usuário B")).toBeTruthy(),
    );
    expect(screen.queryByText("Feed do usuário A")).toBeNull();

    await act(async () => sessionStore.set(null));
    await waitFor(() =>
      expect(screen.getByText("Feed visitante")).toBeTruthy(),
    );
    expect(screen.queryByText("Feed do usuário B")).toBeNull();
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("removes a deleted post from the feed and invalidates the feed", async () => {
    sessionStore.set("author-1");
    const releasedCapture = makeCapture({
      id: "released-1",
      caption: "Captura liberada",
    });
    const feedSpy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValueOnce(
        page([
          makePostItem({
            id: "post-delete",
            profileUserId: "author-1",
            content: "<p>Postagem que vai sumir</p>",
          }),
          makeCaptureItem(
            makeGroup([makeCapture({ id: "keep-1" })], { id: "keep-group" }),
          ),
        ]),
      )
      // The server releases the deleted post's captures back into the feed.
      .mockResolvedValue(
        page([
          makeCaptureItem(
            makeGroup([releasedCapture], { id: "released-group" }),
          ),
        ]),
      );
    vi.spyOn(PostsService, "postsControllerDeleteV1").mockResolvedValue(
      undefined as never,
    );

    const { client } = renderFeed(<FeedPageView layout="web" />);
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");

    const text = await screen.findByText("Postagem que vai sumir");
    const wrapper = text.closest("[data-feed-type]") as HTMLElement;
    fireEvent.click(within(wrapper).getByRole("button", { name: "Ações" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Remover" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(screen.queryByText("Postagem que vai sumir")).toBeNull(),
    );
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["feed"] });
    await waitFor(() => expect(feedSpy).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(/Captura liberada/)).toBeTruthy();
    expect(document.querySelectorAll("[data-feed-type]")).toHaveLength(1);
  });

  it("removes a deleted capture group from the feed", async () => {
    sessionStore.set("author-1");
    vi.spyOn(FeedService, "feedControllerGetFeedV1").mockResolvedValue(
      page([
        makeCaptureItem(
          makeGroup(
            [makeCapture({ id: "capture-delete", caption: "Captura que vai sumir" })],
            { id: "group-delete" },
          ),
        ),
        makePostItem({ id: "post-keep", content: "<p>Postagem que fica</p>" }),
      ]),
    );
    vi.spyOn(CapturesService, "capturesControllerRemoveV1").mockResolvedValue(
      undefined as never,
    );

    renderFeed(<FeedPageView layout="web" />);

    const caption = await screen.findByText(/Captura que vai sumir/);
    const wrapper = caption.closest("[data-feed-type]") as HTMLElement;
    fireEvent.click(within(wrapper).getByRole("button", { name: "Ações" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Remover" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(screen.queryByText(/Captura que vai sumir/)).toBeNull(),
    );
    expect(screen.getByText("Postagem que fica")).toBeTruthy();
  });

  it("reflects a capture like on the card without refetching the feed", async () => {
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValue(
        page([
          makeCaptureItem(
            makeGroup(
              [makeCapture({ id: "like-cap", likesCount: 0, isLikedByViewer: false })],
              { id: "like-group" },
            ),
          ),
        ]),
      );
    const likeSpy = vi
      .spyOn(CapturesService, "capturesControllerLikeV1")
      .mockResolvedValue({ likesCount: 1, isLikedByViewer: true } as never);

    sessionStore.set("viewer-1");
    renderFeed(<FeedPageView layout="web" />);

    const likeButton = await screen.findByRole("button", { name: "Curtir" });
    fireEvent.click(likeButton);

    await waitFor(() =>
      expect(likeButton.getAttribute("aria-pressed")).toBe("true"),
    );
    expect(likeButton.textContent).toContain("1");
    expect(likeSpy).toHaveBeenCalledWith("like-cap");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("hydrates a prefetched feed page from the serialisable options factory", async () => {
    sessionStore.set("viewer-1");
    const spy = vi
      .spyOn(FeedService, "feedControllerGetFeedV1")
      .mockResolvedValue(page([postWithText("post-1", "Post pré-carregado")]));
    const options = feedOptions({
      criteria: "all",
      userId: "viewer-1",
      postId: null,
    });
    expect(JSON.parse(JSON.stringify(options.queryKey))).toEqual(
      getFeedQueryKey({
        criteria: "all",
        userId: "viewer-1",
        postId: null,
      }),
    );
    expect(options.queryKey).not.toContain(undefined);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    await client.prefetchInfiniteQuery(options);

    renderFeed(<FeedPageView layout="web" />, { client });

    expect(await screen.findByText("Post pré-carregado")).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe("FeedLeftRail", () => {
  beforeEach(() => {
    sessionStore.set("viewer-1");
    stubBrowserEnvironment();
    mockBaseServices();
  });

  afterEach(() => {
    sessionStore.set(null);
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("opens the post composer prefilled with a latest capture", async () => {
    const capture = makeCapture({
      id: "mine-1",
      profileUserId: "viewer-1",
      caption: "Minha captura",
    });
    const { CapturesService } = await import("@repo/wrapper/server");
    vi.spyOn(
      CapturesService,
      "capturesControllerFindAllForUserV1",
    ).mockResolvedValue({
      data: [capture],
      nextCursor: null,
      hasNextPage: false,
    } as never);
    const openPost = vi.fn();

    renderFeed(
      <FeedComposerContext.Provider
        value={{
          mode: "closed",
          openPost,
          openCapture: vi.fn(),
          openNodeDash: vi.fn(),
          requestClose: vi.fn(),
          publishCount: 0,
        }}
      >
        <FeedLeftRail onOpenViewer={vi.fn()} />
      </FeedComposerContext.Provider>,
    );

    const button = await screen.findByRole("button", { name: "Postar" });
    fireEvent.click(button);

    expect(openPost).toHaveBeenCalledWith(
      expect.objectContaining({
        capture,
        game: expect.objectContaining({ id: 1, name: "Outer Wilds" }),
      }),
    );
    expect(screen.getByText("Ver todas").getAttribute("href")).toBe(
      "/profile/viewer-1/captures",
    );
  });
});
