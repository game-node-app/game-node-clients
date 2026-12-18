// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ReviewCaptureStatusDto,
  type CaptureResponseDto,
  type ReviewFeedItemDto,
} from "@repo/wrapper/server";
import { ReviewCaptureContent } from "../../../../../packages/ui/src/components/review/captures/ReviewCaptureContent";
import { ContextualReviewItem } from "../../../../../packages/ui/src/components/review/feed/ContextualReviewItem";
import { ReviewFeedItem } from "../../../../../packages/ui/src/components/review/feed/ReviewFeedItem";
import { GameOwnReviewBlock } from "../../../../../packages/ui/src/components/game/info/review/GameOwnReviewBlock";
import {
  getReviewDisplayText,
  getReviewVariant,
  hasReviewMedia,
  reviewHtmlToPlainText,
} from "../../../../../packages/ui/src/components/review/feed/feedModel";
import { hasReviewContent } from "../../../../../packages/ui/src/components/review/util/hasReviewContent";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";

const translations: Record<string, string> = {
  "reviews.feed.actions.continueReading": "Continuar lendo",
  "reviews.feed.actions.like": "Curtir",
  "reviews.feed.actions.comment": "Comentar",
  "actions.showLess": "Mostrar menos",
  "reviews.captures.spoiler": "Spoiler",
  "reviews.captures.revealWeb": "Clique para ver",
  "reviews.captures.revealMobile": "Toque para ver",
  "reviews.captures.processing": "Em processamento…",
  "reviews.captures.processingFailed":
    "Não foi possível processar esta captura",
  "reviews.captures.collapseMore_one": "+1 captura",
  "reviews.captures.collapseMore_other": "+{{count}} capturas",
};

function translate(key: string, options?: Record<string, unknown>): string {
  const count = options?.count;
  const pluralKey =
    typeof count === "number"
      ? `${key}_${count === 1 ? "one" : "other"}`
      : null;
  const template =
    (pluralKey ? translations[pluralKey] : undefined) ??
    translations[key] ??
    key;
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    String(options?.[name] ?? ""),
  );
}

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: translate,
    i18n: { resolvedLanguage: "pt-BR", language: "pt-BR" },
  }),
}));

const viewerState = vi.hoisted(() => ({
  props: null as {
    opened: boolean;
    captures: CaptureResponseDto[];
    initialIndex?: number;
    onClose: () => void;
  } | null,
}));

vi.mock(
  "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerModal",
  () => ({
    CaptureViewerModal: (props: {
      opened: boolean;
      captures: CaptureResponseDto[];
      initialIndex?: number;
      onClose: () => void;
    }) => {
      viewerState.props = props;
      return props.opened
        ? React.createElement(
            "div",
            {
              "data-slot": "mock-capture-viewer",
              "data-initial-index": String(props.initialIndex ?? 0),
              "data-capture-ids": props.captures
                .map((capture) => capture.id)
                .join(","),
            },
            "viewer",
          )
        : null;
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => undefined }),
);

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
}));

vi.mock(
  "../../../../../packages/ui/src/components/statistics/hooks/useItemStatistics",
  () => ({
    useItemStatistics: () => ({
      data: {
        viewsCount: 0,
        likesCount: 0,
        commentsCount: 2,
        isLiked: false,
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
    useUserLike: () => [0, false, vi.fn()],
  }),
);

const translationState = vi.hoisted(() => ({
  content: undefined as string | null | undefined,
  isAvailable: false,
  isShowingTranslation: false,
  sourceLanguage: null as string | null,
  locale: "pt-BR",
  viewKey: "original" as "original" | "translation",
  animate: false,
}));

vi.mock(
  "../../../../../packages/ui/src/components/translation/hooks/useContentTranslation",
  () => ({
    useContentTranslation: () => ({
      content: translationState.content,
      isAvailable: translationState.isAvailable,
      isShowingTranslation: translationState.isShowingTranslation,
      sourceLanguage: translationState.sourceLanguage,
      locale: translationState.locale,
      viewKey: translationState.viewKey,
      animate: translationState.animate,
      toggle: vi.fn(),
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId",
  () => ({
    useOwnCollectionEntryForGameId: () => ({
      data: { id: "entry-1" },
      isPending: false,
      isError: false,
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/game/info/review/editor/GameInfoReviewEditorView",
  () => ({ GameInfoReviewEditorView: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/form/modal/CollectionEntryEditModal",
  () => ({ CollectionEntryEditModal: () => null }),
);

const marker = (ids: string | string[]) =>
  `<div data-review-captures="${Array.isArray(ids) ? ids.join(",") : ids}"></div>`;

function makeCapture(
  id: string,
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id,
    profileUserId: "user-1",
    storageKey: `captures/${id}.png`,
    imageUrl: `https://cdn.test/captures/${id}.png`,
    originalFilename: `${id}.png`,
    originalFormat: "png",
    mimeType: "image/png",
    sizeBytes: 1024,
    width: 1920,
    height: 1080,
    moments: [],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: "public" as CaptureResponseDto["visibility"],
    source: "upload" as CaptureResponseDto["source"],
    likesCount: 0,
    commentsCount: 0,
    savesCount: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 7, name: "Hades", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    ...overrides,
  };
}

function makeItem(
  id: string,
  content: string | null,
  captures: CaptureResponseDto[] = [],
  captureStatuses?: ReviewFeedItemDto["captureStatuses"],
): ReviewFeedItemDto {
  return {
    id,
    content,
    rating: 4,
    gameId: 7,
    profileUserId: "user-1",
    profile: {
      userId: "user-1",
      username: "Luna",
      slug: "luna",
      avatar: null,
    } as unknown as ReviewFeedItemDto["profile"],
    game: {
      id: 7,
      name: "Hades",
      slug: "hades",
      cover: null,
    },
    authorContext: null,
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
    statisticsTargetId: null,
    statistics: {
      viewsCount: 0,
      likesCount: 0,
      commentsCount: 2,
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
    captures,
    captureStatuses,
  };
}

const PresenterLink = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

function TestModal(props: ModalComponentProps) {
  if (!props.opened) return null;
  return <div data-slot="test-modal">{props.children}</div>;
}

function createWrapper(
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  }),
) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <MantineProvider>
        <QueryClientProvider client={client}>
          <UIProvider
            presenters={{ Link: PresenterLink, Modal: TestModal }}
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

function tileFor(container: HTMLElement, id: string) {
  return container.querySelector<HTMLElement>(
    `[data-slot="review-capture-tile"][data-capture-id="${id}"]`,
  );
}

function getCaptureButton(tile: HTMLElement) {
  return tile.querySelector<HTMLButtonElement>("button");
}

beforeEach(() => {
  viewerState.props = null;
  translationState.content = undefined;
  translationState.isAvailable = false;
  translationState.isShowingTranslation = false;
  translationState.viewKey = "original";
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
});

afterEach(() => {
  cleanup();
  viewerState.props = null;
  translationState.content = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("review capture reader", () => {
  it("renders collapsed leading text + first capture preview with overlay and expands to all segments", () => {
    const captures = [makeCapture("c1"), makeCapture("c2"), makeCapture("c3")];
    const content = `<p>Primeiro parágrafo.</p>${marker(
      "c1,c2",
    )}<p>Meio do texto.</p>${marker("c3")}<p>Fim do texto.</p>`;

    const view = render(
      <ReviewCaptureContent
        content={content}
        captures={captures}
        layout="web"
      />,
      { wrapper: createWrapper() },
    );

    const body = view.container.querySelector<HTMLElement>(
      '[data-slot="review-capture-body"]',
    );
    expect(body).not.toBeNull();
    expect(body?.textContent).toContain("Primeiro parágrafo.");
    expect(body?.textContent).not.toContain("Meio do texto.");
    expect(body?.textContent).not.toContain("Fim do texto.");
    expect(
      view.container.querySelectorAll('[data-slot="review-capture-tile"]'),
    ).toHaveLength(1);
    expect(tileFor(view.container, "c1")).not.toBeNull();
    expect(view.container.textContent).toContain("+2 capturas");
    expect(
      view.container.querySelector('[data-slot="review-capture-more"]'),
    ).not.toBeNull();

    fireEvent.click(view.getByRole("button", { name: "Continuar lendo" }));

    expect(view.container.textContent).toContain("Meio do texto.");
    expect(view.container.textContent).toContain("Fim do texto.");
    expect(
      view.container.querySelectorAll('[data-slot="review-capture-tile"]'),
    ).toHaveLength(3);
    expect(
      view.container.querySelectorAll('[data-slot="review-capture-block"]'),
    ).toHaveLength(2);
    expect(
      view.container.querySelector('[data-slot="review-capture-more"]'),
    ).toBeNull();
    expect(view.container.textContent).not.toContain("+2 capturas");
    const blocks = Array.from(
      view.container.querySelectorAll<HTMLElement>(
        '[data-slot="review-capture-block"]',
      ),
    );
    expect(blocks.map((block) => block.getAttribute("data-count"))).toEqual([
      "2",
      "1",
    ]);

    fireEvent.click(view.getByRole("button", { name: "Mostrar menos" }));
    expect(view.container.textContent).toContain("Primeiro parágrafo.");
    expect(view.container.textContent).not.toContain("Meio do texto.");
    expect(
      view.container.querySelectorAll('[data-slot="review-capture-tile"]'),
    ).toHaveLength(1);
    expect(
      view.container.querySelector('[data-slot="review-capture-more"]')
        ?.textContent,
    ).toBe("+2 capturas");
    expect(view.getByRole("button", { name: "Continuar lendo" })).toBeTruthy();
    expect(
      view.container.querySelector('[data-slot="mock-capture-viewer"]'),
    ).toBeNull();
  });

  it("renders capture-only content without an empty text wrapper and singular/zero overlays", () => {
    const captures = [makeCapture("c1"), makeCapture("c2")];
    const view = render(
      <ReviewCaptureContent
        content={marker("c1,c2")}
        captures={captures}
        layout="mobile"
      />,
      { wrapper: createWrapper() },
    );

    expect(view.container.querySelector(".ProseMirror")).toBeNull();
    expect(tileFor(view.container, "c1")).not.toBeNull();
    expect(view.container.textContent).toContain("+1 captura");
    expect(view.getByRole("button", { name: "Continuar lendo" })).toBeTruthy();

    fireEvent.click(view.getByRole("button", { name: "Continuar lendo" }));
    const block = view.container.querySelector<HTMLElement>(
      '[data-slot="review-capture-block"]',
    );
    expect(block?.getAttribute("data-count")).toBe("2");
    expect(block?.getAttribute("data-layout")).toBe("mobile");
    expect(
      view.container.querySelectorAll('[data-slot="review-capture-tile"]'),
    ).toHaveLength(2);
    expect(view.container.querySelector(".ProseMirror")).toBeNull();

    fireEvent.click(view.getByRole("button", { name: "Mostrar menos" }));
    expect(
      view.container.querySelector('[data-slot="review-capture-more"]')
        ?.textContent,
    ).toBe("+1 captura");
  });

  it("omits all deleted capture blocks, reflows remaining captures and avoids blank bodies", () => {
    const captures = [makeCapture("c1"), makeCapture("c3")];
    const content = `<p>Antes</p>${marker("c1,c2,c3")}<p>Depois</p>`;

    const view = render(
      <ReviewCaptureContent
        content={content}
        captures={captures}
        layout="web"
      />,
    );
    expect(view.container.textContent).toContain("+1 captura");
    expect(tileFor(view.container, "c1")).not.toBeNull();

    fireEvent.click(view.getByRole("button", { name: "Continuar lendo" }));
    const blocks = Array.from(
      view.container.querySelectorAll<HTMLElement>(
        '[data-slot="review-capture-block"]',
      ),
    );
    expect(blocks).toHaveLength(1);
    expect(blocks[0].getAttribute("data-count")).toBe("2");
    expect(
      Array.from(
        blocks[0].querySelectorAll('[data-slot="review-capture-tile"]'),
      ).map((tile) => tile.getAttribute("data-capture-id")),
    ).toEqual(["c1", "c3"]);
    expect(view.container.textContent).toContain("Antes");
    expect(view.container.textContent).toContain("Depois");
    expect(view.container.textContent).not.toContain("c2");

    cleanup();
    const reflowToOne = render(
      <ReviewCaptureContent
        content={`${marker("c1,c2,c3")}<p>Depois</p>`}
        captures={[makeCapture("c1")]}
        layout="web"
      />,
    );
    expect(reflowToOne.container.textContent).not.toContain("captura");
    fireEvent.click(
      reflowToOne.getByRole("button", { name: "Continuar lendo" }),
    );
    const oneBlock = reflowToOne.container.querySelector<HTMLElement>(
      '[data-slot="review-capture-block"]',
    );
    expect(oneBlock?.getAttribute("data-count")).toBe("1");
    expect(
      reflowToOne.container.querySelectorAll(
        '[data-slot="review-capture-tile"]',
      ),
    ).toHaveLength(1);

    cleanup();
    const allDeletedWithText = render(
      <ReviewCaptureContent
        content={`<p>Antes</p>${marker("missing")}<p>Depois</p>`}
        captures={[]}
        layout="web"
      />,
    );
    expect(allDeletedWithText.container.textContent).toContain("Antes");
    expect(allDeletedWithText.container.textContent).toContain("Depois");
    expect(
      allDeletedWithText.container.querySelector(
        '[data-slot="review-capture-block"]',
      ),
    ).toBeNull();
    expect(
      allDeletedWithText.container.querySelector(
        '[data-slot="review-capture-tile"]',
      ),
    ).toBeNull();

    cleanup();
    const allDeletedOnly = render(
      <ReviewCaptureContent
        content={marker("missing")}
        captures={[]}
        layout="web"
      />,
    );
    expect(allDeletedOnly.container.innerHTML).toBe("");
  });

  it("renders processing and failed capture statuses in place alongside ready captures", () => {
    const captures = [makeCapture("c1")];
    const captureStatuses = [
      {
        id: "proc",
        processingStatus: ReviewCaptureStatusDto.processingStatus.PROCESSING,
      },
      {
        id: "fail",
        processingStatus: ReviewCaptureStatusDto.processingStatus.FAILED,
      },
    ];
    const content = `<p>Antes</p>${marker(
      "c1,proc",
    )}<p>Meio</p>${marker("fail")}<p>Fim</p>`;

    const view = render(
      <ReviewCaptureContent
        content={content}
        captures={captures}
        captureStatuses={captureStatuses}
        layout="web"
      />,
      { wrapper: createWrapper() },
    );

    expect(tileFor(view.container, "c1")).not.toBeNull();
    expect(view.container.textContent).toContain("+2 capturas");

    fireEvent.click(view.getByRole("button", { name: "Continuar lendo" }));

    const blocks = Array.from(
      view.container.querySelectorAll<HTMLElement>(
        '[data-slot="review-capture-block"]',
      ),
    );
    expect(blocks).toHaveLength(2);
    expect(blocks[0].getAttribute("data-count")).toBe("2");

    const firstBlockChildren = Array.from(blocks[0].children).map((child) => ({
      slot: child.getAttribute("data-slot"),
      status: child.getAttribute("data-status"),
      captureId: child.getAttribute("data-capture-id"),
    }));
    expect(firstBlockChildren.some((entry) => entry.captureId === "c1")).toBe(
      true,
    );
    expect(firstBlockChildren).toContainEqual(
      expect.objectContaining({
        slot: "review-capture-status",
        status: "processing",
        captureId: "proc",
      }),
    );
    const processingTile = blocks[0].querySelector<HTMLElement>(
      '[data-slot="review-capture-status"][data-status="processing"]',
    );
    expect(processingTile?.textContent).toContain("Em processamento…");
    expect(processingTile?.getAttribute("role")).toBe("status");

    const failedTile = blocks[1].querySelector<HTMLElement>(
      '[data-slot="review-capture-status"][data-status="failed"]',
    );
    expect(failedTile?.textContent).toContain(
      "Não foi possível processar esta captura",
    );
    expect(failedTile?.getAttribute("role")).toBeNull();
    expect(blocks[1].textContent).not.toContain("Em processamento…");

    fireEvent.click(getCaptureButton(tileFor(view.container, "c1")!)!);
    expect(viewerState.props?.captures.map((capture) => capture.id)).toEqual([
      "c1",
    ]);
  });

  it("propagates captureStatuses through contextual and feed surfaces", () => {
    const item = makeItem(
      "processing-review",
      `${marker("proc")}<p>Depois</p>`,
      [],
      [
        {
          id: "proc",
          processingStatus: ReviewCaptureStatusDto.processingStatus.PROCESSING,
        },
      ],
    );

    const contextual = render(
      <ContextualReviewItem item={item} context="game" layout="web" />,
      { wrapper: createWrapper() },
    );
    const contextualStatus = contextual.container.querySelector<HTMLElement>(
      '[data-slot="review-capture-status"][data-capture-id="proc"]',
    );
    expect(contextualStatus?.getAttribute("data-status")).toBe("processing");
    expect(contextualStatus?.textContent).toContain("Em processamento…");
    cleanup();

    const feed = render(<ReviewFeedItem item={item} layout="web" />, {
      wrapper: createWrapper(),
    });
    expect(
      feed.container.querySelector(
        '[data-slot="review-capture-status"][data-capture-id="proc"]',
      ),
    ).not.toBeNull();
  });

  it("includes capture statuses in the markerless fallback", () => {
    const view = render(
      <ReviewCaptureContent
        content={"<p>Sem marcadores</p>"}
        captures={[]}
        captureStatuses={[
          {
            id: "proc",
            processingStatus:
              ReviewCaptureStatusDto.processingStatus.PROCESSING,
          },
        ]}
        layout="web"
      />,
      { wrapper: createWrapper() },
    );
    expect(view.container.textContent).toContain("Sem marcadores");
    const status = view.container.querySelector<HTMLElement>(
      '[data-slot="review-capture-status"][data-capture-id="proc"]',
    );
    expect(status?.getAttribute("data-status")).toBe("processing");
  });

  it("reveals spoilers per capture in place, persists across expand, and opens viewer with only review captures", () => {
    const caps = [
      makeCapture("c1", { viewerShouldBlur: true, caption: "Primeira" }),
      makeCapture("c2", { caption: "Segunda" }),
      makeCapture("c3", { viewerShouldBlur: true, caption: "Terceira" }),
      makeCapture("c99", { caption: "Não referenciada" }),
    ];
    const content = `${marker("c1,c2")}<p>Texto do meio</p>${marker("c3")}`;

    const view = render(
      <ReviewCaptureContent content={content} captures={caps} layout="web" />,
    );

    const firstTile = tileFor(view.container, "c1")!;
    expect(firstTile.getAttribute("data-spoiler-hidden")).toBe("true");
    expect(firstTile.textContent).toContain("Spoiler");
    expect(firstTile.textContent).toContain("Clique para ver");
    const revealFirst = firstTile.querySelector<HTMLButtonElement>("button")!;
    fireEvent.click(revealFirst);
    expect(
      tileFor(view.container, "c1")?.getAttribute("data-spoiler-hidden"),
    ).toBe("false");
    expect(viewerState.props?.opened).toBe(false);

    fireEvent.click(view.getByRole("button", { name: "Continuar lendo" }));
    expect(
      tileFor(view.container, "c1")?.getAttribute("data-spoiler-hidden"),
    ).toBe("false");
    const thirdTile = tileFor(view.container, "c3")!;
    expect(thirdTile.getAttribute("data-spoiler-hidden")).toBe("true");
    expect(thirdTile.textContent).toContain("Spoiler");
    expect(thirdTile.textContent).toContain("Clique para ver");

    fireEvent.click(thirdTile.querySelector<HTMLButtonElement>("button")!);
    expect(
      tileFor(view.container, "c1")?.getAttribute("data-spoiler-hidden"),
    ).toBe("false");
    expect(
      tileFor(view.container, "c3")?.getAttribute("data-spoiler-hidden"),
    ).toBe("false");
    expect(viewerState.props?.opened).toBe(false);

    const secondTile = tileFor(view.container, "c2")!;
    fireEvent.click(getCaptureButton(secondTile)!);
    expect(viewerState.props?.opened).toBe(true);
    expect(viewerState.props?.captures.map((capture) => capture.id)).toEqual([
      "c1",
      "c2",
      "c3",
    ]);
    expect(viewerState.props?.initialIndex).toBe(1);
    expect(
      view.container.querySelector('[data-slot="mock-capture-viewer"]'),
    ).not.toBeNull();

    act(() => viewerState.props?.onClose());
    expect(viewerState.props?.opened).toBe(false);
    expect(viewerState.props?.captures.map((capture) => capture.id)).toEqual([
      "c1",
      "c2",
      "c3",
    ]);

    fireEvent.click(getCaptureButton(tileFor(view.container, "c3")!)!);
    expect(viewerState.props?.opened).toBe(true);
    expect(viewerState.props?.initialIndex).toBe(2);
  });

  it("uses tap copy for mobile spoilers and reveals only the tapped capture", () => {
    const caps = [
      makeCapture("c1", { viewerShouldBlur: true }),
      makeCapture("c2", { viewerShouldBlur: true }),
    ];
    const view = render(
      <ReviewCaptureContent
        content={marker("c1,c2")}
        captures={caps}
        layout="mobile"
      />,
    );
    const tile = tileFor(view.container, "c1")!;
    expect(tile.textContent).toContain("Toque para ver");
    expect(tile.textContent).not.toContain("Clique para ver");
    expect(tile.textContent).toContain("Spoiler");
    fireEvent.click(tile.querySelector<HTMLButtonElement>("button")!);
    expect(
      tileFor(view.container, "c1")?.getAttribute("data-spoiler-hidden"),
    ).toBe("false");
    fireEvent.click(view.getByRole("button", { name: "Continuar lendo" }));
    expect(
      tileFor(view.container, "c2")?.getAttribute("data-spoiler-hidden"),
    ).toBe("true");
  });

  it("renders capture-only reviews in context, feed and own surfaces", () => {
    const capture = makeCapture("c1");
    const captureOnlyItem = makeItem("review-capture-only", marker("c1"), [
      capture,
    ]);

    const contextual = render(
      <ContextualReviewItem
        item={captureOnlyItem}
        context="game"
        layout="web"
      />,
      { wrapper: createWrapper() },
    );
    const contextualArticle = contextual.container.querySelector(
      '[data-slot="contextual-review-item"]',
    );
    expect(contextualArticle?.getAttribute("data-has-content")).toBe("true");
    const contextualBody = contextual.container.querySelector(
      '[data-slot="contextual-review-body"]',
    );
    expect(contextualBody).not.toBeNull();
    expect(tileFor(contextual.container, "c1")).not.toBeNull();
    cleanup();

    const profile = render(
      <ContextualReviewItem
        item={makeItem(
          "review-profile-captures",
          `<p>Texto curto</p>${marker("c1")}`,
          [capture],
        )}
        context="profile"
        layout="mobile"
      />,
      { wrapper: createWrapper() },
    );
    expect(tileFor(profile.container, "c1")).not.toBeNull();
    cleanup();

    const feedItem = makeItem("review-feed-captures", marker("c1,c2"), [
      capture,
      makeCapture("c2"),
    ]);
    const feed = render(<ReviewFeedItem item={feedItem} layout="web" />, {
      wrapper: createWrapper(),
    });
    expect(
      feed.container.querySelector('[data-slot="review-feed-body"]'),
    ).not.toBeNull();
    expect(
      feed.container.querySelector('[data-slot="review-feed-score-group"]'),
    ).toBeNull();
    expect(tileFor(feed.container, "c1")).not.toBeNull();
    expect(feed.container.textContent).toContain("+1 captura");
    fireEvent.click(feed.getByRole("button", { name: "Continuar lendo" }));
    expect(
      feed.container.querySelectorAll('[data-slot="review-capture-tile"]'),
    ).toHaveLength(2);
    expect(feed.getByRole("button", { name: "Mostrar menos" })).toBeTruthy();
    cleanup();

    const own = render(
      <GameOwnReviewBlock
        gameId={7}
        gameName="Hades"
        ownReview={captureOnlyItem}
        layout="web"
      />,
      { wrapper: createWrapper() },
    );
    const ownBody = own.container.querySelector(
      '[data-slot="game-own-review-text"]',
    );
    expect(ownBody).not.toBeNull();
    expect(tileFor(own.container, "c1")).not.toBeNull();
  });

  it("keeps text-only reviews unchanged and classifies capture markers as text content", () => {
    expect(getReviewVariant({ content: null })).toBe("scoreOnly");
    expect(getReviewVariant({ content: "<p>   </p>" })).toBe("scoreOnly");
    expect(getReviewVariant({ content: "<p>Curto e direto.</p>" })).toBe(
      "phrase",
    );
    expect(getReviewVariant({ content: `${marker("c1")}` })).toBe("text");
    expect(getReviewVariant({ content: `<p>Curto</p>${marker("c1")}` })).toBe(
      "text",
    );
    expect(
      getReviewVariant({
        content: `<p>Curto</p>`,
        captures: [makeCapture("c1")],
      }),
    ).toBe("text");
    expect(hasReviewMedia(marker("c1"))).toBe(true);
    expect(hasReviewContent(marker("c1"))).toBe(true);
    expect(hasReviewContent(`<p><img src="x"/></p>`)).toBe(true);
    expect(hasReviewContent("<p>   </p>")).toBe(false);
    expect(reviewHtmlToPlainText(`<p>Oi</p>${marker("c1")}`)).toBe("Oi");
    expect(getReviewDisplayText(`${marker("c1")}`)).toBe("");

    const textOnly = render(
      <ContextualReviewItem
        item={makeItem("text-only", "<p>Só texto, sem capturas.</p>")}
        context="game"
        layout="web"
      />,
      { wrapper: createWrapper() },
    );
    expect(
      textOnly.container.querySelector('[data-slot="contextual-review-body"]')
        ?.textContent,
    ).toContain("Só texto, sem capturas.");
    expect(
      textOnly.container.querySelector('[data-slot="review-capture-tile"]'),
    ).toBeNull();

    const allDeletedContextual = render(
      <ContextualReviewItem
        item={makeItem("deleted-captures", marker("missing"), [])}
        context="game"
        layout="web"
      />,
      { wrapper: createWrapper() },
    );
    expect(
      allDeletedContextual.container.querySelector(
        '[data-slot="contextual-review-body"]',
      ),
    ).toBeNull();
  });

  it("keeps media-only contextual reviews without a body", () => {
    const mediaOnly = render(
      <ContextualReviewItem
        item={makeItem(
          "media-only",
          '<p><img src="https://example.com/a.png"></p>',
        )}
        context="game"
        layout="web"
      />,
      { wrapper: createWrapper() },
    );
    expect(
      mediaOnly.container
        .querySelector('[data-slot="contextual-review-item"]')
        ?.getAttribute("data-has-content"),
    ).toBe("false");
    expect(
      mediaOnly.container.querySelector('[data-slot="contextual-review-body"]'),
    ).toBeNull();
  });

  it("renders translated display HTML while preserving capture markers", () => {
    translationState.content = `<p>Texto traduzido</p>${marker("c1")}<p>Fim traduzido</p>`;
    translationState.isAvailable = true;
    translationState.isShowingTranslation = true;
    translationState.viewKey = "translation";

    const view = render(
      <ContextualReviewItem
        item={makeItem(
          "translated-captures",
          `<p>Original</p>${marker("c1")}<p>Fim original</p>`,
          [makeCapture("c1")],
        )}
        context="game"
        layout="web"
      />,
      { wrapper: createWrapper() },
    );

    const translatedBody = view.container.querySelector(
      '[data-slot="contextual-review-body"]',
    );
    expect(translatedBody?.textContent).toContain("Texto traduzido");
    expect(translatedBody?.textContent).not.toContain("Original");
    expect(tileFor(view.container, "c1")).not.toBeNull();
    fireEvent.click(view.getByRole("button", { name: "Continuar lendo" }));
    expect(view.container.textContent).toContain("Fim traduzido");
  });
});


describe("review feed item role badge", () => {
  it("shows a staff role badge outside the author link and hides it for plain users", async () => {
    const staffClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    staffClient.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["editor"],
    });
    const staffItem = makeItem("role-feed", "<p>Bom demais</p>");
    const staffView = render(
      <ReviewFeedItem item={staffItem} layout="web" />,
      { wrapper: createWrapper(staffClient) },
    );
    await waitFor(() =>
      expect(
        staffView.getByTestId("user-role-badge").getAttribute("data-role"),
      ).toBe("editor"),
    );
    const badge = staffView.getByTestId("user-role-badge");
    const authorLink = staffView.container.querySelector(
      'a[href="/profile/user-1"]',
    );
    expect(authorLink?.contains(badge)).toBe(false);
    cleanup();

    const plainClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    plainClient.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["user"],
    });
    const plainItem = makeItem("role-feed-user", "<p>Bom demais</p>");
    const plainView = render(
      <ReviewFeedItem item={plainItem} layout="web" />,
      { wrapper: createWrapper(plainClient) },
    );
    expect(plainView.container.textContent).toContain("Luna");
    expect(plainView.queryByTestId("user-role-badge")).toBeNull();
  });

  it("shows the staff role badge on score-only feed cards outside the author link", async () => {
    const staffClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    staffClient.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["admin"],
    });
    const staffView = render(
      <ReviewFeedItem item={makeItem("role-score-only", null)} layout="web" />,
      { wrapper: createWrapper(staffClient) },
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

    const plainClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    plainClient.setQueryData(["userProfile", "user-1", null], {
      userId: "user-1",
      username: "Luna",
      roles: ["user"],
    });
    const plainView = render(
      <ReviewFeedItem
        item={makeItem("role-score-only-user", null)}
        layout="web"
      />,
      { wrapper: createWrapper(plainClient) },
    );
    await waitFor(() =>
      expect(plainView.container.textContent).toContain("Luna"),
    );
    expect(plainView.queryByTestId("user-role-badge")).toBeNull();
  });
});
