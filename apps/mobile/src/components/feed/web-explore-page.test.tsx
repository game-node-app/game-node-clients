// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedService } from "@repo/wrapper/server";

const mocks = vi.hoisted(() => ({
  router: {
    pathname: "/explore",
    asPath: "/explore",
    query: {} as Record<string, string | string[] | undefined>,
  },
  isMobile: false,
  userId: undefined as string | undefined,
  feedProps: undefined as
    | { layout?: string; postId?: string }
    | undefined,
  openGraphProps: undefined as Record<string, unknown> | undefined,
}));

vi.mock("next/router", () => ({ useRouter: () => mocks.router }));
vi.mock("@mantine/core", () => ({
  Stack: ({ children }: { children?: React.ReactNode }) => (
    <div data-slot="stack">{children}</div>
  ),
  Title: ({ children }: { children?: React.ReactNode }) => (
    <h1>{children}</h1>
  ),
}));
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("../../../../web/src/components/general/OpenGraph", () => ({
  OpenGraph: (props: Record<string, unknown>) => {
    mocks.openGraphProps = props;
    return null;
  },
}));
vi.mock("@repo/ui", async () => {
  const feed = await import(
    "../../../../../packages/ui/src/components/feed/hooks/useFeed"
  );
  const explore = await import(
    "../../../../../packages/ui/src/components/explore/util/exploreValue"
  );
  return {
    feedOptions: feed.feedOptions,
    getFeedQueryKey: feed.getFeedQueryKey,
    parseFeedPostId: feed.parseFeedPostId,
    hasExploreFilterQuery: explore.hasExploreFilterQuery,
    BackToTopButton: () => null,
    PageHeading: (props: { title: string }) => <h1>{props.title}</h1>,
    TitleExploreIcon: () => null,
    FeedPageView: (props: { layout?: string; postId?: string }) => {
      mocks.feedProps = props;
      return <div data-slot="feed-view" data-layout={props.layout} />;
    },
    useMediaQueryValue: () => mocks.isMobile,
    useUserId: () => mocks.userId,
  };
});

import ExplorePage, {
  getServerSideProps,
} from "../../../../web/src/pages/explore/index";

const POST_ID = "11111111-1111-4111-8111-111111111111";

function context(overrides: {
  query?: Record<string, string | string[] | undefined>;
  cookie?: string;
  resolvedUrl?: string;
  locale?: string;
} = {}) {
  return {
    query: overrides.query ?? {},
    resolvedUrl: overrides.resolvedUrl ?? "/explore",
    locale: overrides.locale ?? "en",
    req: { headers: { cookie: overrides.cookie } },
  } as never;
}

function dehydratedOf(result: Awaited<ReturnType<typeof getServerSideProps>>) {
  expect("props" in result).toBe(true);
  if (!("props" in result)) throw new Error("expected props");
  return JSON.parse(
    JSON.stringify((result.props as { dehydratedState: unknown }).dehydratedState),
  ) as { queries: { queryKey: unknown[] }[] };
}

let feedSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  mocks.router.query = {};
  mocks.isMobile = false;
  mocks.userId = undefined;
  mocks.feedProps = undefined;
  mocks.openGraphProps = undefined;
  feedSpy = vi
    .spyOn(FeedService, "feedControllerGetFeedV1")
    .mockResolvedValue({
      data: [],
      nextCursor: null,
      hasNextPage: false,
    } as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("web /explore page", () => {
  it("sets the head metadata and canonical URL without postId", () => {
    render(<ExplorePage />);

    expect(mocks.openGraphProps).toMatchObject({
      title: "feed.title",
      description: "feed.description",
      canonicalPath: "/explore",
    });
  });

  it.each([
    [false, "web"],
    [true, "mobile"],
  ])("passes layout %s -> %s to FeedPageView", (isMobile, layout) => {
    mocks.isMobile = isMobile;
    render(<ExplorePage />);

    expect(mocks.feedProps?.layout).toBe(layout);
    expect(screen.getByRole("heading")).toBeTruthy();
  });

  it.each([
    [POST_ID, POST_ID],
    ["not-a-uuid", undefined],
    ["", undefined],
    [["a", "b"], undefined],
  ])("validates postId %o as a UUID", (value, expected) => {
    mocks.router.query = { postId: value as string | string[] };
    render(<ExplorePage />);

    expect(mocks.feedProps?.postId).toBe(expected);
  });
});

describe("web /explore getServerSideProps", () => {
  it("prefetches the first anonymous feed page under the client key", async () => {
    const result = await getServerSideProps(context());
    const dehydrated = dehydratedOf(result);

    expect(feedSpy).toHaveBeenCalledTimes(1);
    expect(feedSpy).toHaveBeenCalledWith("all", 10, undefined, undefined);
    expect(dehydrated.queries.map((query) => query.queryKey)).toEqual([
      ["feed", "all", null, null],
    ]);
  });

  it("prefetches with a valid postId", async () => {
    const result = await getServerSideProps(
      context({
        query: { postId: POST_ID },
        resolvedUrl: `/explore?postId=${POST_ID}`,
      }),
    );
    const dehydrated = dehydratedOf(result);

    expect(feedSpy).toHaveBeenCalledWith("all", 10, undefined, POST_ID);
    expect(dehydrated.queries.map((query) => query.queryKey)).toEqual([
      ["feed", "all", null, POST_ID],
    ]);
  });

  it("does not prefetch with an invalid postId", async () => {
    await getServerSideProps(
      context({ query: { postId: "not-a-uuid" }, resolvedUrl: "/explore" }),
    );

    expect(feedSpy).toHaveBeenCalledWith("all", 10, undefined, undefined);
  });

  it.each([
    "better-auth.session_token=abc",
    "__Secure-better-auth.session_token=abc",
  ])(
    "does not prefetch anonymous likes for a signed-in session cookie (%s)",
    async (cookie) => {
      const result = await getServerSideProps(context({ cookie }));
      const dehydrated = dehydratedOf(result);

      expect(feedSpy).not.toHaveBeenCalled();
      expect(dehydrated.queries).toEqual([]);
    },
  );

  it("still renders the page when the feed API fails", async () => {
    feedSpy.mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await getServerSideProps(context());

    expect("redirect" in result).toBe(false);
    expect("props" in result).toBe(true);
    const dehydrated = dehydratedOf(result);
    expect(feedSpy).toHaveBeenCalledTimes(1);
    expect(dehydrated.queries).toEqual([]);
  });

  it("redirects legacy filter queries to /explore/games without prefetching", async () => {
    const result = await getServerSideProps(
      context({
        query: { genres: "4", period: "week" },
        resolvedUrl: "/explore?genres=4&period=week",
        locale: "pt-BR",
      }),
    );

    expect("redirect" in result && result.redirect).toEqual({
      destination: "/pt-BR/explore/games?genres=4&period=week",
      permanent: false,
    });
    expect(feedSpy).not.toHaveBeenCalled();
  });
});
