// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { MantineProvider } from "@mantine/core";
import { RichTextEditor } from "@mantine/tiptap";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import {
  FeedComposerProvider,
  useFeedComposerController,
} from "../../../../../packages/ui/src/components/feed/composer/FeedComposerProvider";
import { useFeedComposer } from "../../../../../packages/ui/src/components/feed/composer/FeedComposerContext";
import { PostEditorToolbar } from "../../../../../packages/ui/src/components/feed/composer/PostEditorToolbar";
import { setupDom } from "../mcp/testUtils";

const notificationsShow = vi.hoisted(() => vi.fn());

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
  "../../../../../packages/ui/src/components/game/hooks/useSearchGames",
  () => ({
    useSearchGames: () => ({ data: { data: { items: [] } }, isFetching: false }),
  }),
);

const chain = {
  focus: () => chain,
  toggleBold: () => ({ run: () => true }),
  toggleItalic: () => ({ run: () => true }),
  toggleUnderline: () => ({ run: () => true }),
  toggleStrike: () => ({ run: () => true }),
  extendMarkRange: () => chain,
  setLink: () => ({ run: () => true }),
  unsetLink: () => ({ run: () => true }),
};

const fakeEditor = {
  isEmpty: true,
  getHTML: () => "<p></p>",
  isActive: () => false,
  getAttributes: () => ({}),
  commands: { setContent: vi.fn(), focus: vi.fn(), clearContent: vi.fn() },
  chain: () => chain,
};

vi.mock("@tiptap/react", () => ({
  useEditor: () => fakeEditor,
  useEditorState: ({
    selector,
  }: {
    selector: (arg: { editor: typeof fakeEditor }) => unknown;
  }) => selector({ editor: fakeEditor }),
  EditorContent: () => (
    <div
      data-testid="post-editor-content"
      contentEditable
      suppressContentEditableWarning
    />
  ),
}));

function Probe() {
  const composer = useFeedComposer();
  const internal = useFeedComposerController();
  return (
    <div>
      <span data-testid="mode">{composer.mode}</span>
      <button data-testid="open-post" onClick={() => composer.openPost()}>
        open post
      </button>
      <button
        data-testid="probe-set-post-text"
        onClick={() => internal.postDraft.setContent("<p>rascunho</p>")}
      >
        set post text
      </button>
      {composer.mode === "post" ? (
        <RichTextEditor
          editor={fakeEditor as never}
          withTypographyStyles={false}
        >
          <PostEditorToolbar editor={fakeEditor as never} />
        </RichTextEditor>
      ) : null}
    </div>
  );
}

function renderComposer() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  });
  return render(
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <QueryClientProvider client={client}>
          <UIProvider
            hooks={{
              useRouter: () => ({
                pathname: "/explore",
                asPath: "/explore",
                back: vi.fn(),
                push: vi.fn(async () => {}),
                query: new URLSearchParams(),
              }),
              authPath: "/login",
            }}
          >
            <FeedComposerProvider layout="web">
              <Probe />
            </FeedComposerProvider>
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );
}

beforeEach(() => {
  setupDom();
  notificationsShow.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("post composer Escape layers", () => {
  it("closes only the rich text link popover on Escape and keeps the composer open", async () => {
    renderComposer();
    fireEvent.click(screen.getByTestId("open-post"));
    fireEvent.click(screen.getByTestId("probe-set-post-text"));
    fireEvent.click(screen.getByRole("button", { name: "Link" }));

    const linkInput = await screen.findByPlaceholderText(
      "https://example.com/",
    );
    linkInput.focus();
    fireEvent.keyDown(linkInput, { key: "Escape" });

    await waitFor(() =>
      expect(
        screen.queryByPlaceholderText("https://example.com/"),
      ).toBeNull(),
    );
    expect(screen.getByTestId("mode").textContent).toBe("post");
    expect(screen.queryByText("Descartar este post?")).toBeNull();
  });
});
