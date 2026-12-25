// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CapturesService,
  CommentService,
  StatisticsService,
  type FeedItemDto,
} from "@repo/wrapper/server";
import { PostCaptureMosaic } from "../../../../../packages/ui/src/components/feed/cards/PostCaptureMosaic";
import { PostFeedCard } from "../../../../../packages/ui/src/components/feed/cards/PostFeedCard";
import { CaptureFeedCard } from "../../../../../packages/ui/src/components/captures/feed/CaptureFeedCard";
import {
  IMAGE_URL,
  makeCapture,
  makeGroup,
  makePost,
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
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
});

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

const redirectToAuth = vi.hoisted(() => vi.fn());
vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useRedirectToAuth",
  () => ({ useRedirectToAuth: () => redirectToAuth }),
);

let textOverflows = true;

describe("PostCaptureMosaic", () => {
  beforeEach(() => {
    stubBrowserEnvironment();
    mockBaseServices();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function makeCaptures(count: number) {
    return Array.from({ length: count }, (_, index) =>
      makeCapture({
        id: `cap-${index + 1}`,
        caption: `Captura ${index + 1}`,
        width: 1920,
        height: 1080,
      }),
    );
  }

  it.each([
    [1, 1, 0],
    [2, 2, 0],
    [3, 3, 0],
    [4, 4, 0],
    [5, 4, 2],
    [10, 4, 7],
  ])(
    "renders %i captures as %i tiles with +%i extra",
    (total, tileCount, hiddenCount) => {
      const onOpen = vi.fn();
      renderFeed(
        <PostCaptureMosaic
          captures={makeCaptures(total)}
          layout="web"
          onOpen={onOpen}
        />,
      );

      const tiles = screen.getAllByRole("button");
      expect(tiles).toHaveLength(tileCount);

      for (let index = 0; index < Math.min(3, total); index += 1) {
        expect(
          screen.getByRole("button", {
            name: `Abrir captura ${index + 1} de ${total}`,
          }),
        ).toBeTruthy();
      }
      if (total > 4) {
        expect(screen.getByText(`+${hiddenCount}`)).toBeTruthy();
        expect(
          screen.getByRole("button", {
            name: `Abrir mais ${hiddenCount} capturas`,
          }),
        ).toBeTruthy();
      } else {
        expect(screen.queryByText(/^\+\d+$/)).toBeNull();
      }

      fireEvent.click(tiles[tiles.length - 1]!);
      expect(onOpen).toHaveBeenCalledWith(tileCount - 1);
    },
  );

  it("reveals a spoiler tile first and opens the viewer on the second tap", () => {
    const captures = [
      makeCapture({
        id: "spoiler-1",
        caption: "Cena secreta",
        viewerShouldBlur: true,
        isSpoiler: true,
        spoilerThresholdMinutes: 1200,
        viewerPlaytimeMinutes: 720,
      }),
      makeCapture({ id: "normal-2", caption: "Cena normal" }),
    ];
    const onOpen = vi.fn();

    renderFeed(
      <PostCaptureMosaic captures={captures} layout="web" onOpen={onOpen} />,
    );

    expect(screen.getByText("Spoiler de Outer Wilds")).toBeTruthy();
    expect(
      screen.getByText("Após 20h · você tem 12h"),
    ).toBeTruthy();
    expect(screen.getByText("Revelar")).toBeTruthy();
    expect(document.querySelector('img[alt="Cena secreta"]')).toBeNull();

    // Veiled, the button says what the tap does: reveal, not open.
    const firstTile = screen.getByRole("button", {
      name: /Spoiler de Outer Wilds.*Revelar/,
    });
    fireEvent.click(firstTile);
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.getByAltText("Cena secreta")).toBeTruthy();
    expect(firstTile.getAttribute("aria-label")).toBe("Abrir captura 1 de 2");

    fireEvent.click(firstTile);
    expect(onOpen).toHaveBeenCalledWith(0);
  });

  it("shows the two-line veil without playtime data", () => {
    renderFeed(
      <PostCaptureMosaic
        captures={[
          makeCapture({
            id: "spoiler-no-hours",
            caption: "Cena secreta",
            viewerShouldBlur: true,
            isSpoiler: true,
          }),
        ]}
        layout="web"
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText("Spoiler de Outer Wilds")).toBeTruthy();
    expect(screen.getByText("Revelar")).toBeTruthy();
  });

  it("keeps a tall single image edge to edge, capped at 4:5", () => {
    const { container } = renderFeed(
      <PostCaptureMosaic
        captures={[
          makeCapture({
            id: "tall-single",
            caption: "Cena alta",
            width: 900,
            height: 1600,
          }),
        ]}
        layout="web"
        onOpen={vi.fn()}
      />,
    );

    const mosaic = container.querySelector(
      '[data-slot="post-capture-mosaic"]',
    ) as HTMLElement;
    expect(parseFloat(mosaic.style.aspectRatio)).toBeCloseTo(0.8, 4);
    expect(mosaic.style.maxWidth).toBe("");
    const image = screen.getByAltText("Cena alta");
    expect(image.className).toContain("object-cover");
  });

  it("uses 16/13/13 veil type on a single large image and a compact scale in small tiles", () => {
    const renderVeil = (count: 1 | 2) =>
      renderFeed(
        <PostCaptureMosaic
          captures={Array.from({ length: count }, (_, index) =>
            makeCapture({
              id: `veil-${count}-${index}`,
              caption: `Cena ${index}`,
              viewerShouldBlur: true,
              isSpoiler: true,
            }),
          )}
          layout="web"
          onOpen={vi.fn()}
        />,
      );

    renderVeil(1);
    const singleTitle = screen.getByText("Spoiler de Outer Wilds");
    expect(singleTitle.className).toContain("text-base");
    expect(singleTitle.className).toContain("font-semibold");
    expect(screen.getByText("Revelar").className).toContain(
      "text-[13px]",
    );
    cleanup();

    renderVeil(2);
    const multiTitle = screen.getAllByText("Spoiler de Outer Wilds")[0]!;
    expect(multiTitle.className).toContain("text-[13px]");
    expect(multiTitle.className).not.toContain("text-base");
    expect(
      screen.getAllByText("Revelar")[0]!.className,
    ).toContain("text-xs");
  });
});

describe("CaptureFeedCard", () => {
  beforeEach(() => {
    sessionStore.set(null);
    stubBrowserEnvironment();
    mockBaseServices();
  });

  afterEach(() => {
    sessionStore.set(null);
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function threeCaptures() {
    return [
      makeCapture({ id: "a", caption: "Primeira" }),
      makeCapture({ id: "b", caption: "Segunda" }),
      makeCapture({ id: "c", caption: "Terceira" }),
    ];
  }

  it("shows desktop arrows only when they can move, and supports keyboard arrows", () => {
    const onOpenViewer = vi.fn();
    const { container } = renderFeed(
      <CaptureFeedCard
        group={makeGroup(threeCaptures())}
        layout="web"
        onOpenViewer={onOpenViewer}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Captura anterior" }),
    ).toBeNull();
    const next = screen.getByRole("button", { name: "Próxima captura" });
    fireEvent.click(next);
    expect(screen.getByText("2/3")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Captura anterior" }),
    ).toBeTruthy();

    const media = container.querySelector(
      '[data-slot="capture-media"]',
    ) as HTMLElement;
    fireEvent.keyDown(media, { key: "ArrowRight" });
    expect(screen.getByText("3/3")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Próxima captura" }),
    ).toBeNull();

    fireEvent.keyDown(media, { key: "ArrowLeft" });
    expect(screen.getByText("2/3")).toBeTruthy();
  });

  it.each(["web", "mobile"] as const)(
    "opens the viewer with one tap on the photo (%s)",
    (layout) => {
      const onOpenViewer = vi.fn();
      const captures = threeCaptures();
      renderFeed(
        <CaptureFeedCard
          group={makeGroup(captures)}
          layout={layout}
          onOpenViewer={onOpenViewer}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Primeira" }));

      expect(onOpenViewer).toHaveBeenCalledTimes(1);
      expect(onOpenViewer).toHaveBeenCalledWith(
        captures,
        0,
        expect.any(String),
      );
    },
  );

  it("sends a signed-out like or save to login instead of the server", () => {
    const like = vi.spyOn(CapturesService, "capturesControllerLikeV1");
    const save = vi.spyOn(CapturesService, "capturesControllerSaveV1");
    renderFeed(
      <CaptureFeedCard
        group={makeGroup([makeCapture()])}
        layout="mobile"
        onOpenViewer={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Curtir" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar captura" }));

    expect(redirectToAuth).toHaveBeenCalledTimes(2);
    expect(like).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it("does not render carousel arrows on mobile", () => {
    renderFeed(
      <CaptureFeedCard
        group={makeGroup(threeCaptures())}
        layout="mobile"
        onOpenViewer={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Próxima captura" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Captura anterior" }),
    ).toBeNull();
  });

  it("clamps the media ratio between 4:5 and 2.4 and never crops portrait images", () => {
    const wide = makeCapture({
      id: "wide",
      width: 4000,
      height: 1000,
      caption: "Larga",
    });
    const first = renderFeed(
      <CaptureFeedCard
        group={makeGroup([wide])}
        layout="web"
        onOpenViewer={vi.fn()}
      />,
    );
    const wideMedia = first.container.querySelector(
      '[data-slot="capture-media"]',
    ) as HTMLElement;
    expect(parseFloat(wideMedia.style.aspectRatio)).toBeCloseTo(2.4, 2);
    cleanup();

    const tall = makeCapture({
      id: "tall",
      width: 1000,
      height: 4000,
      caption: "Alta",
    });
    const second = renderFeed(
      <CaptureFeedCard
        group={makeGroup([tall])}
        layout="web"
        onOpenViewer={vi.fn()}
      />,
    );
    const tallMedia = second.container.querySelector(
      '[data-slot="capture-media"]',
    ) as HTMLElement;
    expect(parseFloat(tallMedia.style.aspectRatio)).toBeCloseTo(0.8, 2);
    const img = second.getByAltText("Alta");
    expect(img.className).toContain("object-cover");
    expect(img.getAttribute("src")).toBe(IMAGE_URL);
  });

  it("shows the three-line spoiler veil with hours and reveal copy", () => {
    renderFeed(
      <CaptureFeedCard
        group={makeGroup([
          makeCapture({
            id: "spoiler-hours",
            caption: "Cena secreta",
            viewerShouldBlur: true,
            isSpoiler: true,
            spoilerThresholdMinutes: 1200,
            viewerPlaytimeMinutes: 720,
          }),
        ])}
        layout="mobile"
        onOpenViewer={vi.fn()}
      />,
    );

    expect(screen.getByText("Spoiler de Outer Wilds")).toBeTruthy();
    expect(
      screen.getByText("Após 20h · você tem 12h"),
    ).toBeTruthy();
    expect(screen.getByText("Revelar")).toBeTruthy();
  });

  it("shows the two-line spoiler veil without hours", () => {
    renderFeed(
      <CaptureFeedCard
        group={makeGroup([
          makeCapture({
            id: "spoiler-no-hours-card",
            caption: "Cena secreta",
            viewerShouldBlur: true,
            isSpoiler: true,
          }),
        ])}
        layout="mobile"
        onOpenViewer={vi.fn()}
      />,
    );

    expect(screen.getByText("Spoiler de Outer Wilds")).toBeTruthy();
    expect(screen.getByText("Revelar")).toBeTruthy();
  });

  it("resizes the carousel box to the ratio of the active capture", () => {
    const first = makeCapture({
      id: "landscape",
      caption: "Paisagem",
      width: 1920,
      height: 1080,
    });
    const second = makeCapture({
      id: "portrait",
      caption: "Retrato",
      width: 1000,
      height: 1600,
    });
    const { container } = renderFeed(
      <CaptureFeedCard
        group={makeGroup([first, second])}
        layout="web"
        onOpenViewer={vi.fn()}
      />,
    );

    const media = () =>
      container.querySelector('[data-slot="capture-media"]') as HTMLElement;
    expect(parseFloat(media().style.aspectRatio)).toBeCloseTo(1920 / 1080, 3);
    expect(media().style.maxWidth).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Próxima captura" }));

    // Portrait media keeps the 4:5 capture-card minimum, at full width.
    expect(parseFloat(media().style.aspectRatio)).toBeCloseTo(0.8, 3);
    expect(media().style.maxWidth).toBe("");
  });

  it("shows the relative date for 7-30 days without collapsing to zero months", () => {
    const createdAt = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    renderFeed(
      <CaptureFeedCard
        group={makeGroup([makeCapture({ caption: "Antiga" })], { createdAt })}
        layout="web"
        onOpenViewer={vi.fn()}
      />,
    );

    expect(screen.getByText(/10 dias/)).toBeTruthy();
    expect(screen.queryByText(/0 meses/)).toBeNull();
  });
});

describe("PostFeedCard", () => {
  beforeEach(() => {
    sessionStore.set("viewer-1");
    stubBrowserEnvironment();
    mockBaseServices();
    textOverflows = true;
    vi.spyOn(StatisticsService, "statisticsControllerFindBatchSummaryV1").mockResolvedValue({
      items: [],
      asOf: new Date().toISOString(),
      projectionLagSeconds: 0,
      hasFailedEvents: false,
      historyComplete: true,
      completeSince: null,
    } as never);
    vi.spyOn(CommentService, "commentControllerFindAllV1").mockResolvedValue({
      data: [],
      pagination: { totalItems: 0, totalPages: 0, hasNextPage: false },
    } as never);
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get() {
        if (this.getAttribute?.("data-slot") !== "post-text") return 0;
        return textOverflows ? 220 : 40;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return this.getAttribute?.("data-slot") === "post-text" ? 88 : 0;
      },
    });
  });

  afterEach(() => {
    sessionStore.set(null);
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows 'Ler mais' only when the text overflows, recalculates on resize and expands in place", async () => {
    const post = makePost({
      id: "post-text",
      content: "<p>Um texto comprido</p>",
    });
    const { container } = renderFeed(<PostFeedCard post={post} layout="web" />);

    fireEvent.click(await screen.findByRole("button", { name: "Ler mais" }));

    const text = container.querySelector(
      '[data-slot="post-text"]',
    ) as HTMLElement;
    expect(text.style.maxHeight).toBe("");
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Mostrar menos" }));
    expect(text.style.maxHeight).not.toBe("");
    cleanup();

    textOverflows = false;
    renderFeed(<PostFeedCard post={post} layout="web" />);
    expect(screen.queryByRole("button", { name: "Ler mais" })).toBeNull();

    textOverflows = true;
    fireEvent(window, new Event("resize"));
    expect(
      await screen.findByRole("button", { name: "Ler mais" }),
    ).toBeTruthy();
  });

  it("expands a few comments under the post and loads more on demand", async () => {
    const findComments = vi
      .spyOn(CommentService, "commentControllerFindAllCursorV1")
      .mockResolvedValue({
        data: [],
        hasNextPage: true,
        nextCursor: "next",
        totalItems: 5,
      } as never);
    const post = makePost({ id: "post-comments" });
    const { container } = renderFeed(<PostFeedCard post={post} layout="web" />);
    expect(findComments).not.toHaveBeenCalled();

    const toggle = screen.getByRole("button", { name: "Ver comentários" });
    fireEvent.click(toggle);

    fireEvent.click(await screen.findByRole("button", { name: "Ver mais" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(findComments).toHaveBeenCalledTimes(2));
    expect(findComments.mock.calls[1]).toEqual([
      "post-comments",
      "post",
      "next",
      3,
    ]);

    fireEvent.click(toggle);
    // It stays mounted while the collapse animates.
    await waitFor(() => {
      const panel = container.querySelector('[data-slot="post-comments"]');
      if (panel?.parentElement) {
        // jsdom has no TransitionEvent, so the property is set by hand.
        const end = new Event("transitionend", { bubbles: true });
        Object.defineProperty(end, "propertyName", { value: "height" });
        fireEvent(panel.parentElement, end);
      }
      expect(
        container.querySelector('[data-slot="post-comments"]'),
      ).toBeNull();
    });
  });

  it("likes the post itself, never a capture inside it, and updates the feed cache", async () => {
    sessionStore.set("viewer-1");
    const post = makePost({
      id: "post-like",
      content: "<p>Gostei</p>",
      likesCount: 2,
      isLiked: false,
      captures: [makeCapture({ id: "cap-in-post" })],
    });
    const addLike = vi
      .spyOn(StatisticsService, "statisticsControllerAddLikeV1")
      .mockResolvedValue({ isLiked: true, likesCount: 3 } as never);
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
    const captureLike = vi.spyOn(CapturesService, "capturesControllerLikeV1");

    const client = new (await import("@tanstack/react-query")).QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const feedItem: FeedItemDto = {
      type: "post" as FeedItemDto.type,
      id: `post-${post.id}`,
      createdAt: post.createdAt,
      post,
      captureGroup: null,
    };
    client.setQueryData(["feed", "all", "viewer-1", null], {
      pages: [{ data: [feedItem], nextCursor: null, hasNextPage: false }],
      pageParams: [null],
    });
    // Another viewer's cache entry must never be patched with this viewer's likes.
    const anonymousFeedItem: FeedItemDto = {
      ...feedItem,
      post: { ...post, isLiked: false, likesCount: 2 },
    };
    client.setQueryData(["feed", "all", null, null], {
      pages: [
        { data: [anonymousFeedItem], nextCursor: null, hasNextPage: false },
      ],
      pageParams: [null],
    });

    renderFeed(<PostFeedCard post={post} layout="web" />, { client });

    const likeButton = await screen.findByRole("button", { name: "Curtir" });
    expect(likeButton.getAttribute("aria-pressed")).toBe("false");
    expect(likeButton.textContent).toContain("2");
    // The feed already supplies complete POST counters, so the first render
    // does not fetch statistics per card.
    expect(summary).not.toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();

    const statisticsQuery = client
      .getQueryCache()
      .find({ queryKey: ["statistics", "post", post.id, "viewer-1"] });
    expect(statisticsQuery?.observers[0]?.options.staleTime).toBeTypeOf(
      "number",
    );
    expect(statisticsQuery?.observers[0]?.options.staleTime).not.toBe(
      Infinity,
    );
    expect(
      client.getQueryData(["statistics", "post", post.id, "viewer-1"]),
    ).toMatchObject({
      likesCount: 2,
      isLiked: false,
      commentsCount: post.commentsCount,
    });

    fireEvent.click(likeButton);

    await waitFor(() => expect(addLike).toHaveBeenCalled());
    expect(addLike.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ sourceId: post.id, sourceType: "post" }),
    );
    expect(captureLike).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(likeButton.getAttribute("aria-pressed")).toBe("true"),
    );
    expect(likeButton.textContent).toContain("3");

    await waitFor(() => {
      const data = client.getQueryData<{
        pages: Array<{ data: FeedItemDto[] }>;
      }>(["feed", "all", "viewer-1", null]);
      expect(data?.pages[0]?.data[0]?.post?.isLiked).toBe(true);
      expect(data?.pages[0]?.data[0]?.post?.likesCount).toBe(3);
      expect(data?.pages[0]?.data[0]?.post?.commentsCount).toBe(
        post.commentsCount,
      );
    });
    const anonymousData = client.getQueryData<{
      pages: Array<{ data: FeedItemDto[] }>;
    }>(["feed", "all", null, null]);
    expect(anonymousData?.pages[0]?.data[0]?.post?.isLiked).toBe(false);
    expect(anonymousData?.pages[0]?.data[0]?.post?.likesCount).toBe(2);
  });

  it("shares a link to the post in the unified feed", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const post = makePost({
      id: "post-share",
      content: "<p>Compartilhar</p>",
    });

    renderFeed(<PostFeedCard post={post} layout="web" />);

    fireEvent.click(await screen.findByRole("button", { name: "Compartilhar" }));

    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(String(writeText.mock.calls[0]?.[0])).toContain(
      "/explore?postId=post-share",
    );
  });

  it("renders the safe sanitised HTML with embedded images of old posts", async () => {
    const post = makePost({
      id: "post-html",
      content:
        '<p>Texto seguro</p><script>window.__xss = true</script><img src="https://cdn.test/old.png" alt="Imagem antiga">',
    });

    renderFeed(<PostFeedCard post={post} layout="web" />);

    expect(await screen.findByText("Texto seguro")).toBeTruthy();
    const image = document.querySelector('img[alt="Imagem antiga"]');
    expect(image?.getAttribute("src")).toBe("https://cdn.test/old.png");
    expect(document.querySelector("script")).toBeNull();
  });
});
