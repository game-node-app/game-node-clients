// @vitest-environment jsdom
import React from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GameDiscussionComposer } from "../../../../../packages/ui/src/components/game/info/posts/GameDiscussionComposer";
import { setupDom } from "../mcp/testUtils";

const state = vi.hoisted(() => ({
  userId: "u1" as string | undefined,
  onMobile: false,
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => state.userId }),
);

vi.mock(
  "../../../../../packages/ui/src/components/general/hooks/useOnMobile",
  () => ({ useOnMobile: () => state.onMobile }),
);

vi.mock("../../../../../packages/ui/src/components/game/hooks/useGame", () => ({
  useGame: () => ({ data: { name: "Dishonored 2" } }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/posts/editor/usePostEditor",
  () => ({
    usePostEditor: () => ({
      editor: null,
      selectedGameId: 42,
      setSelectedGameId: vi.fn(),
      uploadImageMutation: { mutate: vi.fn(), isPending: false },
      publishPostMutation: { mutate: vi.fn(), isPending: false },
      resetEditor: vi.fn(),
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/game/search/modal/GameSearchSelectModal",
  () => ({ GameSearchSelectModal: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/posts/editor/image/PostImageLightboxContext",
  () => ({
    PostImageLightboxContext: ({ children }: { children: React.ReactNode }) =>
      children,
  }),
);

vi.mock("@mantine/tiptap", async () => {
  const ReactModule = await import("react");
  const Container = ({ children }: { children?: React.ReactNode }) =>
    ReactModule.createElement("div", {}, children);
  const Control = () => null;
  const RichTextEditor = Object.assign(Container, {
    Toolbar: Container,
    ControlsGroup: Container,
    Content: () =>
      ReactModule.createElement("div", {
        "data-testid": "editor-content",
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

const renderComposer = () =>
  render(
    <I18nProvider language="en">
      <MantineProvider>
        <QueryClientProvider
          client={
            new QueryClient({
              defaultOptions: { queries: { retry: false } },
            })
          }
        >
          <GameDiscussionComposer gameId={42} />
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );

beforeEach(() => {
  setupDom();
  state.userId = "u1";
  state.onMobile = false;
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Game discussion composer", () => {
  it("is not rendered for signed-out visitors", () => {
    state.userId = undefined;
    renderComposer();

    expect(screen.queryByText("New post")).toBeNull();
    expect(screen.queryByTestId("discussion-composer-open")).toBeNull();
  });

  it("shows the full editor on desktop when signed in", () => {
    renderComposer();

    expect(screen.getByText("New post")).toBeTruthy();
    expect(screen.getByTestId("editor-content")).toBeTruthy();
    expect(screen.getByTestId("discussion-composer-submit")).toBeTruthy();
    expect(screen.getByTestId("discussion-composer-image")).toBeTruthy();
  });

  it("starts collapsed on mobile and expands to the editor inline", () => {
    state.onMobile = true;
    renderComposer();

    expect(screen.queryByTestId("editor-content")).toBeNull();
    expect(screen.getByTestId("discussion-composer-open")).toBeTruthy();

    fireEvent.click(screen.getByTestId("discussion-composer-open"));

    expect(screen.getByText("New post")).toBeTruthy();
    expect(screen.getByTestId("editor-content")).toBeTruthy();
  });
});
