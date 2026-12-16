// @vitest-environment jsdom
import React from "react";
import type { PropsWithChildren, ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@repo/locales";
import {
  CapturesService,
  GameRepositoryService,
  type CaptureResponseDto,
  type GameCapturesSummaryResponseDto,
  type PaginatedCapturesResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { capturesKeys } from "../../../../../packages/ui/src/components/captures/hooks/captureQueryKeys";
import { useGameCapturesSummary } from "../../../../../packages/ui/src/components/captures/hooks/useGameCapturesSummary";
import { useInfiniteGameCaptures } from "../../../../../packages/ui/src/components/captures/hooks/useInfiniteGameCaptures";
import { useSpoilerBlurPreference } from "../../../../../packages/ui/src/components/captures/hooks/useSpoilerBlurPreference";
import { GameInfoCapturesScreen } from "../../../../../packages/ui/src/components/game/info/captures/GameInfoCapturesScreen";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";

const state = vi.hoisted(() => ({
  viewerId: "viewer-1" as string | undefined,
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({
    useUserId: () => state.viewerId,
  }),
);

const LinkPresenter = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>
    {children as ReactNode}
  </a>
);

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <I18nProvider language="en">
        <MantineProvider>
          <QueryClientProvider client={client}>
            <UIProvider
              hooks={{
                useRouter: () => ({
                  pathname: "/game/42",
                  asPath: "/game/42",
                  back: vi.fn(),
                  push: vi.fn(),
                  query: new URLSearchParams(),
                }),
              }}
              presenters={{ Link: LinkPresenter }}
            >
              {children}
            </UIProvider>
          </QueryClientProvider>
        </MantineProvider>
      </I18nProvider>
    );
  };
}

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity },
      mutations: { retry: false },
    },
  });
}

function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "author-1",
    gameId: 42,
    storageKey: "captures/one.png",
    imageUrl: "https://cdn.test/captures/one.png",
    originalFilename: "one.png",
    originalFormat: "png",
    mimeType: "image/png",
    sizeBytes: 1024,
    width: 1920,
    height: 1080,
    moments: ["boss"],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: "public" as CaptureResponseDto["visibility"],
    source: "upload" as CaptureResponseDto["source"],
    likesCount: 2300,
    commentsCount: 12,
    savesCount: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 42, name: "Dishonored 2", coverUrl: null },
    author: {
      userId: "author-1",
      username: "ana.lima",
      avatarUrl: null,
      isSupporter: false,
    },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    ...overrides,
  };
}

function page(
  data: CaptureResponseDto[],
  nextCursor: string | null = null,
  hasNextPage = false,
): PaginatedCapturesResponseDto {
  return { data, nextCursor, hasNextPage };
}

function makeSummary(
  overrides: Partial<GameCapturesSummaryResponseDto> = {},
): GameCapturesSummaryResponseDto {
  return {
    total: 2,
    spoilerHiddenCount: 1,
    viewerPlaytimeMinutes: 32 * 60,
    moments: [
      { moment: "boss" as never, count: 8 },
      { moment: "endgame" as never, count: 3 },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  state.viewerId = "viewer-1";
  window.localStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "https://cdn.example.com",
    serverUrl: "https://api.example.com",
    searchUrl: "https://search.example.com",
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useInfiniteGameCaptures", () => {
  it("pages the trending sort with an offset and keeps the game keys", async () => {
    const first = makeCapture({ id: "trending-1" });
    const second = makeCapture({ id: "trending-2" });
    const spy = vi
      .spyOn(CapturesService, "capturesControllerFindAllForGameV1")
      .mockResolvedValueOnce(page([first], null, true))
      .mockResolvedValueOnce(page([second]));

    const { result } = renderHook(
      () =>
        useInfiniteGameCaptures({
          gameId: 42,
          moment: "boss",
          sort: "trending",
        }),
      { wrapper: wrapperFor(createClient()) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.queryKey).toEqual([
      "captures",
      "game",
      42,
      "viewer-1",
      { moment: "boss", sort: "trending", limit: 24 },
    ]);
    expect(spy).toHaveBeenNthCalledWith(
      1,
      42,
      "boss",
      "trending",
      undefined,
      0,
      24,
    );

    await act(async () => {
      await result.current.fetchNextPage();
    });

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(spy).toHaveBeenNthCalledWith(
      2,
      42,
      "boss",
      "trending",
      undefined,
      1,
      24,
    );
    expect(result.current.data?.pages[1]?.data).toEqual([second]);
    expect(result.current.hasNextPage).toBe(false);
  });

  it("pages newest and most liked with the returned cursor", async () => {
    const spy = vi
      .spyOn(CapturesService, "capturesControllerFindAllForGameV1")
      .mockResolvedValueOnce(page([makeCapture()], "cursor-2", true))
      .mockResolvedValueOnce(page([makeCapture({ id: "capture-2" })]))
      .mockResolvedValue(page([makeCapture({ id: "liked-1" })]));

    const { result } = renderHook(
      () => useInfiniteGameCaptures({ gameId: 42, sort: "newest" }),
      { wrapper: wrapperFor(createClient()) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.queryKey).toEqual([
      "captures",
      "game",
      42,
      "viewer-1",
      { moment: null, sort: "newest", limit: 24 },
    ]);
    expect(spy).toHaveBeenNthCalledWith(
      1,
      42,
      undefined,
      "newest",
      undefined,
      undefined,
      24,
    );

    await act(async () => {
      await result.current.fetchNextPage();
    });

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(spy).toHaveBeenNthCalledWith(
      2,
      42,
      undefined,
      "newest",
      "cursor-2",
      undefined,
      24,
    );

    spy.mockClear();
    const liked = renderHook(
      () => useInfiniteGameCaptures({ gameId: 42, sort: "most_liked" }),
      { wrapper: wrapperFor(createClient()) },
    );

    await waitFor(() => expect(liked.result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith(
      42,
      undefined,
      "most_liked",
      undefined,
      undefined,
      24,
    );
  });

  it("stays disabled without a valid game id", async () => {
    const spy = vi.spyOn(CapturesService, "capturesControllerFindAllForGameV1");

    const { result } = renderHook(
      () => useInfiniteGameCaptures({ gameId: undefined }),
      { wrapper: wrapperFor(createClient()) },
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("useGameCapturesSummary", () => {
  it("uses the game summary key and reads the viewer-specific totals", async () => {
    const summary = makeSummary();
    const spy = vi
      .spyOn(CapturesService, "capturesControllerGetGameSummaryV1")
      .mockResolvedValue(summary);

    const { result } = renderHook(() => useGameCapturesSummary(42), {
      wrapper: wrapperFor(createClient()),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.queryKey).toEqual(
      capturesKeys.gameSummary(42, "viewer-1"),
    );
    expect(spy).toHaveBeenCalledWith(42);
    expect(result.current.data?.viewerPlaytimeMinutes).toBe(32 * 60);
  });
});

describe("useSpoilerBlurPreference", () => {
  it("defaults to on, persists per viewer and restores the stored value", async () => {
    const { result } = renderHook(() => useSpoilerBlurPreference("viewer-1"), {
      wrapper: wrapperFor(createClient()),
    });

    await waitFor(() => expect(result.current[0]).toBe(true));

    act(() => result.current[1](false));

    expect(result.current[0]).toBe(false);
    expect(
      window.localStorage.getItem("gn-captures-spoiler-blur:viewer-1"),
    ).toBe("0");

    window.localStorage.setItem("gn-captures-spoiler-blur:viewer-2", "0");
    const otherViewer = renderHook(() => useSpoilerBlurPreference("viewer-2"), {
      wrapper: wrapperFor(createClient()),
    });

    await waitFor(() => expect(otherViewer.result.current[0]).toBe(false));
  });
});

describe("GameInfoCapturesScreen", () => {
  it("renders the summary, the spoiler veil and drops the blur when the switch is off", async () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    });

    const visible = makeCapture({
      id: "visible-1",
      moments: ["boss"],
      playtimeMinutesAtCapture: 18 * 60,
    });
    const spoiler = makeCapture({
      id: "spoiler-1",
      moments: ["endgame"],
      isSpoiler: true,
      viewerShouldBlur: true,
      spoilerThresholdMinutes: 40 * 60,
      viewerPlaytimeMinutes: 32 * 60,
    });

    vi.spyOn(
      GameRepositoryService,
      "gameRepositoryControllerFindOneByIdV1",
    ).mockResolvedValue({
      id: 42,
      name: "Dishonored 2",
    } as never);
    vi.spyOn(
      CapturesService,
      "capturesControllerGetGameSummaryV1",
    ).mockResolvedValue(makeSummary());
    vi.spyOn(
      CapturesService,
      "capturesControllerFindAllForGameV1",
    ).mockResolvedValue(page([visible, spoiler]));

    render(<GameInfoCapturesScreen gameId={42} />, {
      wrapper: wrapperFor(createClient()),
    });

    await screen.findByText("2 captures");
    expect(screen.getByText("· 1 hidden for spoiler")).toBeTruthy();
    expect(screen.getByText("Spoiler · Endgame")).toBeTruthy();
    expect(screen.getByText("After 40 h · you're at 32 h")).toBeTruthy();
    expect(screen.getByText("Boss · 18 h played")).toBeTruthy();
    expect(screen.getByText("Share a moment")).toBeTruthy();
    expect(screen.getByText("Most captured moments")).toBeTruthy();

    const switches = screen.getAllByRole("switch");
    act(() => {
      fireEvent.click(switches[0]);
    });

    await waitFor(() =>
      expect(screen.queryByText("Spoiler · Endgame")).toBeNull(),
    );
    expect(
      window.localStorage.getItem("gn-captures-spoiler-blur:viewer-1"),
    ).toBe("0");
  });

  it("keeps the context badge and showcase pin in one bounded row on the phone masonry", async () => {
    const pinned = makeCapture({
      id: "pinned-1",
      moments: ["boss"],
      playtimeMinutesAtCapture: 18 * 60,
      isPinnedInShowcase: true,
    });

    vi.spyOn(
      GameRepositoryService,
      "gameRepositoryControllerFindOneByIdV1",
    ).mockResolvedValue({
      id: 42,
      name: "Dishonored 2",
    } as never);
    vi.spyOn(
      CapturesService,
      "capturesControllerGetGameSummaryV1",
    ).mockResolvedValue(makeSummary({ total: 1, spoilerHiddenCount: 0 }));
    vi.spyOn(
      CapturesService,
      "capturesControllerFindAllForGameV1",
    ).mockResolvedValue(page([pinned]));

    const { container } = render(<GameInfoCapturesScreen gameId={42} />, {
      wrapper: wrapperFor(createClient()),
    });

    await screen.findByText("1 capture");

    const contextRow = container.querySelector(
      '[data-slot="game-capture-context"]',
    );
    const pin = screen.getByRole("img", { name: "Pinned to showcase" });
    expect(contextRow).toBeTruthy();
    expect(contextRow?.textContent).toContain("Boss · 18 h played");
    expect(contextRow?.contains(pin)).toBe(true);

    const masonry = container.querySelector(
      '[data-slot="game-captures-masonry"]',
    );
    expect(masonry?.className).toContain("columns-2");
    expect(masonry?.className).toContain("max-sm:-mx-4");
    expect(masonry?.className).toContain("lg:columns-3");
  });
});
