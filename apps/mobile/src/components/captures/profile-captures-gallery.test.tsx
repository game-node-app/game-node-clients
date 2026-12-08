// @vitest-environment jsdom
/* global IntersectionObserverCallback, IntersectionObserverInit */
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CapturesService,
  type CaptureResponseDto,
  type PaginatedCapturesResponseDto,
  type ProfileResponseDto,
  ProfileService,
  type UserCapturesSummaryResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileCapturesGalleryView } from "../../../../../packages/ui/src/components/captures/gallery/ProfileCapturesGalleryView";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";

const { useSession } = vi.hoisted(() => ({
  useSession: vi.fn<
    [],
    {
      isPending: boolean;
      data: { user: { id: string } } | null;
    }
  >(),
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@repo/locales", () => {
  const messages: Record<string, string> = {
    "actions.retry": "Retry",
    "actions.showMore": "Show more",
    "captures.common.loading": "Loading",
    "captures.common.title": "Captures",
    "captures.common.upload": "Upload",
    "captures.common.unknownGame": "No game",
  };

  const translate = (key: string, values?: Record<string, unknown>): string => {
    const template = messages[key] ?? key;

    return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
      String(values?.[name] ?? ""),
    );
  };

  return {
    useI18nContext: () => ({ language: "en" }),
    useTranslation: () => ({ t: translate }),
  };
});

const PresenterLink = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "u1",
    storageKey: "captures/one.png",
    imageUrl: "https://cdn.test/captures/one.png",
    originalFilename: "one.png",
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
    likesCount: 12,
    commentsCount: 3,
    savesCount: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 1, name: "Outer Wilds", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    ...overrides,
  };
}

function makeSummary(
  overrides: Partial<UserCapturesSummaryResponseDto> = {},
): UserCapturesSummaryResponseDto {
  return {
    totalCaptures: 61,
    totalGames: 1,
    totalLikes: 12,
    showcaseCount: 1,
    firstCaptureAt: "2024-03-01T00:00:00.000Z",
    palette: [],
    topMoments: [],
    mostPhotographedGame: null,
    gamesBreakdown: [],
    ...overrides,
  };
}

function mockGalleryServices(
  captures: ReturnType<typeof vi.spyOn>,
  summary: UserCapturesSummaryResponseDto = makeSummary(),
) {
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    userId: "u1",
    username: "alice",
  } as unknown as ProfileResponseDto);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetUserSummaryV1",
  ).mockResolvedValue(summary);
  vi.spyOn(
    CapturesService,
    "capturesAlbumsControllerListUserAlbumsV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    CapturesService,
    "capturesControllerFindAllForUserV1",
  ).mockImplementation(captures as never);
}

function renderGallery() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MantineProvider>
          <UIProvider
            presenters={{ Link: PresenterLink }}
            hooks={{
              useRouter: () => ({
                pathname: "/profile/u1/captures",
                asPath: "/profile/u1/captures",
                back: () => {},
                push: async () => {},
                query: new URLSearchParams(),
              }),
            }}
          >
            {children}
          </UIProvider>
        </MantineProvider>
      </QueryClientProvider>
    );
  }

  return render(
    <Wrapper>
      <ProfileCapturesGalleryView userId="u1" onOpenViewer={vi.fn()} />
    </Wrapper>,
  );
}

function stubIntersectionObserver() {
  const observers: Array<{
    callback: IntersectionObserverCallback;
    target: Element | null;
    options?: IntersectionObserverInit;
  }> = [];
  class MockIntersectionObserver {
    private record: (typeof observers)[number];
    constructor(
      callback: IntersectionObserverCallback,
      options?: IntersectionObserverInit,
    ) {
      this.record = { callback, target: null, options };
      observers.push(this.record);
    }
    observe = (target: Element) => {
      this.record.target = target;
    };
    disconnect = vi.fn();
    unobserve = vi.fn();
    takeRecords = () => [];
    root = null;
    rootMargin = "";
    thresholds = [];
  }
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

  return observers;
}

beforeEach(() => {
  useSession.mockReturnValue({
    data: { user: { id: "u1" } },
    isPending: false,
  });
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("profile captures gallery pagination", () => {
  it("fills the first page with the gallery page size instead of the grid default", async () => {
    const page: PaginatedCapturesResponseDto = {
      data: [makeCapture({ id: "page-1-cap", caption: "First page shot" })],
      nextCursor: null,
      hasNextPage: false,
    };
    const findAll = vi.fn().mockResolvedValue(page);
    mockGalleryServices(findAll);

    renderGallery();

    expect(
      await screen.findByRole("button", { name: "First page shot" }),
    ).toBeTruthy();
    expect(findAll).toHaveBeenNthCalledWith(
      1,
      "u1",
      undefined,
      undefined,
      undefined,
      undefined,
      "newest",
      undefined,
      undefined,
      60,
      undefined,
    );
  });

  it("auto-loads the next page on scroll intersection instead of a Show more button", async () => {
    const observers = stubIntersectionObserver();
    const firstPage: PaginatedCapturesResponseDto = {
      data: [makeCapture({ id: "page-1-cap", caption: "First page shot" })],
      nextCursor: "cursor-page-2",
      hasNextPage: true,
    };
    const secondPage: PaginatedCapturesResponseDto = {
      data: [makeCapture({ id: "page-2-cap", caption: "Second page shot" })],
      nextCursor: null,
      hasNextPage: false,
    };
    const findAll = vi
      .fn()
      .mockResolvedValueOnce(firstPage)
      .mockResolvedValueOnce(secondPage);
    mockGalleryServices(findAll);

    renderGallery();

    expect(
      await screen.findByRole("button", { name: "First page shot" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();

    // Wait for the rAF-deferred SimpleInfiniteLoader to mount and observe.
    await waitFor(() => {
      expect(observers.some((observer) => observer.target !== null)).toBe(true);
    });
    const activeObserver = observers.find(
      (observer) => observer.target !== null,
    )!;
    expect(activeObserver.options).toEqual(
      expect.objectContaining({ rootMargin: "0px 0px 100% 0px" }),
    );

    const target = activeObserver.target!;
    vi.spyOn(target, "getBoundingClientRect").mockReturnValue({
      top: 100,
      bottom: 120,
      left: 0,
      right: 100,
      width: 100,
      height: 20,
      x: 0,
      y: 100,
      toJSON: () => ({}),
    });

    await act(async () => {
      activeObserver.callback(
        [
          {
            isIntersecting: true,
            time: 600,
            target,
            rootBounds: {
              top: 0,
              bottom: 800,
              left: 0,
              right: 1000,
              width: 1000,
              height: 800,
              x: 0,
              y: 0,
              toJSON: () => ({}),
            },
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      );
    });

    expect(
      await screen.findByRole("button", { name: "Second page shot" }),
    ).toBeTruthy();
    expect(findAll).toHaveBeenNthCalledWith(
      2,
      "u1",
      undefined,
      undefined,
      undefined,
      undefined,
      "newest",
      "cursor-page-2",
      undefined,
      60,
      undefined,
    );
  });
});
