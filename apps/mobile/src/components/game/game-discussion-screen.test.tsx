// @vitest-environment jsdom
/* eslint-disable react/display-name -- mock components for the test doubles */
import React from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GameInfoPostsScreen } from "../../../../../packages/ui/src/components/game/info/posts/GameInfoPostsScreen";
import { setupDom } from "../mcp/testUtils";

const state = vi.hoisted(() => ({
  onMobile: false,
  openComments: vi.fn(),
  posts: [
    {
      id: "p1",
      gameId: 42,
      profileUserId: "u1",
      content: "First post",
      createdAt: "2026-11-16T14:32:00.000Z",
    },
    {
      id: "p2",
      gameId: 42,
      profileUserId: "u2",
      content: "Second post",
      createdAt: "2026-11-16T11:05:00.000Z",
    },
  ],
}));

vi.mock(
  "../../../../../packages/ui/src/components/general/hooks/useOnMobile",
  () => ({ useOnMobile: () => state.onMobile }),
);

vi.mock(
  "../../../../../packages/ui/src/components/posts/hooks/useInfinitePosts",
  () => ({
    useInfinitePosts: () => ({
      data: {
        pages: [
          {
            data: state.posts,
            pagination: { hasNextPage: false },
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
      fetchNextPage: vi.fn(),
      isFetchingNextPage: false,
      hasNextPage: false,
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/game/info/posts/GameDiscussionComposer",
  () => ({
    GameDiscussionComposer: () => <div data-testid="discussion-composer" />,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/posts/hooks/usePostsListItemActions",
  () => ({
    usePostsListItemActions: (item: { id: string }) => ({
      editor: {},
      translation: { content: "", translated: false, loading: false },
      isOwnPost: false,
      dialogs: null,
      openComments: () => state.openComments(item.id),
      openReport: vi.fn(),
      openRemove: vi.fn(),
    }),
  }),
);

vi.mock("@tiptap/react", async () => {
  const ReactModule = await import("react");
  return {
    EditorContent: () =>
      ReactModule.createElement("div", { "data-testid": "post-content" }),
  };
});

vi.mock(
  "../../../../../packages/ui/src/components/comment/input/ItemCommentsButton",
  () => ({
    ItemCommentsButton: ({
      onClick,
      "data-testid": testId,
    }: {
      onClick: () => void;
      "data-testid"?: string;
    }) => (
      <button data-testid={testId} onClick={onClick}>
        comments
      </button>
    ),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/statistics/input/ItemLikesButton",
  () => ({ ItemLikesButton: () => <button>likes</button> }),
);

vi.mock(
  "../../../../../packages/ui/src/components/general/input/ItemDropdown/ItemDropdown",
  async () => {
    const ReactModule = await import("react");
    const ItemDropdown = ({ children }: { children: React.ReactNode }) =>
      ReactModule.createElement("div", {}, children);
    ItemDropdown.ReportButton = () => null;
    ItemDropdown.RemoveButton = () => null;
    return { ItemDropdown };
  },
);

vi.mock(
  "../../../../../packages/ui/src/components/general/avatar/UserAvatarGroup",
  () => ({
    UserAvatarGroup: ({ userId }: { userId: string }) => <span>{userId}</span>,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/translation/view/ContentTranslationToggle",
  () => ({
    ContentTranslationSwap: ({ children }: { children: React.ReactNode }) =>
      children,
    ContentTranslationToggle: () => null,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/posts/editor/image/PostImageLightboxContext",
  () => ({
    PostImageLightboxContext: ({ children }: { children: React.ReactNode }) =>
      children,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/report/modal/ReportCreateFormModal",
  () => ({ ReportCreateFormModal: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/comment/view/CommentsView",
  () => ({
    CommentsView: ({ children }: { children: React.ReactNode }) => children,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/comment/editor/CommentEditorView",
  () => ({ CommentEditorView: () => null }),
);

vi.mock(
  "../../../../../packages/ui/src/components/comment/hooks/useComments",
  () => ({
    useComments: ({ sourceId }: { sourceId: string }) => ({
      data: {
        data: [
          {
            id: `comment-${sourceId}`,
            profileUserId: "u3",
            content: `comment for ${sourceId}`,
            createdAt: "2026-11-16T15:00:00.000Z",
          },
        ],
      },
      isLoading: false,
      isError: false,
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/game/info/posts/GameDiscussionCommentCard",
  () => ({
    GameDiscussionCommentCard: ({
      comment,
    }: {
      comment: { content: string };
    }) => <div data-testid="discussion-comment">{comment.content}</div>,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/feed/SimpleInfiniteLoader",
  () => ({
    SimpleInfiniteLoader: () => null,
  }),
);

const renderScreen = () =>
  render(
    <I18nProvider language="en">
      <MantineProvider>
        <GameInfoPostsScreen gameId={42} />
      </MantineProvider>
    </I18nProvider>,
  );

beforeEach(() => {
  setupDom();
  state.onMobile = false;
  state.openComments.mockClear();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Game discussion tab", () => {
  it("selects the first post by default and moves the comments panel to the clicked post", () => {
    renderScreen();

    expect(screen.getByTestId("discussion-composer")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Community posts" }),
    ).toBeTruthy();

    const cards = screen.getAllByTestId("discussion-post-card");
    expect(cards).toHaveLength(2);
    expect(cards[0].getAttribute("data-selected")).toBe("true");
    expect(cards[1].getAttribute("data-selected")).toBe("false");
    expect(screen.getByTestId("discussion-comment").textContent).toBe(
      "comment for p1",
    );

    fireEvent.click(screen.getAllByTestId("discussion-post-comments")[1]);

    expect(state.openComments).not.toHaveBeenCalled();
    expect(
      screen
        .getAllByTestId("discussion-post-card")[1]
        .getAttribute("data-selected"),
    ).toBe("true");
    expect(screen.getByTestId("discussion-comment").textContent).toBe(
      "comment for p2",
    );
  });

  it("keeps the comments modal on mobile and hides the side panel", () => {
    state.onMobile = true;
    renderScreen();

    expect(screen.queryByTestId("discussion-comment")).toBeNull();
    expect(screen.queryByText("Comments in this post")).toBeNull();
    // Without the side panel there is no selection to highlight.
    for (const card of screen.getAllByTestId("discussion-post-card")) {
      expect(card.getAttribute("data-selected")).toBe("false");
    }

    fireEvent.click(screen.getAllByTestId("discussion-post-comments")[0]);

    expect(state.openComments).toHaveBeenCalledWith("p1");
  });
});
