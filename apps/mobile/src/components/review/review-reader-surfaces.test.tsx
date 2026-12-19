// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CaptureResponseDto, type Review } from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { GameReviewCard } from "../../../../../packages/ui/src/components/game/info/review/GameReviewCard";
import { ReviewListItem } from "../../../../../packages/ui/src/components/review/view/ReviewListItem";
import { ProfileReviewListItem } from "../../../../../packages/ui/src/components/profile/review/ProfileReviewListItem";

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "user-1" }),
);
vi.mock(
  "../../../../../packages/ui/src/components/translation/hooks/useContentTranslation",
  () => ({
    useContentTranslation: ({ content }: { content: string | null }) => ({
      content,
      isAvailable: false,
      isShowingTranslation: false,
      sourceLanguage: null,
      locale: "pt-BR",
      viewKey: "original",
      animate: false,
      toggle: vi.fn(),
    }),
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerModal",
  () => ({ CaptureViewerModal: () => null }),
);
vi.mock(
  "../../../../../packages/ui/src/components/general/avatar/UserAvatar",
  () => ({ UserAvatar: () => <span data-slot="mock-avatar" /> }),
);
vi.mock(
  "../../../../../packages/ui/src/components/general/avatar/UserAvatarGroup",
  () => ({ UserAvatarGroup: () => <span data-slot="mock-avatar-group" /> }),
);
vi.mock(
  "../../../../../packages/ui/src/components/review/view/ReviewListItemComments",
  () => ({ ReviewListItemComments: () => null }),
);
vi.mock(
  "../../../../../packages/ui/src/components/review/view/ReviewListItemDropdownButton",
  () => ({ ReviewListItemDropdownButton: () => null }),
);
vi.mock(
  "../../../../../packages/ui/src/components/statistics/input/ItemLikesButton",
  () => ({ ItemLikesButton: () => null }),
);
vi.mock("../../../../../packages/ui/src/components/game/hooks/useGame", () => ({
  useGame: () => ({
    data: { id: 42, name: "Dishonored 2", cover: null },
  }),
}));
vi.mock(
  "../../../../../packages/ui/src/components/game/info/layout/GameStarRating",
  () => ({ GameStarRating: () => <span data-slot="mock-stars" /> }),
);
vi.mock(
  "../../../../../packages/ui/src/components/general/input/GameRating",
  () => ({ GameRating: () => <span data-slot="mock-rating" /> }),
);

function makeCapture(
  id: string,
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id,
    profileUserId: "user-1",
    storageKey: `captures/${id}.webp`,
    imageUrl: `https://cdn.test/captures/${id}.webp`,
    originalFilename: `${id}.webp`,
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
    ...overrides,
  };
}

const marker = (ids: string[]) =>
  `<div data-review-captures="${ids.join(",")}"></div>`;

function makeReview(
  id: string,
  content: string,
  captures: CaptureResponseDto[] = [],
): Review {
  return {
    id,
    content,
    rating: 4,
    gameId: 42,
    profileUserId: "user-1",
    game: { id: 42, name: "Dishonored 2", slug: "dishonored-2" },
    profile: { userId: "user-1", username: "Luna", slug: "luna" },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    captures,
  } as unknown as Review;
}

function renderWithProviders(
  ui: React.ReactElement,
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  }),
) {
  return render(
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <QueryClientProvider client={client}>
          <UIProvider
            presenters={{
              Link: ({ href, children, ...rest }) => (
                <a href={href} {...rest}>
                  {children}
                </a>
              ),
            }}
            hooks={{
              useRouter: () => ({
                pathname: "/",
                asPath: "/",
                back: vi.fn(),
                push: vi.fn(async () => {}),
                query: new URLSearchParams(),
              }),
            }}
          >
            {ui}
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );
}

beforeEach(() => {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { addEventListener: vi.fn(), removeEventListener: vi.fn() },
  });
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as never;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("review reader capture surfaces", () => {
  it("renders capture-only reviews in GameReviewCard", () => {
    const review = makeReview("review-1", marker(["cap-1", "cap-2"]), [
      makeCapture("cap-1"),
      makeCapture("cap-2"),
    ]);
    const view = renderWithProviders(<GameReviewCard review={review} />);
    const preview = view.container.querySelector(
      '[data-slot="review-capture-tile"]',
    );
    expect(preview).not.toBeNull();
    expect(
      preview?.querySelector('img[src="https://cdn.test/captures/cap-1.webp"]'),
    ).not.toBeNull();
    expect(
      view.container.querySelector('[data-slot="review-capture-more"]')
        ?.textContent,
    ).toContain("+1");
  });

  it("shows a staff role badge outside the author link in GameReviewCard and hides it for plain users", async () => {
    function seededClient(roles: string[]) {
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false, staleTime: Infinity } },
      });
      client.setQueryData(["userProfile", "user-1", "user-1"], {
        userId: "user-1",
        username: "Luna",
        roles,
      });
      return client;
    }

    const review = makeReview("review-role", "<p>Bom demais</p>");
    const staffView = renderWithProviders(
      <GameReviewCard review={review} />,
      seededClient(["admin"]),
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

    const plainView = renderWithProviders(
      <GameReviewCard review={makeReview("review-role-user", "<p>Bom demais</p>")} />,
      seededClient(["user"]),
    );
    expect(plainView.container.textContent).toContain("Luna");
    expect(plainView.queryByTestId("user-role-badge")).toBeNull();
  });

  it("renders review captures in the collection review list item", () => {
    const review = makeReview("review-2", marker(["cap-1", "cap-2"]), [
      makeCapture("cap-1"),
      makeCapture("cap-2"),
    ]);
    const view = renderWithProviders(<ReviewListItem review={review} />);
    expect(
      view.container.querySelector('[data-slot="review-capture-tile"]'),
    ).not.toBeNull();
    expect(
      view.container.querySelector('[data-slot="review-list-item-body"]'),
    ).toHaveAttribute("data-has-captures", "true");
  });

  it("renders review captures in ProfileReviewListItem", () => {
    const review = makeReview("review-3", marker(["cap-1"]), [
      makeCapture("cap-1"),
    ]);
    const view = renderWithProviders(<ProfileReviewListItem review={review} />);
    expect(
      view.container.querySelector('[data-slot="review-capture-tile"]'),
    ).not.toBeNull();
    expect(
      view.container.querySelector(
        'img[src="https://cdn.test/captures/cap-1.webp"]',
      ),
    ).not.toBeNull();
  });
});
