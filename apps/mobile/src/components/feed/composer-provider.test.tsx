// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { getDefaultZIndex, MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  CapturesService,
  type CaptureProcessingStatusResponseDto,
  CaptureResponseDto,
  type PaginatedCapturesResponseDto,
  PostsService,
  type UserCapturesSummaryResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import {
  FeedComposerProvider,
  useFeedComposerController,
} from "../../../../../packages/ui/src/components/feed/composer/FeedComposerProvider";
import { FeedQuickBar } from "../../../../../packages/ui/src/components/feed/composer/FeedQuickBar";
import { useFeedComposer } from "../../../../../packages/ui/src/components/feed/composer/FeedComposerContext";
import { setupDom } from "../mcp/testUtils";

const notificationsShow = vi.hoisted(() => vi.fn());
const authState = vi.hoisted(() => ({ userId: "user-1" as string | undefined }));
const viewState = vi.hoisted(() => ({ active: true }));
const routerPush = vi.hoisted(() => vi.fn(async () => {}));
const uploadModalState = vi.hoisted(() => ({
  props: null as {
    opened?: boolean;
    initialFiles?: readonly File[];
    forPost?: boolean;
    onClose?: () => void;
  } | null,
}));
const mobileCaptureState = vi.hoisted(() => ({
  props: null as {
    opened?: boolean;
    initialFiles?: readonly File[];
    onClose?: () => void;
  } | null,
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
  () => ({ useUserId: () => authState.userId }),
);

vi.mock(
  "../../../../../packages/ui/src/components/profile/hooks/useUserProfile",
  () => ({
    useUserProfile: () => ({ data: { username: "ThePrado" }, isPending: false }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/auth/authClient",
  () => ({
    authClient: {
      useSession: () => ({
        data: { user: { id: "user-1", name: "ThePrado" } },
        isPending: false,
      }),
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/captures/upload/CaptureMobileUploadModal",
  async () => {
    const ReactModule = await import("react");
    return {
      CaptureMobileUploadModal: (props: {
        opened?: boolean;
        initialFiles?: readonly File[];
        onClose?: () => void;
      }) => {
        mobileCaptureState.props = props;
        return props.opened
          ? ReactModule.createElement(
              "div",
              { "data-slot": "fake-mobile-capture-modal" },
              ReactModule.createElement(
                "button",
                {
                  "data-testid": "fake-mobile-capture-close",
                  onClick: () => props.onClose?.(),
                  type: "button",
                },
                "close capture",
              ),
            )
          : null;
      },
    };
  },
);

vi.mock(
  "../../../../../packages/ui/src/components/captures/upload/CaptureUploadModal",
  async () => {
    const ReactModule = await import("react");
    function FakeCaptureDraftComposer(props: {
      onDraftContentChange?: (hasContent: boolean) => void;
      onDraftCountChange?: (count: number) => void;
      onPublished?: (captures: Array<{ id: string }>) => void;
      onClose?: () => void;
    }) {
      const [value, setValue] = ReactModule.useState("");
      ReactModule.useEffect(() => {
        props.onDraftContentChange?.(value.length > 0);
        props.onDraftCountChange?.(value.length > 0 ? 1 : 0);
      }, [props, value]);
      return ReactModule.createElement(
        "div",
        { "data-slot": "fake-capture-composer" },
        ReactModule.createElement("textarea", {
          "data-testid": "fake-capture-input",
          value,
          onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) =>
            setValue(event.currentTarget.value),
        }),
        ReactModule.createElement(
          "button",
          {
            "data-testid": "fake-capture-publish",
            onClick: () =>
              props.onPublished?.([
                { id: "new-1" },
                { id: "new-2" },
                { id: "new-3" },
              ]),
            type: "button",
          },
          "publish capture",
        ),
      );
    }
    return {
      CaptureDraftComposer: FakeCaptureDraftComposer,
      CaptureUploadModal: (props: {
        opened?: boolean;
        initialFiles?: readonly File[];
        forPost?: boolean;
        onClose?: () => void;
      }) => {
        uploadModalState.props = props;
        return props.opened
          ? ReactModule.createElement(
              "div",
              { "data-slot": "fake-upload-modal" },
              ReactModule.createElement(
                "button",
                {
                  "data-testid": "fake-upload-close",
                  onClick: () => props.onClose?.(),
                  type: "button",
                },
                "close upload",
              ),
            )
          : null;
      },
    };
  },
);

const fakeEditor = {
  isEmpty: true,
  getHTML: () => "<p></p>",
  isActive: () => false,
  commands: { setContent: vi.fn(), focus: vi.fn(), clearContent: vi.fn() },
  chain: () => ({
    focus: () => ({
      toggleBold: () => ({ run: vi.fn() }),
      toggleItalic: () => ({ run: vi.fn() }),
      toggleUnderline: () => ({ run: vi.fn() }),
      toggleStrike: () => ({ run: vi.fn() }),
      unsetLink: () => ({ run: vi.fn() }),
    }),
  }),
};

vi.mock("@tiptap/react", () => ({
  useEditor: () => fakeEditor,
  useEditorState: ({
    selector,
  }: {
    selector: (arg: { editor: typeof fakeEditor }) => unknown;
  }) => selector({ editor: fakeEditor }),
  EditorContent: () => null,
}));

vi.mock("@mantine/tiptap", async () => {
  const ReactModule = await import("react");
  const Container = ({ children }: { children?: React.ReactNode }) =>
    ReactModule.createElement("div", {}, children);
  const Control = () => null;
  const RichTextEditor = Object.assign(Container, {
    Toolbar: ({
      children,
      className,
    }: {
      children?: React.ReactNode;
      className?: string;
    }) => ReactModule.createElement("div", { className }, children),
    ControlsGroup: Container,
    Content: () =>
      ReactModule.createElement("div", { "data-testid": "post-editor-content" }),
    Bold: Control,
    Italic: Control,
    Underline: Control,
    Strikethrough: Control,
    Link: Control,
    Unlink: Control,
  });
  return { RichTextEditor, Link: {} };
});

vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useSearchGames",
  () => ({
    useSearchGames: () => ({ data: { data: { items: [] } }, isFetching: false }),
  }),
);

const modalCalls: ModalComponentProps[] = [];

function TestModal(props: ModalComponentProps) {
  modalCalls.push(props);
  if (!props.opened) return null;
  return (
    <div data-slot="test-modal" role="dialog" aria-label={props.dialogLabel}>
      {props.children}
    </div>
  );
}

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
    game: { id: 42, name: "Dishonored 2", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    caption: `Captura ${id}`,
    ...overrides,
  };
}

const gameA = { id: 42, name: "Dishonored 2", coverUrl: null };
const gameB = { id: 99, name: "Path of Exile 2", coverUrl: null };

function Probe() {
  const composer = useFeedComposer();
  const internal = useFeedComposerController();
  return (
    <div>
      <span data-testid="mode">{composer.mode}</span>
      <span data-testid="probe-content">
        {internal.postDraft.content}
      </span>
      <span data-testid="probe-captures">
        {internal.postDraft.activeCaptures.map((c) => c.id).join(",")}
      </span>
      <span data-testid="probe-game">{internal.postDraft.game?.name ?? ""}</span>
      <span data-testid="probe-capture-flags">
        {internal.captureDraftHasContent ? "1" : "0"}:{internal.captureDraftCount}
      </span>
      <button
        data-testid="probe-set-post-text"
        onClick={() => internal.postDraft.setContent("<p>rascunho</p>")}
      >
        set post text
      </button>
      <button
        data-testid="open-post-game-only"
        onClick={() => composer.openPost({ game: gameA })}
      >
        open game only
      </button>
      <button
        data-testid="probe-add-private"
        onClick={() =>
          internal.postDraft.addCapture(
            makeCapture("private", {
              visibility: CaptureResponseDto.visibility.PRIVATE,
            }),
          )
        }
      >
        add private capture
      </button>
      <button
        data-testid="open-post-c1"
        onClick={() => composer.openPost({ capture: makeCapture("c1"), game: gameA })}
      >
        open c1
      </button>
      <button
        data-testid="open-post-c2"
        onClick={() => composer.openPost({ capture: makeCapture("c2"), game: gameB })}
      >
        open c2
      </button>
      <button
        data-testid="open-post-c1-again"
        onClick={() => composer.openPost({ capture: makeCapture("c1"), game: gameB })}
      >
        open c1 again
      </button>
    </div>
  );
}

function renderProvider(layout: "web" | "mobile" = "web") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  });
  const tree = (nextLayout: "web" | "mobile") => (
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <QueryClientProvider client={queryClient}>
          <UIProvider
            presenters={{ Modal: TestModal }}
            hooks={{
              useRouter: () => ({
                pathname: "/explore",
                asPath: "/explore",
                back: vi.fn(),
                push: routerPush,
                query: new URLSearchParams(),
              }),
              useIsViewActive: () => viewState.active,
              authPath: "/login",
            }}
          >
            <FeedComposerProvider layout={nextLayout}>
              <Probe />
              <FeedQuickBar layout={nextLayout} />
            </FeedComposerProvider>
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>
  );
  let currentLayout = layout;
  const utils = render(tree(currentLayout));
  return {
    queryClient,
    ...utils,
    rerenderWithLayout: (nextLayout: "web" | "mobile") => {
      currentLayout = nextLayout;
      utils.rerender(tree(currentLayout));
    },
    rerenderCurrent: () => {
      utils.rerender(tree(currentLayout));
    },
  };
}

function fireHardwareBack() {
  const handlers: Array<{
    priority: number;
    handler: (next: () => void) => void;
  }> = [];
  const next = vi.fn();
  act(() => {
    document.dispatchEvent(
      new CustomEvent("ionBackButton", {
        detail: {
          register(
            priority: number,
            handler: (next: () => void) => void,
          ) {
            handlers.push({ priority, handler });
          },
        },
      }),
    );
    const selected = [...handlers].sort(
      (left, right) => right.priority - left.priority,
    )[0];
    selected?.handler(next);
  });
  return { next };
}

function openCreateSheet() {
  fireEvent.click(
    document.querySelector('[data-slot="feed-create-button"]') as HTMLElement,
  );
}

beforeEach(() => {
  setupDom();
  authState.userId = "user-1";
  viewState.active = true;
  notificationsShow.mockClear();
  routerPush.mockClear();
  modalCalls.length = 0;
  uploadModalState.props = null;
  mobileCaptureState.props = null;
  vi.spyOn(
    CapturesService,
    "capturesControllerFindAllForUserV1",
  ).mockResolvedValue({
    data: [],
    nextCursor: null,
    hasNextPage: false,
  } satisfies PaginatedCapturesResponseDto as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetProcessingStatusV1",
  ).mockResolvedValue({
    processing: [],
    failed: [],
    processingCount: 0,
    failedCount: 0,
    maxProcessing: 30,
  } satisfies CaptureProcessingStatusResponseDto as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetUserSummaryV1",
  ).mockResolvedValue({
    totalCaptures: 0,
    totalGames: 0,
    totalLikes: 0,
    showcaseCount: 0,
    palette: [],
    topMoments: [],
    gamesBreakdown: [],
  } satisfies UserCapturesSummaryResponseDto as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("FeedComposerProvider + FeedQuickBar", () => {
  it("sends signed-out taps to login", () => {
    authState.userId = undefined;
    renderProvider();

    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    expect(routerPush).toHaveBeenCalledWith("/login?redirectTo=%2Fexplore", {
      absolute: true,
    });

    fireEvent.click(
      document.querySelector(
        '[data-slot="feed-quickbar-capture"]',
      ) as HTMLElement,
    );
    expect(routerPush).toHaveBeenCalledTimes(2);
    expect(routerPush).toHaveBeenLastCalledWith(
      "/login?redirectTo=%2Fexplore",
      { absolute: true },
    );
    expect(screen.getByTestId("mode").textContent).toBe("closed");
  });

  it("opens post mode from the field and prefills captures without replacing the game", () => {
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(document.querySelector('[data-slot="post-composer"]')).not.toBeNull();

    fireEvent.click(screen.getByTestId("open-post-c1"));
    expect(screen.getByTestId("probe-captures").textContent).toBe("c1");
    expect(screen.getByTestId("probe-game").textContent).toBe("Dishonored 2");

    fireEvent.click(screen.getByTestId("open-post-c2"));
    expect(screen.getByTestId("probe-captures").textContent).toBe("c1,c2");
    expect(screen.getByTestId("probe-game").textContent).toBe("Dishonored 2");

    fireEvent.click(screen.getByTestId("open-post-c1-again"));
    expect(screen.getByTestId("probe-captures").textContent).toBe("c1,c2");
  });

  it("keeps both drafts when switching Post and Captura", () => {
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    expect(screen.getByTestId("probe-content").textContent).toBe(
      "<p>rascunho</p>",
    );

    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    const captureInput = screen.getByTestId(
      "fake-capture-input",
    ) as HTMLTextAreaElement;
    fireEvent.change(captureInput, { target: { value: "captura" } });
    expect(captureInput.value).toBe("captura");

    fireEvent.click(screen.getByRole("button", { name: "Post" }));
    expect(screen.getByTestId("probe-content").textContent).toBe(
      "<p>rascunho</p>",
    );
    expect(
      (screen.getByTestId("fake-capture-input") as HTMLTextAreaElement).value,
    ).toBe("captura");

    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    expect(
      (screen.getByTestId("fake-capture-input") as HTMLTextAreaElement).value,
    ).toBe("captura");
  });

  it("handles Esc by layers and asks before discarding a post", async () => {
    renderProvider();
    const field = document.querySelector(
      '[data-slot="feed-quickbar-field"]',
    ) as HTMLElement;
    field.focus();
    fireEvent.click(field);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(screen.queryByText("Descartar este post?")).toBeNull();

    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByText("Descartar este post?")).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText("Descartar este post?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByText("Descartar este post?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(screen.getByTestId("probe-content").textContent).toBe("");

    await waitFor(() =>
      expect(document.activeElement).toBe(
        document.querySelector('[data-slot="feed-quickbar-field"]'),
      ),
    );
  });

  it("asks before discarding captures and keeps them when continuing", () => {
    renderProvider();
    fireEvent.click(
      document.querySelector(
        '[data-slot="feed-quickbar-capture"]',
      ) as HTMLElement,
    );
    expect(screen.getByTestId("mode").textContent).toBe("capture");

    fireEvent.change(screen.getByTestId("fake-capture-input"), {
      target: { value: "uma captura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.getByText("Descartar 1 captura?")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Continuar editando" }));
    expect(screen.queryByText("Descartar 1 captura?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("capture");

    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(screen.queryByTestId("fake-capture-input")).toBeNull();
  });

  it("closes only the capture picker on Escape and keeps the post composer open", () => {
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(
      document.querySelector(
        '[data-slot="post-composer-captures"]',
      ) as HTMLElement,
    );

    expect(screen.getByText("Adicionar capturas")).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText("Adicionar capturas")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(screen.queryByText("Descartar este post?")).toBeNull();
  });

  it("starts the upload flow from the picker and returns to the picker when it closes", async () => {
    // An empty library shows another screen, without the upload tile.
    vi.mocked(
      CapturesService.capturesControllerFindAllForUserV1,
    ).mockResolvedValue({
      data: [makeCapture("c1")],
      nextCursor: null,
      hasNextPage: false,
    } as never);
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(
      document.querySelector(
        '[data-slot="post-composer-captures"]',
      ) as HTMLElement,
    );

    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="post-capture-picker-upload"]'),
      ).not.toBeNull(),
    );
    const uploadTile = document.querySelector(
      '[data-slot="post-capture-picker-upload"]',
    ) as HTMLElement;
    const file = new File(["bytes"], "new.png", { type: "image/png" });
    fireEvent.drop(uploadTile, {
      dataTransfer: { files: [file], types: ["Files"] },
    });

    expect(uploadModalState.props?.opened).toBe(true);
    expect(uploadModalState.props?.initialFiles).toEqual([file]);
    expect(uploadModalState.props?.forPost).toBe(true);
    expect(screen.getByText("Adicionar capturas")).toBeTruthy();

    fireEvent.click(screen.getByTestId("fake-upload-close"));
    expect(uploadModalState.props?.opened).toBe(false);
    expect(screen.getByText("Adicionar capturas")).toBeTruthy();
  });

  it("closes the capture draft and shows the captures published notice", () => {
    renderProvider();
    fireEvent.click(
      document.querySelector(
        '[data-slot="feed-quickbar-capture"]',
      ) as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("fake-capture-publish"));

    expect(screen.getByTestId("mode").textContent).toBe("closed");
    const notice = notificationsShow.mock.calls[0]?.[0] as {
      message: React.ReactElement;
    };
    const noticeView = render(notice.message);
    expect(noticeView.getByText("3 capturas publicadas")).toBeTruthy();
    fireEvent.click(noticeView.getByRole("button", { name: "Ver" }));
    expect(routerPush).toHaveBeenCalledWith("/profile/user-1/captures");
  });
});

describe("mobile feed composer", () => {
  it("shows the Criar FAB only with a session", () => {
    authState.userId = undefined;
    const signedOut = renderProvider("mobile");
    expect(
      document.querySelector('[data-slot="feed-create-button"]'),
    ).toBeNull();
    signedOut.unmount();

    authState.userId = "user-1";
    renderProvider("mobile");
    const fab = document.querySelector(
      '[data-slot="feed-create-button"]',
    ) as HTMLElement;
    expect(fab).not.toBeNull();
    expect(fab.textContent).toContain("Criar");
  });

  it("opens the create sheet with the three options and closes it on outside tap, Escape, back and swipe", () => {
    renderProvider("mobile");
    openCreateSheet();

    const sheet = document.querySelector(
      '[data-slot="feed-create-sheet"]',
    ) as HTMLElement;
    expect(sheet).not.toBeNull();
    expect(sheet.textContent).toContain("Escrever post");
    expect(sheet.textContent).toContain("Enviar capturas");
    expect(sheet.textContent).toContain("Tirar foto");

    fireEvent.click(
      document.querySelector(
        '[data-slot="feed-create-sheet-backdrop"]',
      ) as HTMLElement,
    );
    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).toBeNull();

    openCreateSheet();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).toBeNull();

    openCreateSheet();
    const back = fireHardwareBack();
    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).toBeNull();
    expect(back.next).not.toHaveBeenCalled();

    openCreateSheet();
    const panel = document.querySelector(
      '[data-slot="feed-create-sheet"]',
    ) as HTMLElement;
    fireEvent.touchStart(panel, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(panel, { touches: [{ clientY: 220 }] });
    fireEvent.touchEnd(panel);
    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).toBeNull();
  });

  it("opens the mobile post screen from the quick bar field and the sheet Post option", () => {
    renderProvider("mobile");
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-slot="post-composer"][data-layout="mobile"]'),
    ).not.toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByTestId("mode").textContent).toBe("closed");

    openCreateSheet();
    fireEvent.click(screen.getByRole("button", { name: "Escrever post" }));
    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).not.toBeNull();
  });

  it("keeps the post screen below Mantine modals, so the web phone layout shows its dialogs", () => {
    renderProvider("mobile");
    fireEvent.click(document.querySelector('[data-slot="feed-quickbar-field"]')!);

    const postScreen = document.querySelector(
      '[data-slot="mobile-post-composer"]',
    )!;
    const zIndex = Number(/z-\[(\d+)\]/.exec(postScreen.className)?.[1]);
    expect(zIndex).toBeGreaterThan(getDefaultZIndex("app"));
    expect(zIndex).toBeLessThan(getDefaultZIndex("modal"));
  });

  it("opens the post screen inside ion-app, where Ionic also puts its modals", () => {
    // ion-app is its own stacking context: from the body the screen covers every ion-modal.
    const app = document.createElement("ion-app");
    document.body.appendChild(app);
    try {
      renderProvider("mobile");
      fireEvent.click(
        document.querySelector('[data-slot="feed-quickbar-field"]')!,
      );
      expect(
        app.querySelector('[data-slot="mobile-post-composer"]'),
      ).not.toBeNull();
    } finally {
      cleanup();
      app.remove();
    }
  });

  it("opens the capture flow from the photo button and from the sheet Captura option", () => {
    renderProvider("mobile");
    fireEvent.click(
      document.querySelector(
        '[data-slot="feed-quickbar-capture"]',
      ) as HTMLElement,
    );
    expect(screen.getByTestId("mode").textContent).toBe("capture");
    expect(
      document.querySelector('[data-slot="fake-mobile-capture-modal"]'),
    ).not.toBeNull();
    fireEvent.click(screen.getByTestId("fake-mobile-capture-close"));
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    cleanup();

    renderProvider("mobile");
    openCreateSheet();
    fireEvent.click(
      document.querySelector(
        '[data-slot="feed-create-option-capture"]',
      ) as HTMLElement,
    );
    expect(screen.getByTestId("mode").textContent).toBe("capture");
    expect(mobileCaptureState.props?.opened).toBe(true);
  });

  it("uses a capture=environment file input for Tirar foto and feeds the picked file to the capture flow", () => {
    renderProvider("mobile");
    openCreateSheet();

    const input = document.querySelector(
      '[data-slot="feed-create-camera-input"]',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.type).toBe("file");
    expect(input.getAttribute("accept")).toBe("image/*");
    expect(input.getAttribute("capture")).toBe("environment");

    const clickSpy = vi.spyOn(input, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: /Tirar foto/ }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    // Keep the sheet mounted while the OS camera picker is open; unmounting
    // the input would cancel it before `change` can deliver the photo.
    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).not.toBeNull();

    const file = new File(["photo"], "camera.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("capture");
    expect(mobileCaptureState.props?.opened).toBe(true);
    expect(mobileCaptureState.props?.initialFiles).toEqual([file]);
  });

  it("closes the post screen with X when empty, and asks to discard when it has content", () => {
    renderProvider("mobile");
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(
      document.querySelector(
        '[data-slot="post-composer-close"]',
      ) as HTMLElement,
    );
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).toBeNull();

    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(
      document.querySelector(
        '[data-slot="post-composer-close"]',
      ) as HTMLElement,
    );
    expect(screen.getByText("Descartar este post?")).toBeTruthy();
    expect(screen.getByTestId("mode").textContent).toBe("post");

    fireEvent.click(screen.getByRole("button", { name: "Continuar editando" }));
    expect(screen.queryByText("Descartar este post?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");

    fireEvent.click(
      document.querySelector(
        '[data-slot="post-composer-close"]',
      ) as HTMLElement,
    );
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(screen.getByTestId("probe-content").textContent).toBe("");
  });

  it("handles Android back layer by layer: discard dialog, then post screen", () => {
    renderProvider("mobile");
    openCreateSheet();
    fireEvent.click(screen.getByRole("button", { name: "Escrever post" }));
    fireEvent.click(screen.getByTestId("probe-set-post-text"));

    const first = fireHardwareBack();
    expect(first.next).not.toHaveBeenCalled();
    expect(screen.getByText("Descartar este post?")).toBeTruthy();
    expect(screen.getByTestId("mode").textContent).toBe("post");

    const second = fireHardwareBack();
    expect(second.next).not.toHaveBeenCalled();
    expect(screen.queryByText("Descartar este post?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");

    const third = fireHardwareBack();
    expect(third.next).not.toHaveBeenCalled();
    expect(screen.getByText("Descartar este post?")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).toBeNull();
  });

  it("closes only an open popover on Android back", () => {
    renderProvider("mobile");
    openCreateSheet();
    fireEvent.click(screen.getByRole("button", { name: "Escrever post" }));
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    const popover = document.createElement("div");
    popover.className = "mantine-Popover-dropdown";
    const closePopover = vi.fn((event: KeyboardEvent) => {
      if (event.key === "Escape") popover.remove();
    });
    popover.addEventListener("keydown", closePopover);
    document.body.append(popover);

    expect(fireHardwareBack().next).not.toHaveBeenCalled();
    expect(closePopover).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Descartar este post?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");

    fireHardwareBack();
    expect(screen.getByText("Descartar este post?")).toBeTruthy();
  });

  it("closes an empty post screen on Android back without showing the discard dialog", () => {
    renderProvider("mobile");
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );

    const back = fireHardwareBack();

    expect(screen.queryByText("Descartar este post?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).toBeNull();
    expect(back.next).not.toHaveBeenCalled();
  });

  it("publishes from the mobile post screen and links the notice to the new post", async () => {
    vi.spyOn(PostsService, "postsControllerCreateV1").mockResolvedValue({
      id: "post-new",
    } as never);
    renderProvider("mobile");
    openCreateSheet();
    fireEvent.click(screen.getByRole("button", { name: "Escrever post" }));
    fireEvent.click(screen.getByTestId("open-post-c1"));

    const publish = document.querySelector(
      '[data-slot="post-composer-publish"]',
    ) as HTMLButtonElement;
    expect(publish.disabled).toBe(false);
    fireEvent.click(publish);

    await waitFor(() =>
      expect(screen.getByTestId("mode").textContent).toBe("closed"),
    );
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).toBeNull();
    expect(notificationsShow).toHaveBeenCalled();
    const notice = notificationsShow.mock.calls[0]?.[0] as {
      message: React.ReactElement;
    };
    const noticeView = render(notice.message);
    expect(noticeView.getByText("Post publicado")).toBeTruthy();
    fireEvent.click(noticeView.getByRole("button", { name: "Ver" }));
    expect(routerPush).toHaveBeenCalledWith("/explore?postId=post-new");
  });

  it("hides the post screen while the feed page is inactive and ignores Escape/back until it returns", () => {
    const view = renderProvider("mobile");
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).not.toBeNull();

    viewState.active = false;
    view.rerenderCurrent();
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(screen.getByTestId("probe-content").textContent).toBe(
      "<p>rascunho</p>",
    );

    fireEvent.keyDown(document.body, { key: "Escape" });
    const back = fireHardwareBack();
    expect(screen.queryByText("Descartar este post?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(back.next).toHaveBeenCalledTimes(1);

    viewState.active = true;
    view.rerenderCurrent();
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).not.toBeNull();
    expect(screen.getByTestId("probe-content").textContent).toBe(
      "<p>rascunho</p>",
    );
  });

  it("makes the sheet and mobile post screen modal dialogs with focus trap and FAB focus restore", async () => {
    renderProvider("mobile");
    openCreateSheet();
    const sheet = document.querySelector(
      '[data-slot="feed-create-sheet"]',
    ) as HTMLElement;
    expect(sheet).toHaveAttribute("role", "dialog");
    expect(sheet).toHaveAttribute("aria-modal", "true");
    expect(sheet).toHaveAccessibleName("Criar");
    expect(sheet.contains(document.activeElement)).toBe(true);

    const firstOption = sheet.querySelector<HTMLElement>(
      '[data-slot="feed-create-option-post"]',
    );
    const lastOption = sheet.querySelector<HTMLElement>(
      '[data-slot="feed-create-option-camera"]',
    );
    firstOption?.focus();
    expect(fireEvent.keyDown(firstOption!, { key: "Tab", shiftKey: true })).toBe(
      false,
    );
    expect(lastOption).toHaveFocus();
    expect(fireEvent.keyDown(lastOption!, { key: "Tab" })).toBe(false);
    expect(firstOption).toHaveFocus();

    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).toBeNull();
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="feed-create-button"]'),
      ).toHaveFocus(),
    );

    openCreateSheet();
    fireEvent.click(screen.getByRole("button", { name: "Escrever post" }));
    const overlay = document.querySelector(
      '[data-slot="mobile-post-composer"]',
    ) as HTMLElement;
    expect(overlay).toHaveAttribute("role", "dialog");
    expect(overlay).toHaveAttribute("aria-modal", "true");
    expect(overlay).toHaveAccessibleName("Novo post");
    expect(overlay.contains(document.activeElement)).toBe(true);
    expect(overlay.parentElement).toBe(document.body);

    const focusables = Array.from(
      overlay.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])',
      ),
    );
    const first = focusables[0]!;
    const last = focusables.at(-1)!;
    first.focus();
    expect(fireEvent.keyDown(first, { key: "Tab", shiftKey: true })).toBe(false);
    expect(last).toHaveFocus();
    expect(fireEvent.keyDown(last, { key: "Tab" })).toBe(false);
    expect(first).toHaveFocus();

    fireEvent.click(
      document.querySelector(
        '[data-slot="post-composer-close"]',
      ) as HTMLElement,
    );
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).toBeNull();
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="feed-create-button"]'),
      ).toHaveFocus(),
    );
  });

  it("keeps the picker from trapping Tab/Escape while the upload modal is on top", async () => {
    // An empty library shows another screen, without the upload tile.
    vi.mocked(
      CapturesService.capturesControllerFindAllForUserV1,
    ).mockResolvedValue({
      data: [makeCapture("c1")],
      nextCursor: null,
      hasNextPage: false,
    } as never);
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(
      document.querySelector(
        '[data-slot="post-composer-captures"]',
      ) as HTMLElement,
    );
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="post-capture-picker-upload"]'),
      ).not.toBeNull(),
    );
    const uploadTile = document.querySelector(
      '[data-slot="post-capture-picker-upload"]',
    ) as HTMLElement;
    const file = new File(["bytes"], "new.png", { type: "image/png" });
    fireEvent.drop(uploadTile, {
      dataTransfer: { files: [file], types: ["Files"] },
    });
    expect(uploadModalState.props?.opened).toBe(true);

    const uploadButton = screen.getByTestId("fake-upload-close");
    uploadButton.focus();
    expect(fireEvent.keyDown(uploadButton, { key: "Tab" })).toBe(true);
    expect(uploadButton).toHaveFocus();

    fireEvent.keyDown(uploadButton, { key: "Escape" });
    expect(uploadModalState.props?.opened).toBe(false);
    expect(screen.getByText("Adicionar capturas")).toBeTruthy();
    expect(screen.getByTestId("mode").textContent).toBe("post");
  });

  it("closes the game picker on Escape when focus is outside its input without closing the composer", async () => {
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Escolher jogo" }),
    );
    const input = await screen.findByRole("combobox");
    await waitFor(() => expect(input).toHaveFocus());
    (document.activeElement as HTMLElement).blur();

    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("combobox")).toBeNull());
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(screen.queryByText("Descartar este post?")).toBeNull();

    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(screen.getByTestId("mode").textContent).toBe("closed");
  });
});

describe("feed composer drafts lifetime", () => {
  it("clears both drafts after a successful capture publish", () => {
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    fireEvent.change(screen.getByTestId("fake-capture-input"), {
      target: { value: "uma captura" },
    });
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("1:1");

    fireEvent.click(screen.getByTestId("fake-capture-publish"));
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(screen.getByTestId("probe-content").textContent).toBe("");
    expect(screen.getByTestId("probe-captures").textContent).toBe("");
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("0:0");

    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    expect(screen.getByTestId("probe-content").textContent).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    expect(
      (screen.getByTestId("fake-capture-input") as HTMLTextAreaElement).value,
    ).toBe("");
  });

  it("clears the hidden capture draft after publishing a post", async () => {
    vi.spyOn(PostsService, "postsControllerCreateV1").mockResolvedValue({
      id: "post-new",
    } as never);
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(screen.getByTestId("open-post-game-only"));
    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    fireEvent.change(screen.getByTestId("fake-capture-input"), {
      target: { value: "rascunho de captura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post" }));
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("1:1");

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    await waitFor(() =>
      expect(screen.getByTestId("mode").textContent).toBe("closed"),
    );
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("0:0");

    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    expect(
      (screen.getByTestId("fake-capture-input") as HTMLTextAreaElement).value,
    ).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByText("Descartar 1 captura?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("closed");
  });

  it("asks to discard when only the other mode has content and clears both", () => {
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    fireEvent.change(screen.getByTestId("fake-capture-input"), {
      target: { value: "só captura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post" }));

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByText("Descartar 1 captura?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("0:0");

    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    expect(
      (screen.getByTestId("fake-capture-input") as HTMLTextAreaElement).value,
    ).toBe("");
  });

  it("clears both drafts when discarding from a mode that has content", () => {
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    fireEvent.change(screen.getByTestId("fake-capture-input"), {
      target: { value: "captura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post" }));

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByText("Descartar este post?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(screen.getByTestId("probe-content").textContent).toBe("");
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("0:0");

    fireEvent.click(screen.getByRole("button", { name: "Captura" }));
    expect(
      (screen.getByTestId("fake-capture-input") as HTMLTextAreaElement).value,
    ).toBe("");
  });

  it("does not keep the selected game after closing a draft without content", () => {
    renderProvider();
    fireEvent.click(screen.getByTestId("open-post-game-only"));
    expect(screen.getByTestId("probe-game").textContent).toBe("Dishonored 2");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    expect(screen.getByTestId("probe-game").textContent).toBe("");
  });

  it("resets every draft and closes everything when the viewer changes", () => {
    const view = renderProvider("mobile");
    openCreateSheet();
    fireEvent.click(screen.getByRole("button", { name: "Escrever post" }));
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(screen.getByTestId("open-post-c1"));
    expect(screen.getByTestId("mode").textContent).toBe("post");

    authState.userId = "user-2";
    view.rerenderCurrent();
    expect(screen.getByTestId("mode").textContent).toBe("closed");
    expect(screen.getByTestId("probe-content").textContent).toBe("");
    expect(screen.getByTestId("probe-captures").textContent).toBe("");
    expect(screen.getByTestId("probe-game").textContent).toBe("");
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("0:0");
    expect(
      document.querySelector('[data-slot="mobile-post-composer"]'),
    ).toBeNull();

    openCreateSheet();
    authState.userId = "user-3";
    view.rerenderCurrent();
    expect(
      document.querySelector('[data-slot="feed-create-sheet"]'),
    ).toBeNull();
  });

  it("resets the capture draft flags when the layout changes with queued files", () => {
    const view = renderProvider("web");
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-capture"]') as HTMLElement,
    );
    fireEvent.change(screen.getByTestId("fake-capture-input"), {
      target: { value: "arquivo" },
    });
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("1:1");

    view.rerenderWithLayout("mobile");
    expect(screen.getByTestId("probe-capture-flags").textContent).toBe("0:0");
    expect(
      document.querySelector('[data-slot="fake-mobile-capture-modal"]'),
    ).not.toBeNull();

    fireEvent.click(screen.getByTestId("fake-mobile-capture-close"));
    expect(screen.queryByText("Descartar 1 captura?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("closed");
  });

  it("ignores Escape, back and close actions while a post publish is in flight", async () => {
    let resolvePublish!: (value: { id: string }) => void;
    const gate = new Promise<{ id: string }>((resolve) => {
      resolvePublish = resolve;
    });
    vi.spyOn(PostsService, "postsControllerCreateV1").mockReturnValue(
      gate as never,
    );
    renderProvider("mobile");
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(screen.getByTestId("open-post-game-only"));
    fireEvent.click(
      document.querySelector(
        '[data-slot="post-composer-publish"]',
      ) as HTMLElement,
    );
    await waitFor(() =>
      expect(PostsService.postsControllerCreateV1).toHaveBeenCalledTimes(1),
    );

    const close = document.querySelector(
      '[data-slot="post-composer-close"]',
    ) as HTMLButtonElement;
    expect(close).toBeDisabled();
    fireEvent.click(close);
    fireEvent.keyDown(document.body, { key: "Escape" });
    const back = fireHardwareBack();
    expect(screen.queryByText("Descartar este post?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(back.next).not.toHaveBeenCalled();

    resolvePublish({ id: "post-1" });
    await waitFor(() =>
      expect(screen.getByTestId("mode").textContent).toBe("closed"),
    );
  });

  it("keeps the privacy dialog open while publishing and keeps the full draft on failure", async () => {
    let rejectPublish!: (error: unknown) => void;
    const gate = new Promise<{ id: string }>((_resolve, reject) => {
      rejectPublish = reject;
    });
    vi.spyOn(PostsService, "postsControllerCreateV1").mockReturnValue(
      gate as never,
    );
    renderProvider();
    fireEvent.click(
      document.querySelector('[data-slot="feed-quickbar-field"]') as HTMLElement,
    );
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(screen.getByTestId("open-post-game-only"));
    fireEvent.click(screen.getByTestId("probe-add-private"));
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(screen.getByText("Tornar esta captura pública?")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tornar pública e publicar" }));
    await waitFor(() =>
      expect(PostsService.postsControllerCreateV1).toHaveBeenCalledTimes(1),
    );
    expect(PostsService.postsControllerCreateV1).toHaveBeenCalledWith({
      content: "<p>rascunho</p>",
      gameId: 42,
      captureIds: ["private"],
      makeCapturesPublic: true,
    });
    expect(screen.getByText("Tornar esta captura pública?")).toBeTruthy();

    fireEvent.keyDown(document.body, { key: "Escape" });
    const back = fireHardwareBack();
    expect(screen.getByText("Tornar esta captura pública?")).toBeTruthy();
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(screen.queryByText("Descartar este post?")).toBeNull();
    expect(back.next).not.toHaveBeenCalled();

    await act(async () => {
      rejectPublish(new Error("network"));
      try {
        await gate;
      } catch {
        // expected
      }
    });
    await waitFor(() => expect(notificationsShow).toHaveBeenCalled());
    expect(screen.queryByText("Tornar esta captura pública?")).toBeNull();
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(screen.getByTestId("probe-captures").textContent).toBe("private");
  });
});
