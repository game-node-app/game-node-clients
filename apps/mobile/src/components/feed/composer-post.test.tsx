// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React, { useEffect } from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  CapturesService,
  PostsService,
  CaptureResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import {
  usePostDraft,
  type PostDraftController,
} from "../../../../../packages/ui/src/components/feed/composer/usePostDraft";
import { PostComposer } from "../../../../../packages/ui/src/components/feed/composer/PostComposer";
import { setupDom } from "../mcp/testUtils";

const notificationsShow = vi.hoisted(() => vi.fn());
const authState = vi.hoisted(() => ({ userId: "user-1" as string | undefined }));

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

const fakeEditor = {
  isEmpty: true,
  getHTML: () => "<p></p>",
  isActive: () => false,
  commands: {
    setContent: vi.fn(),
    focus: vi.fn(),
    clearContent: vi.fn(),
  },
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
  useEditorState: ({ selector }: { selector: (arg: { editor: typeof fakeEditor }) => unknown }) =>
    selector({ editor: fakeEditor }),
  EditorContent: () => null,
}));

vi.mock("@mantine/tiptap", async () => {
  const ReactModule = await import("react");
  const Container = ({ children }: { children?: React.ReactNode }) =>
    ReactModule.createElement("div", {}, children);
  const Control = () => null;
  const RichTextEditor = Object.assign(Container, {
    Toolbar: ({ children, className }: { children?: React.ReactNode; className?: string }) =>
      ReactModule.createElement("div", { className }, children),
    ControlsGroup: Container,
    Content: () =>
      ReactModule.createElement("div", {
        "data-testid": "post-editor-content",
      }),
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

function apiError(status: number, message: string) {
  return Object.assign(new Error(message), {
    status,
    body: { message, statusCode: status },
  });
}

interface HarnessProps {
  layout?: "web" | "mobile";
  onRequestClose?: () => void;
  onOpenCapturePicker?: (options?: { replaceCaptureId?: string }) => void;
  onModeChange?: (mode: "post" | "capture") => void;
  onController?: (controller: PostDraftController) => void;
}

function Harness({
  layout = "web",
  onRequestClose = vi.fn(),
  onOpenCapturePicker = vi.fn(),
  onModeChange = vi.fn(),
  onController,
}: HarnessProps) {
  const controller = usePostDraft();
  useEffect(() => {
    onController?.(controller);
  });
  return (
    <div>
      <div data-testid="state">
        <span data-testid="content">{controller.content}</span>
        <span data-testid="game">{controller.game?.name ?? ""}</span>
        <span data-testid="captures">
          {controller.activeCaptures.map((capture) => capture.id).join(",")}
        </span>
      </div>
      <button
        data-testid="set-game"
        onClick={() =>
          controller.setGame({ id: 42, name: "Dishonored 2", coverUrl: null })
        }
      >
        set game
      </button>
      <button
        data-testid="set-text"
        onClick={() => controller.setContent("<p>Meu texto</p>")}
      >
        set text
      </button>
      <button
        data-testid="add-captures"
        onClick={() =>
          controller.addCaptures([
            makeCapture("c1"),
            makeCapture("c2"),
            makeCapture("c3"),
          ])
        }
      >
        add captures
      </button>
      <PostComposer
        layout={layout}
        controller={controller}
        mode="post"
        onModeChange={onModeChange}
        onRequestClose={onRequestClose}
        onOpenCapturePicker={onOpenCapturePicker}
        active
        focusRequest={1}
      />
    </div>
  );
}

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  });
}

function renderHarness(props: HarnessProps = {}) {
  let controller: PostDraftController | null = null;
  const utils = render(
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <QueryClientProvider client={createClient()}>
          <UIProvider
            hooks={{
              useRouter: () => ({
                pathname: "/explore",
                asPath: "/explore",
                back: vi.fn(),
                push: vi.fn(async () => {}),
                query: new URLSearchParams(),
              }),
            }}
          >
            <Harness
              {...props}
              onController={(value) => {
                controller = value;
                props.onController?.(value);
              }}
            />
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );
  return { ...utils, getController: () => controller! };
}

beforeEach(() => {
  setupDom();
  authState.userId = "user-1";
  notificationsShow.mockClear();
  fakeEditor.isEmpty = true;
  fakeEditor.getHTML = () => "<p></p>";
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("PostComposer", () => {
  it("shows formatting toolbar buttons with aria-pressed and disables publish until valid", () => {
    renderHarness();
    const publish = screen.getByRole("button", { name: "Publicar" });
    expect(publish).toBeDisabled();

    const bold = screen.getByRole("button", { name: "Negrito" });
    const italic = screen.getByRole("button", { name: "Itálico" });
    const underline = screen.getByRole("button", { name: "Sublinhado" });
    const strike = screen.getByRole("button", { name: "Tachado" });
    expect(bold).toHaveAttribute("aria-pressed", "false");
    expect(italic).toHaveAttribute("aria-pressed", "false");
    expect(underline).toHaveAttribute("aria-pressed", "false");
    expect(strike).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Remover link" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    fireEvent.click(screen.getByTestId("set-text"));
    expect(publish).toBeDisabled();
    fireEvent.click(screen.getByTestId("set-game"));
    expect(publish).not.toBeDisabled();

    fireEvent.click(screen.getByTestId("set-text"));
    expect(screen.getByTestId("content").textContent).toBe("<p>Meu texto</p>");
  });

  it("publishes the ordered captures and game from the composer", async () => {
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockResolvedValue({ id: "post-1" } as never);
    renderHarness();

    fireEvent.click(screen.getByTestId("set-game"));
    fireEvent.click(screen.getByTestId("set-text"));
    fireEvent.click(screen.getByTestId("add-captures"));

    await waitFor(() =>
      expect(screen.getByTestId("captures").textContent).toBe("c1,c2,c3"),
    );

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(createSpy).toHaveBeenCalledWith({
      content: "<p>Meu texto</p>",
      gameId: 42,
      captureIds: ["c1", "c2", "c3"],
    });
  });

  it("opens the privacy dialog for a private capture, toggles it off and removes it from the post", async () => {
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockResolvedValue({ id: "post-1" } as never);
    const { getController } = renderHarness();

    act(() => {
      getController().setGame({ id: 42, name: "Dishonored 2" });
      getController().setContent("<p>Texto</p>");
      getController().addCapture(makeCapture("public"));
      getController().addCapture(
        makeCapture("private", {
          visibility: CaptureResponseDto.visibility.PRIVATE,
        }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(createSpy).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="post-privacy-review"]'),
      ).not.toBeNull(),
    );
    const dialog = document.querySelector(
      '[data-slot="post-privacy-review"]',
    ) as HTMLElement;
    expect(within(dialog).getByText("Tornar esta captura pública?")).toBeTruthy();

    const row = document.querySelector(
      '[data-slot="post-privacy-row"][data-capture-id="private"]',
    ) as HTMLElement;
    const toggle = within(row).getByRole("switch");
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(within(row).getByText("Sai do post")).toBeTruthy();

    // Nothing becomes public any more, so the button must not say it does.
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Publicar" }),
    );
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(createSpy).toHaveBeenCalledWith({
      content: "<p>Texto</p>",
      gameId: 42,
      captureIds: ["public"],
    });
    expect(screen.getByTestId("captures").textContent).toBe("");
  });

  it("sends makeCapturesPublic after confirming the privacy dialog with switches on", async () => {
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockResolvedValue({ id: "post-1" } as never);
    const { getController } = renderHarness();

    act(() => {
      getController().setGame({ id: 42, name: "Dishonored 2" });
      getController().setContent("<p>Texto</p>");
      getController().addCapture(
        makeCapture("private", {
          visibility: CaptureResponseDto.visibility.PRIVATE,
        }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(createSpy).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="post-privacy-review"]'),
      ).not.toBeNull(),
    );
    const dialog = document.querySelector(
      '[data-slot="post-privacy-review"]',
    ) as HTMLElement;
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Tornar pública e publicar" }),
    );
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(createSpy).toHaveBeenCalledWith({
      content: "<p>Texto</p>",
      gameId: 42,
      captureIds: ["private"],
      makeCapturesPublic: true,
    });
  });

  it("shows the deleted capture slot after a 400 and supports replace and remove", async () => {
    vi.spyOn(PostsService, "postsControllerCreateV1").mockRejectedValue(
      apiError(400, "Some capture does not exist"),
    );
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockRejectedValue(apiError(404, "Not found"));
    const onOpenCapturePicker = vi.fn();
    const { getController } = renderHarness({ onOpenCapturePicker });

    act(() => {
      getController().setGame({ id: 42, name: "Dishonored 2" });
      getController().setContent("<p>Texto</p>");
      getController().addCapture(makeCapture("gone"));
    });

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    await waitFor(() =>
      expect(screen.getByText("Captura apagada")).toBeTruthy(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Trocar" }));
    expect(onOpenCapturePicker).toHaveBeenCalledWith({
      replaceCaptureId: "gone",
    });

    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    expect(getController().captures).toHaveLength(0);
    expect(screen.queryByText("Captura apagada")).toBeNull();
  });

  it("supports keyboard reordering and removal of thumbnails", async () => {
    const { getController } = renderHarness();
    act(() => {
      getController().addCapture(makeCapture("a"));
      getController().addCapture(makeCapture("b"));
    });
    expect(getController().activeCaptures.map((c) => c.id)).toEqual(["a", "b"]);

    fireEvent.click(
      screen.getByRole("button", { name: "Mover captura 2 para trás" }),
    );
    expect(getController().activeCaptures.map((c) => c.id)).toEqual(["b", "a"]);

    fireEvent.click(
      screen.getByRole("button", { name: "Remover captura 1" }),
    );
    expect(getController().activeCaptures.map((c) => c.id)).toEqual(["a"]);
  });

  it("renders the mobile layout with its title and top publish action", () => {
    renderHarness({ layout: "mobile" });
    expect(screen.getByText("Novo post")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Publicar" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Negrito" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
