// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CapturesService,
  ReviewsService,
  CaptureResponseDto,
  type CaptureProcessingStatusResponseDto,
  type CaptureUploadAcceptedDto,
  type PaginatedCapturesResponseDto,
  type Review,
  type UserCapturesSummaryResponseDto,
} from "@repo/wrapper/server";
import { Editor, generateHTML } from "@tiptap/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";
import {
  createDefaultReviewEditorExtensions,
  GameInfoReviewEditorView,
} from "../../../../../packages/ui/src/components/game/info/review/editor/GameInfoReviewEditorView";
import {
  getCaptureInsertionPoint,
  insertCaptureNodesAtCursor,
} from "../../../../../packages/ui/src/components/game/info/review/editor/captures/reviewCaptureDocument";
import { createCaptureBlockNodeJson } from "../../../../../packages/ui/src/components/game/info/review/editor/captures/reviewEditorCaptureModel";

const notificationsShow = vi.hoisted(() => vi.fn());
const uploadState = vi.hoisted(() => ({
  handler: vi.fn() as (vars: {
    file: File;
    gameId?: number;
  }) => Promise<CaptureUploadAcceptedDto>,
}));

vi.mock("@mantine/notifications", () => ({
  notifications: {
    show: notificationsShow,
    hide: vi.fn(),
    update: vi.fn(),
    clean: vi.fn(),
  },
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "user-1" }),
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

vi.mock("../../../../../packages/ui/src/components/game/hooks/useGame", () => ({
  useGame: () => ({
    data: {
      id: 42,
      name: "Dishonored 2",
      cover: { url: "https://cdn.example.com/cover.jpg" },
    },
  }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/guild/view/GuildReviewLengthHint",
  () => ({ GuildReviewLengthHint: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/captures/hooks/useCaptureMutations",
  () => ({
    useUploadCaptureMutation: () => ({
      mutateAsync: (vars: { file: File; gameId?: number }) =>
        uploadState.handler(vars),
      isPending: false,
    }),
  }),
);

function makeCapture(
  id: string,
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id,
    profileUserId: "user-1",
    gameId: 42,
    storageKey: `captures/${id}.webp`,
    imageUrl: `https://cdn.example.com/${id}.webp`,
    originalFormat: "png",
    mimeType: "image/webp",
    sizeBytes: 1000,
    width: 1920,
    height: 1080,
    moments: [],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: CaptureResponseDto.visibility.PUBLIC,
    source: CaptureResponseDto.source.UPLOAD,
    likesCount: 0,
    commentsCount: 0,
    savesCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { gameId: 42, name: "Dishonored 2", count: 10 } as never,
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    caption: `Captura ${id}`,
    ...overrides,
  };
}

const EMPTY_STATUS: CaptureProcessingStatusResponseDto = {
  processing: [],
  failed: [],
  processingCount: 0,
  failedCount: 0,
  maxProcessing: 30,
};

function makeReview(
  content: string,
  captures: CaptureResponseDto[] = [],
  rating = 4,
): Review {
  return {
    id: "review-1",
    content,
    rating,
    gameId: 42,
    game: { id: 42, name: "Dishonored 2" } as never,
    profile: { username: "cassi" } as never,
    captures,
  } as unknown as Review;
}

const state = {
  review: null as Review | null,
  processingStatus: EMPTY_STATUS,
  detailCaptures: {} as Record<string, CaptureResponseDto | undefined>,
  userCaptures: [] as CaptureResponseDto[],
  summary: null as UserCapturesSummaryResponseDto | null,
  mobile: false,
};

function resetState() {
  state.review = null;
  state.processingStatus = EMPTY_STATUS;
  state.detailCaptures = {};
  state.userCaptures = [];
  state.summary = {
    totalCaptures: 0,
    totalGames: 1,
    totalLikes: 0,
    showcaseCount: 0,
    palette: [],
    topMoments: [],
    gamesBreakdown: [{ gameId: 42, name: "Dishonored 2", count: 0 }],
  } as UserCapturesSummaryResponseDto;
  state.mobile = false;
  uploadState.handler = vi.fn(async (vars) => ({
    id: `accepted-${vars.file.name}`,
    processingStatus: "processing" as never,
    sizeBytes: vars.file.size,
  })) as never;
}

function applyContext() {
  setProjectContext({
    client: state.mobile ? "mobile" : "web",
    s3BucketUrl: "https://cdn.example.com",
    serverUrl: "https://api.example.com",
    searchUrl: "https://search.example.com",
  });
}

function mockViewport() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: state.mobile && query.includes("max-width: 47.99em"),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0 },
      mutations: { retry: false },
    },
  });
}

const modalState = {
  calls: [] as ModalComponentProps[],
};

function TestModal(props: ModalComponentProps) {
  modalState.calls.push(props);
  if (!props.opened) return null;
  return (
    <div
      data-slot="test-modal-presenter"
      data-breakpoints={props.breakpoints?.join(",")}
      data-initial-breakpoint={props.initialBreakpoint}
      data-expand-to-scroll={props.expandToScroll ? "true" : "false"}
    >
      {props.children}
    </div>
  );
}

function renderView(
  props: Partial<React.ComponentProps<typeof GameInfoReviewEditorView>> = {},
) {
  const client = createClient();
  const onCancel = props.onCancel ?? vi.fn();
  const onSaved = props.onSaved ?? vi.fn();
  const onReviewSaved = props.onReviewSaved ?? vi.fn();
  const utils = render(
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <QueryClientProvider client={client}>
          <UIProvider
            presenters={{ Modal: TestModal }}
            hooks={{
              useRouter: () => ({
                pathname: "/game/42",
                asPath: "/game/42",
                back: vi.fn(),
                push: vi.fn(async () => {}),
                query: new URLSearchParams(),
              }),
            }}
          >
            <GameInfoReviewEditorView
              gameId={42}
              onCancel={onCancel}
              onSaved={onSaved}
              onReviewSaved={onReviewSaved}
              {...props}
            />
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );

  return { ...utils, client, onCancel, onSaved, onReviewSaved };
}

function editorRoot(container: HTMLElement) {
  return container.querySelector<HTMLElement>(".ProseMirror") as HTMLElement;
}

function captureBlocks(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      '[data-slot="review-editor-capture-block"]',
    ),
  );
}

function captureBlock(container: HTMLElement, id: string) {
  return container.querySelector<HTMLElement>(
    `[data-slot="review-editor-capture-block"][data-capture-ids~="${id}"]`,
  );
}

function editorChildOrder(container: HTMLElement) {
  const root = editorRoot(container);
  return Array.from(root.children).map((element) => {
    const slot = element.getAttribute("data-slot");
    if (slot === "review-editor-capture-block") {
      return `capture:${element.getAttribute("data-capture-ids")}`;
    }
    return `text:${(element.textContent ?? "").trim()}`;
  });
}

function dropFiles(container: HTMLElement, files: File[]) {
  const root = container.querySelector<HTMLElement>(
    '[data-slot="review-editor"]',
  ) as HTMLElement;
  fireEvent.drop(root, {
    dataTransfer: { files, types: ["Files"] },
  });
}

function pendingCaptureBlocks(container: HTMLElement) {
  return captureBlocks(container).filter((block) =>
    block.querySelector('[data-slot="review-editor-capture-pending"]'),
  );
}

function publishButton(container: HTMLElement) {
  return container.querySelector<HTMLButtonElement>(
    '[data-slot="review-editor-publish"]',
  ) as HTMLButtonElement;
}

function createDataTransfer() {
  const data = new Map<string, string>();
  return {
    files: [] as File[],
    types: [] as string[],
    effectAllowed: "",
    dropEffect: "",
    setData: vi.fn((type: string, value: string) => {
      data.set(type, value);
    }),
    getData: vi.fn((type: string) => data.get(type) ?? ""),
    clearData: vi.fn(() => data.clear()),
    setDragImage: vi.fn(),
  };
}

function marker(ids: string | string[]) {
  const value = Array.isArray(ids) ? ids.join(",") : ids;
  return `<div data-review-captures="${value}"></div>`;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  resetState();
  applyContext();
  mockViewport();
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  });
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as never;
  HTMLElement.prototype.scrollIntoView = vi.fn();
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    writable: true,
    value: vi.fn(() => "blob:preview"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
  notificationsShow.mockClear();
  modalState.calls = [];

  vi.spyOn(
    ReviewsService,
    "reviewsControllerFindOneByUserIdAndGameIdV1",
  ).mockImplementation((async () => state.review ?? null) as never);
  vi.spyOn(
    ReviewsService,
    "reviewsControllerCreateOrUpdateV1",
  ).mockResolvedValue(undefined as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetProcessingStatusV1",
  ).mockImplementation((async () => state.processingStatus) as never);
  vi.spyOn(CapturesService, "capturesControllerRemoveV1").mockResolvedValue(
    undefined as never,
  );
  vi.spyOn(
    CapturesService,
    "capturesControllerFindOneByIdV1",
  ).mockImplementation((async (id: string) => {
    const capture = state.detailCaptures[id];
    if (!capture) throw new Error("not found");
    return capture;
  }) as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerFindAllForUserV1",
  ).mockImplementation((async (
    _userId: string,
    gameId?: number,
    _moment?: unknown,
    _albumId?: unknown,
    search?: string,
  ) => {
    const data = state.userCaptures.filter((capture) => {
      if (gameId != null && capture.gameId !== gameId) return false;
      if (
        search &&
        !(capture.caption ?? "").toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
    return {
      data,
      nextCursor: null,
      hasNextPage: false,
    } satisfies PaginatedCapturesResponseDto;
  }) as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetUserSummaryV1",
  ).mockImplementation((async () => state.summary) as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("GameInfoReviewEditor captures", () => {
  it("serializes capture nodes to the exact canonical marker and drops local attrs", () => {
    const html = generateHTML(
      {
        type: "doc",
        content: [
          {
            type: "reviewCaptureBlock",
            attrs: {
              captureIds: ["id-1", "id-2"],
              localId: "local-should-not-serialize",
              previewUrl: "blob:preview",
              status: "uploading",
            },
          },
        ],
      },
      createDefaultReviewEditorExtensions(""),
    );

    expect(html).toBe('<div data-review-captures="id-1,id-2"></div>');
  });

  it("drags capture blocks through ProseMirror and serializes only the canonical marker", async () => {
    state.review = makeReview(`<p>Antes</p>${marker("c1")}`, [
      makeCapture("c1"),
    ]);
    const view = renderView();
    await waitFor(() =>
      expect(captureBlock(view.container, "c1")).not.toBeNull(),
    );

    const block = captureBlock(view.container, "c1") as HTMLElement;
    expect(block).toHaveAttribute("draggable", "true");
    const dragHandle = block.querySelector("[data-drag-handle]") as HTMLElement;
    expect(dragHandle).not.toBeNull();
    const image = dragHandle.querySelector("img") as HTMLImageElement;
    expect(image).toHaveAttribute("draggable", "false");

    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: vi.fn(() => image),
    });
    const dataTransfer = createDataTransfer();
    fireEvent.mouseDown(dragHandle, { clientX: 10, clientY: 10 });
    fireEvent.dragStart(image, { dataTransfer, clientX: 10, clientY: 10 });

    expect(dataTransfer.setData).toHaveBeenCalled();
    const html = dataTransfer.getData("text/html");
    expect(html).toContain('data-review-captures="c1"');
    expect(html).not.toContain("Trocar");
    expect(html).not.toContain("Subir");
    expect(html).not.toContain("Descer");
    expect(html).not.toContain("Remover");
    expect(dataTransfer.getData("text/plain")).not.toMatch(
      /Trocar|Subir|Descer|Remover/,
    );
  });

  it("removes one capture from an existing multi-capture block", async () => {
    state.review = makeReview(marker(["c1", "c2", "c3"]), [
      makeCapture("c1"),
      makeCapture("c2"),
      makeCapture("c3"),
    ]);
    const view = renderView();
    const original = () =>
      view.container.querySelector<HTMLElement>(
        '[data-slot="review-editor-capture-block"][data-capture-ids="c1,c2,c3"]',
      );
    await waitFor(() => expect(original()).not.toBeNull());

    const removeButtons = Array.from(
      original()!.querySelectorAll<HTMLButtonElement>(
        '[data-slot="review-editor-capture-tile-remove"]',
      ),
    );
    expect(removeButtons).toHaveLength(3);
    expect(removeButtons[0].querySelector("svg")).not.toBeNull();

    fireEvent.click(removeButtons[0]);
    await waitFor(() =>
      expect(
        view.container.querySelector<HTMLElement>(
          '[data-slot="review-editor-capture-block"][data-capture-ids="c2,c3"]',
        ),
      ).not.toBeNull(),
    );
    expect(original()).toBeNull();
  });

  it("merges a dragged capture block into another existing capture block", async () => {
    state.review = makeReview(`${marker(["c1", "c2"])}${marker("c3")}`, [
      makeCapture("c1"),
      makeCapture("c2"),
      makeCapture("c3"),
    ]);
    const view = renderView();
    const target = () =>
      view.container.querySelector<HTMLElement>(
        '[data-slot="review-editor-capture-block"][data-capture-ids="c1,c2"]',
      );
    const source = () =>
      view.container.querySelector<HTMLElement>(
        '[data-slot="review-editor-capture-block"][data-capture-ids="c3"]',
      );
    await waitFor(() => expect(target()).not.toBeNull());
    expect(source()).not.toBeNull();

    const sourceBlock = source() as HTMLElement;
    const dragHandle = sourceBlock.querySelector(
      "[data-drag-handle]",
    ) as HTMLElement;
    const image = dragHandle.querySelector("img") as HTMLImageElement;
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: vi.fn(() => image),
    });
    if (!Range.prototype.getClientRects) {
      Range.prototype.getClientRects = vi.fn(
        () => [] as unknown as DOMRectList,
      );
    }
    if (!Range.prototype.getBoundingClientRect) {
      Range.prototype.getBoundingClientRect = vi.fn(
        () =>
          ({
            x: 0,
            y: 0,
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: 0,
            height: 0,
            toJSON: () => ({}),
          }) as DOMRect,
      );
    }

    const dataTransfer = createDataTransfer();
    fireEvent.mouseDown(dragHandle, { clientX: 10, clientY: 10 });
    fireEvent.dragStart(image, { dataTransfer, clientX: 10, clientY: 10 });
    fireEvent.dragOver(target() as HTMLElement, {
      dataTransfer,
      clientX: 10,
      clientY: 10,
    });
    await waitFor(() =>
      expect(
        target()?.querySelector('[data-merge-target="true"]'),
      ).not.toBeNull(),
    );
    fireEvent.drop(target() as HTMLElement, {
      dataTransfer,
      clientX: 10,
      clientY: 10,
    });

    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-block"][data-capture-ids="c1,c2,c3"]',
        ),
      ).not.toBeNull(),
    );
    expect(source()).toBeNull();
    expect(captureBlocks(view.container)).toHaveLength(1);
  });

  it("merges dragged pending upload blocks and publishes one ordered marker", async () => {
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    dropFiles(view.container, [
      new File(["one"], "one.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    dropFiles(view.container, [
      new File(["two"], "two.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(2),
    );

    const blocks = pendingCaptureBlocks(view.container);
    const targetBlock = blocks.find(
      (block) => block.querySelector('img[alt="one.png"]') != null,
    ) as HTMLElement;
    const sourceBlock = blocks.find(
      (block) => block.querySelector('img[alt="two.png"]') != null,
    ) as HTMLElement;
    expect(targetBlock).toBeDefined();
    expect(sourceBlock).toBeDefined();

    const dragHandle = sourceBlock.querySelector(
      "[data-drag-handle]",
    ) as HTMLElement;
    const image = dragHandle.querySelector('img[alt="two.png"]') as HTMLElement;
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: vi.fn(() => image),
    });
    if (!Range.prototype.getClientRects) {
      Range.prototype.getClientRects = vi.fn(
        () => [] as unknown as DOMRectList,
      );
    }
    if (!Range.prototype.getBoundingClientRect) {
      Range.prototype.getBoundingClientRect = vi.fn(
        () =>
          ({
            x: 0,
            y: 0,
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: 0,
            height: 0,
            toJSON: () => ({}),
          }) as DOMRect,
      );
    }

    const dataTransfer = createDataTransfer();
    fireEvent.mouseDown(dragHandle, { clientX: 10, clientY: 10 });
    fireEvent.dragStart(image, { dataTransfer, clientX: 10, clientY: 10 });
    fireEvent.dragOver(targetBlock, {
      dataTransfer,
      clientX: 10,
      clientY: 10,
    });
    fireEvent.drop(targetBlock, {
      dataTransfer,
      clientX: 10,
      clientY: 10,
    });

    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    const mergedGrid = pendingCaptureBlocks(view.container)[0].querySelector(
      '[data-slot="review-editor-capture-pending"]',
    );
    expect(mergedGrid).toHaveAttribute("data-count", "2");
    expect(mergedGrid?.querySelectorAll("img")).toHaveLength(2);

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain(
      '<div data-review-captures="accepted-one.png,accepted-two.png"></div>',
    );
  });

  it("reorders an existing capture by dragging and dropping it", async () => {
    state.review = makeReview(
      `<p>Antes</p>${marker("c1")}<p>Depois</p>${marker("c2")}`,
      [makeCapture("c1"), makeCapture("c2")],
    );
    const view = renderView();
    await waitFor(() =>
      expect(editorChildOrder(view.container)).toEqual([
        "text:Antes",
        "capture:c1",
        "text:Depois",
        "capture:c2",
      ]),
    );

    const block = captureBlock(view.container, "c2") as HTMLElement;
    const dragHandle = block.querySelector("[data-drag-handle]") as HTMLElement;
    const image = dragHandle.querySelector("img") as HTMLImageElement;
    const firstParagraph = editorRoot(view.container).querySelector(
      "p",
    ) as HTMLElement;

    let dropTarget: Element = firstParagraph;
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: vi.fn(() => dropTarget),
    });

    if (!Range.prototype.getClientRects) {
      Range.prototype.getClientRects = vi.fn(
        () => [] as unknown as DOMRectList,
      );
    }
    if (!Range.prototype.getBoundingClientRect) {
      Range.prototype.getBoundingClientRect = vi.fn(
        () =>
          ({
            x: 0,
            y: 0,
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: 0,
            height: 0,
            toJSON: () => ({}),
          }) as DOMRect,
      );
    }
    const dataTransfer = createDataTransfer();
    fireEvent.mouseDown(dragHandle, { clientX: 10, clientY: 10 });
    fireEvent.dragStart(image, { dataTransfer, clientX: 10, clientY: 10 });
    dropTarget = firstParagraph;
    fireEvent.drop(firstParagraph, {
      dataTransfer,
      clientX: 10,
      clientY: 10,
    });

    await waitFor(() =>
      expect(editorChildOrder(view.container)).toEqual([
        "capture:c2",
        "text:Antes",
        "capture:c1",
        "text:Depois",
      ]),
    );
  });

  it("never starts a drag from capture action buttons", async () => {
    state.review = makeReview(`<p>Antes</p>${marker("c1")}`, [
      makeCapture("c1"),
    ]);
    const view = renderView();
    await waitFor(() =>
      expect(captureBlock(view.container, "c1")).not.toBeNull(),
    );

    fireEvent.click(captureBlock(view.container, "c1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    const replaceButton = within(
      view.container.querySelector(
        '[data-slot="review-editor-capture-actions"]',
      ) as HTMLElement,
    ).getByRole("button", { name: "Trocar" });

    const dataTransfer = createDataTransfer();
    const notCancelled = fireEvent.dragStart(replaceButton, { dataTransfer });

    expect(notCancelled).toBe(false);
    expect(dataTransfer.setData).not.toHaveBeenCalled();
  });

  it("inserts captures after the cursor paragraph and replaces an empty paragraph", () => {
    const editor = new Editor({
      extensions: createDefaultReviewEditorExtensions(""),
      content: "<p>Primeiro</p><p>Segundo</p>",
    });
    try {
      editor.commands.setTextSelection(3);
      expect(getCaptureInsertionPoint(editor)).toEqual({
        index: 1,
        replaceIndex: null,
      });
      const node = editor.schema.nodeFromJSON(
        createCaptureBlockNodeJson(["c1"], "local-1"),
      );
      insertCaptureNodesAtCursor(editor, [node]);
      expect(editor.getHTML()).toBe(
        '<p>Primeiro</p><div data-review-captures="c1"></div><p>Segundo</p>',
      );

      editor.commands.setContent("<p></p><p>Segundo</p>");
      editor.commands.setTextSelection(1);
      expect(getCaptureInsertionPoint(editor)).toEqual({
        index: 0,
        replaceIndex: 0,
      });
      insertCaptureNodesAtCursor(editor, [node]);
      expect(editor.getHTML()).toBe(
        '<div data-review-captures="c1"></div><p>Segundo</p>',
      );
    } finally {
      editor.destroy();
    }
  });

  it("shows toolbar counter, opens picker, chunks 4 captures into two blocks and cancels without changes", async () => {
    state.review = makeReview("<p>Texto</p>", []);
    state.userCaptures = [
      makeCapture("c1"),
      makeCapture("c2"),
      makeCapture("c3"),
      makeCapture("c4"),
      makeCapture("c5"),
    ];
    state.summary = {
      ...(state.summary as UserCapturesSummaryResponseDto),
      gamesBreakdown: [
        { gameId: 42, name: "Dishonored 2", coverUrl: null, count: 5 },
      ],
    };
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();

    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("0 de 10");

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-editor-toolbar-capture"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() =>
      expect(screen.getByText("Adicionar capturas")).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-capture-picker-tile"][data-capture-id="c1"]',
        ),
      ).not.toBeNull(),
    );

    for (const id of ["c1", "c2", "c3", "c4"]) {
      fireEvent.click(
        view.container.querySelector(
          `[data-slot="review-capture-picker-tile"][data-capture-id="${id}"]`,
        ) as HTMLButtonElement,
      );
    }
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toContain("Adicionar 4 capturas");
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      ) as HTMLButtonElement,
    );

    await waitFor(() => expect(captureBlocks(view.container)).toHaveLength(2));
    expect(captureBlocks(view.container)[0]).toHaveAttribute(
      "data-capture-ids",
      "c1,c2,c3",
    );
    expect(captureBlocks(view.container)[1]).toHaveAttribute(
      "data-capture-ids",
      "c4",
    );
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("4 de 10");
    expect(
      view.container.querySelector(
        'img[src="https://cdn.example.com/c1.webp"]',
      ),
    ).not.toBeNull();

    // Reopen the picker, select a capture and cancel: nothing changes.
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-editor-toolbar-capture"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-capture-picker-tile"][data-capture-id="c5"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-tile"][data-capture-id="c5"]',
      ) as HTMLButtonElement,
    );
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-cancel"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() =>
      expect(screen.queryByText("Adicionar capturas")).toBeNull(),
    );
    expect(captureBlocks(view.container)).toHaveLength(2);
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("4 de 10");
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("selects a block on desktop, moves it past one adjacent block and removes it", async () => {
    state.review = makeReview(
      `<p>Antes</p>${marker("c1")}<p>Depois</p>${marker("c2")}`,
      [makeCapture("c1"), makeCapture("c2")],
    );
    const view = renderView();
    await waitFor(() => expect(captureBlocks(view.container)).toHaveLength(2));
    await waitFor(() =>
      expect(editorChildOrder(view.container)).toEqual([
        "text:Antes",
        "capture:c1",
        "text:Depois",
        "capture:c2",
      ]),
    );

    fireEvent.click(captureBlock(view.container, "c1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    const actions = view.container.querySelector(
      '[data-slot="review-editor-capture-actions"]',
    ) as HTMLElement;
    expect(
      within(actions).getByRole("button", { name: "Subir" }),
    ).not.toBeDisabled();
    expect(
      within(actions).getByRole("button", { name: "Descer" }),
    ).not.toBeDisabled();

    fireEvent.click(within(actions).getByRole("button", { name: "Descer" }));
    await waitFor(() =>
      expect(editorChildOrder(view.container)).toEqual([
        "text:Antes",
        "text:Depois",
        "capture:c1",
        "capture:c2",
      ]),
    );

    fireEvent.click(captureBlock(view.container, "c1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Subir" }),
    );
    await waitFor(() =>
      expect(editorChildOrder(view.container)).toEqual([
        "text:Antes",
        "capture:c1",
        "text:Depois",
        "capture:c2",
      ]),
    );

    // A capture after the first paragraph can still move above it, and stops
    // being movable up once it reaches the top of the document.
    fireEvent.click(captureBlock(view.container, "c1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Subir" }),
    );
    await waitFor(() =>
      expect(editorChildOrder(view.container)).toEqual([
        "capture:c1",
        "text:Antes",
        "text:Depois",
        "capture:c2",
      ]),
    );

    fireEvent.click(captureBlock(view.container, "c1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    expect(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Subir" }),
    ).toBeDisabled();
    fireEvent.click(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Remover" }),
    );
    await waitFor(() => expect(captureBlocks(view.container)).toHaveLength(1));
    expect(captureBlock(view.container, "c1")).toBeNull();
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("1 de 10");
  });

  it("replaces a block through the picker, preselecting its ids and splitting more than 3", async () => {
    state.review = makeReview(`<p>Texto</p>${marker("c1")}<p>Fim</p>`, [
      makeCapture("c1"),
    ]);
    state.userCaptures = [
      makeCapture("c1"),
      makeCapture("c2"),
      makeCapture("c3"),
      makeCapture("c4"),
    ];
    const view = renderView();
    await waitFor(() =>
      expect(captureBlock(view.container, "c1")).not.toBeNull(),
    );
    fireEvent.click(captureBlock(view.container, "c1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Trocar" }),
    );
    await waitFor(() =>
      expect(screen.getByText("Adicionar capturas")).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-capture-picker-tile"][data-capture-id="c1"]',
        ),
      ).toHaveAttribute("data-order", "1"),
    );

    for (const id of ["c2", "c3", "c4"]) {
      fireEvent.click(
        view.container.querySelector(
          `[data-slot="review-capture-picker-tile"][data-capture-id="${id}"]`,
        ) as HTMLButtonElement,
      );
    }
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toContain("Adicionar 4 capturas");
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      ) as HTMLButtonElement,
    );

    await waitFor(() => expect(captureBlocks(view.container)).toHaveLength(2));
    expect(editorChildOrder(view.container)).toEqual([
      "text:Texto",
      "capture:c1,c2,c3",
      "capture:c4",
      "text:Fim",
    ]);
  });

  it("hydrates ready, processing and deleted captures, removes deleted and updates processing to ready", async () => {
    state.review = makeReview(
      `<p>Texto</p>${marker("ready-1")}${marker("proc-1")}${marker("gone-1")}`,
      [makeCapture("ready-1")],
    );
    state.processingStatus = {
      ...EMPTY_STATUS,
      processing: [
        {
          id: "proc-1",
          gameId: 42,
          processingStatus: "processing" as never,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      processingCount: 1,
    };
    const view = renderView();

    await waitFor(() =>
      expect(
        view.container.querySelector(
          'img[src="https://cdn.example.com/ready-1.webp"]',
        ),
      ).not.toBeNull(),
    );
    await waitFor(() =>
      expect(screen.getByText("Processando…")).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(screen.getByText("Esta captura foi apagada")).toBeInTheDocument(),
    );
    expect(screen.getByText("Quem lê não vê este espaço")).toBeInTheDocument();
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("3 de 10");

    const deletedBlock = captureBlock(view.container, "gone-1") as HTMLElement;
    expect(
      within(deletedBlock).getByRole("button", { name: "Trocar" }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(deletedBlock).getByRole("button", { name: "Remover" }),
    );
    await waitFor(() =>
      expect(captureBlock(view.container, "gone-1")).toBeNull(),
    );
    expect(screen.queryByText("Esta captura foi apagada")).toBeNull();

    // Processing capture becomes ready while the editor is open.
    state.processingStatus = EMPTY_STATUS;
    state.detailCaptures["proc-1"] = makeCapture("proc-1");
    await act(async () => {
      await view.client.invalidateQueries({
        queryKey: ["captures", "processing", "user-1"],
      });
    });
    await waitFor(() =>
      expect(
        view.container.querySelector(
          'img[src="https://cdn.example.com/proc-1.webp"]',
        ),
      ).not.toBeNull(),
    );
    expect(screen.queryByText("Processando…")).toBeNull();
  });

  it("replaces a deleted capture with Trocar and allows publishing while a capture is processing", async () => {
    state.review = makeReview(`${marker("gone-1")}${marker("proc-1")}`, []);
    state.processingStatus = {
      ...EMPTY_STATUS,
      processing: [
        {
          id: "proc-1",
          gameId: 42,
          processingStatus: "processing" as never,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      processingCount: 1,
    };
    state.userCaptures = [makeCapture("c1")];
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() =>
      expect(screen.getByText("Esta captura foi apagada")).toBeInTheDocument(),
    );

    const deletedBlock = captureBlock(view.container, "gone-1") as HTMLElement;
    fireEvent.click(
      within(deletedBlock).getByRole("button", { name: "Trocar" }),
    );
    await waitFor(() =>
      expect(screen.getByText("Adicionar capturas")).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-capture-picker-tile"][data-capture-id="c1"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-tile"][data-capture-id="c1"]',
      ) as HTMLButtonElement,
    );
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() =>
      expect(
        captureBlock(view.container, "c1")?.getAttribute("data-capture-ids"),
      ).toBe("c1"),
    );
    expect(captureBlock(view.container, "gone-1")).toBeNull();

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-editor-publish"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain('<div data-review-captures="c1"></div>');
    expect(payload.content).toContain(
      '<div data-review-captures="proc-1"></div>',
    );
  });

  it("keeps dropped files local and uploads them only on publish with loading and canonical marker HTML", async () => {
    const pending = deferred<CaptureUploadAcceptedDto>();
    uploadState.handler = vi.fn(() => pending.promise);
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    const file = new File(["bytes"], "shot.png", { type: "image/png" });
    dropFiles(view.container, [file]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    expect(
      pendingCaptureBlocks(view.container)[0].querySelector(
        'img[src="blob:preview"]',
      ),
    ).not.toBeNull();
    expect(uploadState.handler).not.toHaveBeenCalled();
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("1 de 10");

    fireEvent.click(publishButton(view.container));
    await waitFor(() =>
      expect(uploadState.handler).toHaveBeenCalledWith({
        file,
        gameId: 42,
      }),
    );
    await waitFor(() =>
      expect(
        view.container.querySelector('[data-slot="review-editor-publish"]'),
      ).toHaveAttribute("data-loading", "true"),
    );
    expect(createSpy).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve({
        id: "up-1",
        processingStatus: "processing" as never,
        sizeBytes: 5,
      } as CaptureUploadAcceptedDto);
    });
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain(
      '<div data-review-captures="up-1"></div>',
    );
    expect(payload.content).not.toMatch(/localId|previewUrl|data-local|blob:/i);
    expect(view.onSaved).toHaveBeenCalled();
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("groups three dropped files into one visible 3-tile block and publishes one marker", async () => {
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    dropFiles(view.container, [
      new File(["one"], "ultra-1.png", { type: "image/png" }),
      new File(["two"], "ultra-2.png", { type: "image/png" }),
      new File(["three"], "ultra-3.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    expect(captureBlocks(view.container)).toHaveLength(1);
    const grid = pendingCaptureBlocks(view.container)[0].querySelector(
      '[data-slot="review-editor-capture-pending"]',
    );
    expect(grid).toHaveAttribute("data-count", "3");
    expect(grid?.querySelectorAll("img")).toHaveLength(3);
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("3 de 10");
    expect(uploadState.handler).not.toHaveBeenCalled();

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain(
      '<div data-review-captures="accepted-ultra-1.png,accepted-ultra-2.png,accepted-ultra-3.png"></div>',
    );
    expect(payload.content?.match(/data-review-captures=/g)).toHaveLength(1);
    expect(uploadState.handler).toHaveBeenCalledTimes(3);
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("chunks four dropped files into visible 3 + 1 blocks like picker selections", async () => {
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    dropFiles(view.container, [
      new File(["one"], "u1.png", { type: "image/png" }),
      new File(["two"], "u2.png", { type: "image/png" }),
      new File(["three"], "u3.png", { type: "image/png" }),
      new File(["four"], "u4.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(2),
    );
    const grids = Array.from(
      view.container.querySelectorAll<HTMLElement>(
        '[data-slot="review-editor-capture-pending"]',
      ),
    );
    expect(grids.map((grid) => grid.getAttribute("data-count"))).toEqual([
      "3",
      "1",
    ]);
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("4 de 10");

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain(
      '<div data-review-captures="accepted-u1.png,accepted-u2.png,accepted-u3.png"></div>',
    );
    expect(payload.content).toContain(
      '<div data-review-captures="accepted-u4.png"></div>',
    );
  });

  it("removes pending local files without uploading or deleting them and uploads only the kept file on publish", async () => {
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    dropFiles(view.container, [
      new File(["one"], "one.png", { type: "image/png" }),
      new File(["two"], "two.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    const pendingBlock = pendingCaptureBlocks(view.container)[0];
    const grid = pendingBlock.querySelector<HTMLElement>(
      '[data-slot="review-editor-capture-pending"]',
    );
    expect(grid).toHaveAttribute("data-count", "2");
    expect(grid?.querySelectorAll("img")).toHaveLength(2);
    expect(uploadState.handler).not.toHaveBeenCalled();

    const removeButtons = pendingBlock.querySelectorAll<HTMLButtonElement>(
      '[data-slot="review-editor-capture-tile-remove"]',
    );
    expect(removeButtons).toHaveLength(2);
    expect(removeButtons[0].querySelector("svg")).not.toBeNull();
    fireEvent.click(removeButtons[0]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    expect(uploadState.handler).not.toHaveBeenCalled();

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(uploadState.handler).toHaveBeenCalledTimes(1);
    expect(
      (uploadState.handler as ReturnType<typeof vi.fn>).mock.calls[0][0],
    ).toEqual(
      expect.objectContaining({
        file: expect.objectContaining({ name: "two.png" }),
        gameId: 42,
      }),
    );
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain(
      '<div data-review-captures="accepted-two.png"></div>',
    );
    expect(payload.content).not.toContain("one.png");
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("replaces a pending local file through the picker without uploading or deleting it", async () => {
    state.userCaptures = [makeCapture("c2")];
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    dropFiles(view.container, [
      new File(["one"], "one.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    expect(uploadState.handler).not.toHaveBeenCalled();

    fireEvent.click(pendingCaptureBlocks(view.container)[0]);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Trocar" }),
    );
    await waitFor(() =>
      expect(screen.getByText("Adicionar capturas")).toBeInTheDocument(),
    );
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toContain("Adicionar 0 capturas");
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-capture-picker-tile"][data-capture-id="c2"]',
        ),
      ).not.toBeNull(),
    );

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-tile"][data-capture-id="c2"]',
      ) as HTMLButtonElement,
    );
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toContain("Adicionar 1 captura");
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      ) as HTMLButtonElement,
    );

    await waitFor(() =>
      expect(captureBlock(view.container, "c2")).not.toBeNull(),
    );
    expect(pendingCaptureBlocks(view.container)).toHaveLength(0);

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(uploadState.handler).not.toHaveBeenCalled();
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain(marker("c2"));
    expect(payload.content).not.toContain("one.png");
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("closing the editor without publishing discards pending local files without uploading or deleting them", async () => {
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    dropFiles(view.container, [
      new File(["one"], "one.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    await act(async () => {
      view.unmount();
    });

    expect(uploadState.handler).not.toHaveBeenCalled();
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("shows processing after an accepted upload and allows publishing while server processes it", async () => {
    uploadState.handler = vi.fn(async () => ({
      id: "up-2",
      processingStatus: "processing" as never,
      sizeBytes: 5,
    })) as never;
    state.processingStatus = {
      ...EMPTY_STATUS,
      processing: [
        {
          id: "up-2",
          gameId: 42,
          processingStatus: "processing" as never,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      processingCount: 1,
    };
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    dropFiles(view.container, [
      new File(["bytes"], "second.png", { type: "image/png" }),
    ]);

    expect(screen.queryByText("Processando…")).toBeNull();
    expect(uploadState.handler).not.toHaveBeenCalled();

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain(
      '<div data-review-captures="up-2"></div>',
    );

    await waitFor(() =>
      expect(screen.getByText("Processando…")).toBeInTheDocument(),
    );

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(2));
    expect(
      (createSpy.mock.calls[1][0] as { content?: string }).content,
    ).toContain('<div data-review-captures="up-2"></div>');
  });

  it("aborts the save on upload failure during publish, keeps the file, retries it and removes without deleting", async () => {
    uploadState.handler = vi.fn(async () => {
      throw new Error("offline");
    }) as never;
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    const file = new File(["bytes"], "fail.png", { type: "image/png" });
    dropFiles(view.container, [file]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    expect(uploadState.handler).not.toHaveBeenCalled();

    fireEvent.click(publishButton(view.container));
    await waitFor(() =>
      expect(
        screen.getByText("Não foi possível enviar a captura"),
      ).toBeInTheDocument(),
    );
    expect(createSpy).not.toHaveBeenCalled();
    expect(
      screen.getByText("Confira a conexão e tente de novo"),
    ).toBeInTheDocument();
    expect(notificationsShow).toHaveBeenCalledWith(
      expect.objectContaining({
        message:
          "Não foi possível enviar suas capturas. Tente de novo ou remova as que falharam.",
      }),
    );
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("1 de 10");

    state.detailCaptures["retry-ok"] = makeCapture("retry-ok");
    uploadState.handler = vi.fn(async () => ({
      id: "retry-ok",
      processingStatus: "processing" as never,
      sizeBytes: 5,
    })) as never;
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(uploadState.handler).toHaveBeenCalledTimes(1));
    expect(
      (uploadState.handler as ReturnType<typeof vi.fn>).mock.calls[0][0],
    ).toEqual(expect.objectContaining({ file, gameId: 42 }));
    await waitFor(() =>
      expect(
        screen.queryByText("Não foi possível enviar a captura"),
      ).toBeNull(),
    );

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(
      (createSpy.mock.calls[0][0] as { content?: string }).content,
    ).toContain('<div data-review-captures="retry-ok"></div>');

    uploadState.handler = vi.fn(async () => {
      throw new Error("offline again");
    }) as never;
    const secondFile = new File(["bytes"], "fail2.png", { type: "image/png" });
    dropFiles(view.container, [secondFile]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    fireEvent.click(publishButton(view.container));
    await waitFor(() =>
      expect(
        screen.getByText("Não foi possível enviar a captura"),
      ).toBeInTheDocument(),
    );
    expect(createSpy).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    await waitFor(() =>
      expect(
        screen.queryByText("Não foi possível enviar a captura"),
      ).toBeNull(),
    );
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-capture-counter"]',
      )?.textContent,
    ).toContain("1 de 10");
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("reuses already accepted uploads on retry when another referenced upload failed", async () => {
    const uploadedNames: string[] = [];
    uploadState.handler = vi.fn(async (vars) => {
      uploadedNames.push(vars.file.name);
      if (vars.file.name === "bad.png") throw new Error("offline");
      return {
        id: "up-ok",
        processingStatus: "processing" as never,
        sizeBytes: 5,
      } as CaptureUploadAcceptedDto;
    }) as never;
    state.detailCaptures["up-ok"] = makeCapture("up-ok");
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    dropFiles(view.container, [
      new File(["good"], "good.png", { type: "image/png" }),
      new File(["bad"], "bad.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    expect(
      pendingCaptureBlocks(view.container)[0].querySelector(
        '[data-slot="review-editor-capture-pending"]',
      ),
    ).toHaveAttribute("data-count", "2");

    fireEvent.click(publishButton(view.container));
    await waitFor(() =>
      expect(
        screen.getByText("Não foi possível enviar a captura"),
      ).toBeInTheDocument(),
    );
    expect(uploadedNames).toEqual(["good.png", "bad.png"]);
    expect(createSpy).not.toHaveBeenCalled();

    uploadState.handler = vi.fn(async (vars) => {
      uploadedNames.push(vars.file.name);
      return {
        id: "up-bad-ok",
        processingStatus: "processing" as never,
        sizeBytes: 5,
      } as CaptureUploadAcceptedDto;
    }) as never;
    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const content = (createSpy.mock.calls[0][0] as { content?: string })
      .content;
    expect(content).toContain(
      '<div data-review-captures="up-ok,up-bad-ok"></div>',
    );
    expect(content).not.toContain('<div data-review-captures="up-ok"></div>');
    expect(content).not.toContain(
      '<div data-review-captures="up-bad-ok"></div>',
    );
    expect(uploadedNames).toEqual(["good.png", "bad.png", "bad.png"]);
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("keeps an accepted upload after a failed save, retries without re-uploading and never deletes it", async () => {
    uploadState.handler = vi.fn(async () => ({
      id: "up-saved",
      processingStatus: "processing" as never,
      sizeBytes: 5,
    })) as never;
    state.detailCaptures["up-saved"] = makeCapture("up-saved");
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    createSpy.mockRejectedValueOnce(new Error("save failed"));
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    dropFiles(view.container, [
      new File(["bytes"], "kept.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(captureBlock(view.container, "up-saved")).not.toBeNull(),
    );
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(2));
    expect(uploadState.handler).toHaveBeenCalledTimes(1);
    expect(
      (createSpy.mock.calls[1][0] as { content?: string }).content,
    ).toContain('<div data-review-captures="up-saved"></div>');
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("never deletes an accepted upload when it is removed or the editor unmounts after a failed save", async () => {
    uploadState.handler = vi.fn(async () => ({
      id: "up-orphan",
      processingStatus: "processing" as never,
      sizeBytes: 5,
    })) as never;
    state.detailCaptures["up-orphan"] = makeCapture("up-orphan");
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    createSpy.mockRejectedValueOnce(new Error("save failed"));
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    dropFiles(view.container, [
      new File(["bytes"], "orphan.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );

    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const block = captureBlock(view.container, "up-orphan");
    await waitFor(() => expect(block).not.toBeNull());
    fireEvent.click(block as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Remover" }),
    );
    await waitFor(() =>
      expect(captureBlock(view.container, "up-orphan")).toBeNull(),
    );
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();

    createSpy.mockRejectedValueOnce(new Error("save failed"));
    const secondView = renderView();
    await waitFor(() =>
      expect(editorRoot(secondView.container)).not.toBeNull(),
    );
    dropFiles(secondView.container, [
      new File(["bytes"], "orphan2.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(secondView.container)).toHaveLength(1),
    );
    fireEvent.click(publishButton(secondView.container));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(2));
    await act(async () => {
      secondView.unmount();
    });
    expect(CapturesService.capturesControllerRemoveV1).not.toHaveBeenCalled();
  });

  it("validates dropped and pasted files and never exceeds 10 references", async () => {
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    dropFiles(view.container, [
      new File(["text"], "note.txt", { type: "text/plain" }),
    ]);
    const large = new File(["x"], "huge.png", { type: "image/png" });
    Object.defineProperty(large, "size", { value: 26 * 1024 * 1024 });
    dropFiles(view.container, [large]);
    expect(uploadState.handler).not.toHaveBeenCalled();
    expect(captureBlocks(view.container)).toHaveLength(0);
    expect(notificationsShow).toHaveBeenCalled();

    const pasteFile = new File(["bytes"], "paste.png", { type: "image/png" });
    fireEvent.paste(editorRoot(view.container), {
      clipboardData: {
        files: [pasteFile],
        getData: () => "",
      },
    });
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    expect(uploadState.handler).not.toHaveBeenCalled();
    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(uploadState.handler).toHaveBeenCalledTimes(1));
    expect(
      (uploadState.handler as ReturnType<typeof vi.fn>).mock.calls[0][0],
    ).toEqual(expect.objectContaining({ file: pasteFile, gameId: 42 }));

    cleanup();
    resetState();
    const tenIds = [
      "a1",
      "a2",
      "a3",
      "a4",
      "a5",
      "a6",
      "a7",
      "a8",
      "a9",
      "a10",
    ];
    state.review = makeReview(
      `${marker(tenIds.slice(0, 3))}${marker(tenIds.slice(3, 6))}${marker(
        tenIds.slice(6, 9),
      )}${marker(tenIds[9])}`,
      tenIds.map((id) => makeCapture(id)),
    );
    const viewAtLimit = renderView();
    await waitFor(() =>
      expect(
        viewAtLimit.container.querySelector(
          '[data-slot="review-editor-capture-counter"]',
        )?.textContent,
      ).toContain("10 de 10"),
    );
    expect(
      viewAtLimit.container.querySelector(
        '[data-slot="review-editor-toolbar-capture"]',
      ),
    ).toBeDisabled();
    const callsBefore = (uploadState.handler as ReturnType<typeof vi.fn>).mock
      .calls.length;
    dropFiles(viewAtLimit.container, [
      new File(["bytes"], "extra.png", { type: "image/png" }),
    ]);
    expect(
      (uploadState.handler as ReturnType<typeof vi.fn>).mock.calls.length,
    ).toBe(callsBefore);
    expect(captureBlocks(viewAtLimit.container)).toHaveLength(4);
  });

  it("shows the private warning strip and updates it as non-public captures are added and removed", async () => {
    state.review = makeReview(`${marker("priv-1")}${marker("fol-1")}`, [
      makeCapture("priv-1", {
        visibility: CaptureResponseDto.visibility.PRIVATE,
      }),
      makeCapture("fol-1", {
        visibility: CaptureResponseDto.visibility.FOLLOWERS,
      }),
    ]);
    const view = renderView();
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-private-warning"]',
        )?.textContent,
      ).toContain(
        "2 capturas privadas vão ficar públicas quando você publicar.",
      ),
    );

    fireEvent.click(captureBlock(view.container, "priv-1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Remover" }),
    );
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-private-warning"]',
        )?.textContent,
      ).toContain("1 captura privada vai ficar pública quando você publicar."),
    );

    fireEvent.click(captureBlock(view.container, "fol-1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ),
      ).not.toBeNull(),
    );
    fireEvent.click(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-actions"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Remover" }),
    );
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-private-warning"]',
        ),
      ).toBeNull(),
    );
  });

  it("does not publish when Enter or form submit happens with the picker open", async () => {
    state.review = makeReview("<p>Texto</p>", []);
    state.userCaptures = [makeCapture("c1")];
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-editor-toolbar-capture"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-capture-picker-tile"][data-capture-id="c1"]',
        ),
      ).not.toBeNull(),
    );
    const search = view.container.querySelector(
      '[data-slot="review-capture-picker-search"]',
    ) as HTMLInputElement;
    expect(fireEvent.keyDown(search, { key: "Enter", code: "Enter" })).toBe(
      false,
    );
    fireEvent.submit(view.container.querySelector("form") as HTMLFormElement);
    await waitFor(() => expect(createSpy).not.toHaveBeenCalled());
    expect(
      view.container.querySelector('[data-slot="review-capture-picker"]'),
    ).not.toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(
        view.container.querySelector('[data-slot="review-capture-picker"]'),
      ).toBeNull(),
    );
    expect(view.onCancel).not.toHaveBeenCalled();
    expect(editorRoot(view.container)).not.toBeNull();
  });

  it("does not allow dropping new files while publish is uploading", async () => {
    const pending = deferred<CaptureUploadAcceptedDto>();
    uploadState.handler = vi.fn(() => pending.promise);
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    dropFiles(view.container, [
      new File(["bytes"], "first.png", { type: "image/png" }),
    ]);
    await waitFor(() =>
      expect(pendingCaptureBlocks(view.container)).toHaveLength(1),
    );
    fireEvent.click(publishButton(view.container));
    await waitFor(() => expect(uploadState.handler).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        view.container.querySelector('[data-slot="review-editor-publish"]'),
      ).toHaveAttribute("data-loading", "true"),
    );
    dropFiles(view.container, [
      new File(["bytes"], "second.png", { type: "image/png" }),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(uploadState.handler).toHaveBeenCalledTimes(1);
    expect(captureBlocks(view.container)).toHaveLength(1);

    await act(async () => {
      pending.resolve({
        id: "up-1",
        processingStatus: "processing" as never,
        sizeBytes: 5,
      } as CaptureUploadAcceptedDto);
    });
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    const payload = createSpy.mock.calls[0][0] as { content?: string };
    expect(payload.content).toContain(
      '<div data-review-captures="up-1"></div>',
    );
  });

  it("shows processing after publish, then failure and stops polling when an accepted upload fails processing", async () => {
    uploadState.handler = vi.fn(async () => ({
      id: "up-fail",
      processingStatus: "processing" as never,
      sizeBytes: 5,
    })) as never;
    state.processingStatus = {
      ...EMPTY_STATUS,
      processing: [
        {
          id: "up-fail",
          gameId: 42,
          processingStatus: "processing" as never,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      processingCount: 1,
    };
    const statusSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    );
    const detailSpy = vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    );
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    dropFiles(view.container, [
      new File(["bytes"], "fail-processing.png", { type: "image/png" }),
    ]);
    fireEvent.click(publishButton(view.container));
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-processing"]',
        ),
      ).not.toBeNull(),
    );

    state.processingStatus = {
      ...EMPTY_STATUS,
      failed: [
        {
          id: "up-fail",
          gameId: 42,
          processingStatus: "failed" as never,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      failedCount: 1,
    };
    await act(async () => {
      await view.client.invalidateQueries({
        queryKey: ["captures", "processing", "user-1"],
      });
    });
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-capture-failed"]',
        ),
      ).not.toBeNull(),
    );
    expect(
      within(
        view.container.querySelector(
          '[data-slot="review-editor-capture-failed"]',
        ) as HTMLElement,
      ).getByRole("button", { name: "Trocar" }),
    ).toBeInTheDocument();

    const statusCalls = statusSpy.mock.calls.length;
    const detailCalls = detailSpy.mock.calls.length;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 2400));
    });
    expect(statusSpy.mock.calls.length).toBe(statusCalls);
    expect(detailSpy.mock.calls.length).toBe(detailCalls);
  });

  it("closes the modal after saving when the caller passes no saved callback", async () => {
    state.review = makeReview("<p>Texto</p>", []);
    const createSpy = vi.spyOn(
      ReviewsService,
      "reviewsControllerCreateOrUpdateV1",
    );
    const view = renderView({ onSaved: undefined, onReviewSaved: undefined });
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-editor-publish"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(view.onCancel).toHaveBeenCalledTimes(1));
  });

  it("shows the placeholder and restores the horizontal rule toolbar control", async () => {
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    const placeholder = view.container.querySelector(
      ".ProseMirror p.is-editor-empty",
    );
    expect(placeholder).not.toBeNull();
    expect(placeholder?.getAttribute("data-placeholder")).toBeTruthy();
    const hrButton = view.container.querySelector(
      'button[aria-label="Linha horizontal"]',
    );
    expect(hrButton).not.toBeNull();
    fireEvent.click(hrButton as HTMLButtonElement);
    await waitFor(() =>
      expect(view.container.querySelector(".ProseMirror hr")).not.toBeNull(),
    );
  });

  it("hides mobile chrome under the picker layer and closes only the picker on Escape", async () => {
    state.mobile = true;
    applyContext();
    mockViewport();
    state.review = makeReview("<p>Texto</p>", []);
    state.userCaptures = [makeCapture("c1")];
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());
    expect(
      view.container.querySelector('[data-slot="review-editor-header"]'),
    ).not.toBeNull();
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-editor-toolbar-capture"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() =>
      expect(
        view.container.querySelector('[data-slot="review-capture-picker"]'),
      ).not.toBeNull(),
    );
    expect(
      view.container.querySelector('[data-slot="review-editor-header"]'),
    ).toBeNull();
    expect(
      view.container.querySelector('[data-slot="review-editor-publish"]'),
    ).toBeNull();
    expect(
      view.container.querySelector('[data-slot="test-modal-presenter"]'),
    ).toHaveAttribute("data-breakpoints", "0.9,1");
    expect(
      view.container.querySelector('[data-slot="test-modal-presenter"]'),
    ).toHaveAttribute("data-initial-breakpoint", "0.9");
    expect(
      view.container.querySelector('[data-slot="test-modal-presenter"]'),
    ).toHaveAttribute("data-expand-to-scroll", "true");
    const lastModal = modalState.calls.at(-1);
    expect(lastModal).toEqual(
      expect.objectContaining({
        opened: true,
        withCloseButton: false,
        padding: 0,
        breakpoints: [0.9, 1],
        initialBreakpoint: 0.9,
        expandToScroll: true,
      }),
    );
    expect(lastModal?.styles).toEqual(
      expect.objectContaining({
        content: expect.objectContaining({ height: "90dvh" }),
      }),
    );
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(
        view.container.querySelector('[data-slot="review-capture-picker"]'),
      ).toBeNull(),
    );
    expect(view.onCancel).not.toHaveBeenCalled();
    expect(
      view.container.querySelector('[data-slot="review-editor-header"]'),
    ).not.toBeNull();
  });

  it("renders the modal chrome with cover, game, rating, close, cancel and publish", async () => {
    const view = renderView();
    await waitFor(() => expect(editorRoot(view.container)).not.toBeNull());

    expect(screen.getByText("Sua avaliação")).toBeInTheDocument();
    expect(screen.getAllByText("Dishonored 2").length).toBeGreaterThan(0);
    const cover = view.container.querySelector(
      '[data-slot="review-editor-cover"]',
    );
    expect(cover).not.toBeNull();
    expect(cover?.getAttribute("src")).toContain("cover.jpg");
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.getByText("Publicar avaliação")).toBeInTheDocument();

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-editor-close"]',
      ) as HTMLButtonElement,
    );
    expect(view.onCancel).toHaveBeenCalledTimes(1);
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-editor-cancel"]',
      ) as HTMLButtonElement,
    );
    expect(view.onCancel).toHaveBeenCalledTimes(2);
  });

  it("uses the mobile header and swaps the toolbar for the bottom block action bar", async () => {
    state.mobile = true;
    applyContext();
    mockViewport();
    state.review = makeReview(marker("c1"), [makeCapture("c1")]);
    const view = renderView();
    await waitFor(() =>
      expect(captureBlock(view.container, "c1")).not.toBeNull(),
    );

    expect(
      view.container.querySelector('[data-slot="review-editor-publish"]')
        ?.textContent,
    ).toContain("Publicar");
    expect(
      view.container.querySelector(
        '[data-slot="review-editor-mobile-actions"]',
      ),
    ).toBeNull();
    expect(
      view.container.querySelector('[data-slot="review-editor-toolbar"]'),
    ).not.toBeNull();

    fireEvent.click(captureBlock(view.container, "c1") as HTMLElement);
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-editor-mobile-actions"]',
        ),
      ).not.toBeNull(),
    );
    expect(
      view.container.querySelector('[data-slot="review-editor-toolbar"]'),
    ).toBeNull();
    const actions = view.container.querySelector(
      '[data-slot="review-editor-mobile-actions"]',
    ) as HTMLElement;
    for (const label of ["Trocar", "Subir", "Descer", "Remover"]) {
      expect(
        within(actions).getByRole("button", { name: label }),
      ).toBeInTheDocument();
    }

    fireEvent.click(within(actions).getByRole("button", { name: "Remover" }));
    await waitFor(() => expect(captureBlocks(view.container)).toHaveLength(0));
    expect(
      view.container.querySelector('[data-slot="review-editor-toolbar"]'),
    ).not.toBeNull();
  });
});
