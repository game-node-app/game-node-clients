import type { ReactElement, ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CapturesService,
  FeedService,
  FollowService,
  ProfileService,
  TranslationsService,
  type CaptureFeedGroupDto,
  type CaptureResponseDto,
  type FeedItemDto,
  type FeedPostDto,
} from "@repo/wrapper/server";
import { I18nProvider } from "@repo/locales";
import { vi } from "vitest";
import { render } from "@testing-library/react";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import type { RouterHookProps } from "../../../../../packages/ui/src/util/link";

export const IMAGE_URL = "https://cdn.test/captures/one.png";

export function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "author-1",
    storageKey: "captures/one.png",
    imageUrl: IMAGE_URL,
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

export function makeGroup(
  captures: CaptureResponseDto[],
  overrides: Partial<CaptureFeedGroupDto> = {},
): CaptureFeedGroupDto {
  const first = captures[0];
  return {
    id: "group-1",
    author: {
      userId: first?.profileUserId ?? "author-1",
      username: "alice",
      avatarUrl: null,
      isSupporter: false,
    },
    game: first?.game ?? { id: 1, name: "Outer Wilds", coverUrl: null },
    createdAt: "2026-01-01T00:00:00.000Z",
    playtimeMinutesAtCapture: 600,
    captures,
    ...overrides,
  };
}

export function makePost(
  overrides: Partial<FeedPostDto> & { id: string },
): FeedPostDto {
  return {
    content: "<p>Conteúdo da postagem</p>",
    profileUserId: "author-1",
    gameId: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    author: {
      userId: "author-1",
      username: "alice",
      avatarUrl: null,
      isSupporter: false,
    },
    game: { id: 1, name: "Outer Wilds", coverUrl: null },
    playtimeMinutesAtPost: 600,
    captures: [],
    likesCount: 0,
    commentsCount: 0,
    isLiked: false,
    likedByFollowing: [],
    ...overrides,
  };
}

export function makePostItem(
  overrides: Partial<FeedPostDto> & { id: string },
): FeedItemDto {
  const post = makePost(overrides);
  return {
    type: "post" as FeedItemDto.type,
    id: `post-${post.id}`,
    createdAt: post.createdAt,
    post,
    captureGroup: null,
  };
}

export function makeCaptureItem(group: CaptureFeedGroupDto): FeedItemDto {
  return {
    type: "captures" as FeedItemDto.type,
    id: `captures-${group.id}`,
    createdAt: group.createdAt,
    post: null,
    captureGroup: group,
  };
}

const MockLink = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

const MockModal = ({ opened, children }: ModalComponentProps) =>
  opened ? (
    <div role="dialog" data-testid="mock-modal">
      {children}
    </div>
  ) : null;

export interface FeedTestRouter {
  pathname: string;
  asPath: string;
  back: ReturnType<typeof vi.fn>;
  push: ReturnType<typeof vi.fn>;
  query: URLSearchParams;
}

export function makeRouter(pathname = "/explore"): FeedTestRouter {
  return {
    pathname,
    asPath: pathname,
    back: vi.fn(),
    push: vi.fn(async () => undefined),
    query: new URLSearchParams(),
  };
}

export function renderFeed(
  ui: ReactNode,
  options: {
    client?: QueryClient;
    router?: FeedTestRouter;
    locale?: "en" | "pt-BR";
    authPath?: string;
  } = {},
): {
  client: QueryClient;
  router: FeedTestRouter;
  container: HTMLElement;
  getByAltText: (text: string | RegExp) => HTMLElement;
} {
  const client =
    options.client ??
    new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false },
      },
    });
  const router = options.router ?? makeRouter();
  const tree = render(
    <QueryClientProvider client={client}>
      <MantineProvider>
        <I18nProvider language={options.locale ?? "pt-BR"}>
          <UIProvider
            presenters={{ Link: MockLink, Modal: MockModal }}
            hooks={{
              useRouter: () => router as unknown as RouterHookProps,
              ...(options.authPath ? { authPath: options.authPath } : {}),
            }}
          >
            {ui as ReactElement}
          </UIProvider>
        </I18nProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );
  return {
    client,
    router,
    container: tree.container,
    getByAltText: tree.getByAltText as (text: string | RegExp) => HTMLElement,
  };
}

export function mockBaseServices() {
  vi.spyOn(
    ProfileService,
    "profileControllerFindManyByIdsV1",
  ).mockImplementation((async ({ userIds }) =>
    userIds.map((userId) => ({
      userId,
      username: `user-${userId}`,
      slug: null,
      avatar: null,
      roles: [],
    }))) as never);
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockImplementation(
    (async (userId) => ({
      userId,
      username: `user-${userId}`,
      slug: null,
      avatar: null,
      roles: [],
    })) as never,
  );
  vi.spyOn(
    TranslationsService,
    "translationControllerGetPreferencesV1",
  ).mockResolvedValue({ autoTranslate: false, keepOriginal: [] } as never);
  vi.spyOn(
    TranslationsService,
    "translationControllerFindTranslationsV1",
  ).mockResolvedValue([] as never);
  vi.spyOn(
    FollowService,
    "followControllerGetFollowerStatusV1",
  ).mockResolvedValue({ isFollowing: false } as never);
  vi.spyOn(FeedService, "feedControllerGetHighlightsV1").mockResolvedValue({
    games: [],
    authors: [],
  });
  vi.spyOn(CapturesService, "capturesControllerGetQuotaV1").mockResolvedValue({
    usedBytes: 245 * 1024 * 1024,
    limitBytes: 1024 * 1024 * 1024,
    totalCaptures: 48,
    isSupporter: false,
  } as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerFindAllForUserV1",
  ).mockResolvedValue({
    data: [],
    nextCursor: null,
    hasNextPage: false,
  } as never);
}

export function stubBrowserEnvironment() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => true),
  })) as never;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
      root = null;
      rootMargin = "";
      thresholds = [];
    },
  );
}
