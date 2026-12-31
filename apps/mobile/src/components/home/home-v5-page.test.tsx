// @vitest-environment jsdom
import React from "react";
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setupDom } from "../mcp/testUtils";
import HomePage from "../../pages/home";

const mocks = vi.hoisted(() => ({
  experience: "default",
  userId: undefined as string | undefined,
  sessionPending: false,
  userName: "Nina",
  libraryTotal: undefined as number | undefined,
  libraryLoading: false,
  trendingFallback: false,
  openUpload: vi.fn(),
  contentStyle: undefined as Record<string, string> | undefined,
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@/components/general/AppPage.tsx", () => ({
  AppPage: ({
    children,
    topbar,
    contentProps,
  }: {
    children?: ReactNode;
    topbar?: ReactNode;
    contentProps?: { style?: Record<string, string> };
  }) => {
    mocks.contentStyle = contentProps?.style;
    const topbarElement = topbar as { props?: { state?: string } } | undefined;
    return (
      <div
        data-testid="app-page"
        data-topbar-state={topbarElement?.props?.state}
      >
        {topbar}
        <main>{children}</main>
      </div>
    );
  },
}));

vi.mock("@/components/captures/useMobileCaptureUpload", () => ({
  useMobileCaptureUpload: () => ({
    openUpload: mocks.openUpload,
    modals: null,
  }),
}));

vi.mock("@/components/home/HomeActivityShelf", () => ({
  HomeActivityShelf: () => null,
}));

vi.mock("@ionic/react", () => ({
  useIonViewWillEnter: () => {},
  IonButton: ({
    children,
    onClick,
    "aria-label": ariaLabel,
  }: {
    children?: ReactNode;
    onClick?: () => void;
    "aria-label"?: string;
  }) => (
    <button type="button" onClick={onClick} aria-label={ariaLabel}>
      {children}
    </button>
  ),
  IonRefresher: ({ children }: { children?: ReactNode }) => <>{children}</>,
  IonRefresherContent: () => null,
}));

vi.mock("@repo/ui", async () => {
  const React = await import("react");
  const slot = (section: string, extra: Record<string, unknown> = {}) =>
    React.createElement("span", {
      "data-section": section,
      ...extra,
    });

  return {
    authClient: {
      useSession: () => ({
        data: mocks.userId
          ? {
              user: {
                id: mocks.userId,
                name: mocks.userName,
                email: "nina@example.com",
              },
            }
          : null,
        isPending: mocks.sessionPending,
      }),
    },
    useUserId: () => mocks.userId,
    useAppExperience: () => mocks.experience,
    useAuthPath: () => "/m/auth",
    useRouter: () => ({
      pathname: "/home",
      asPath: "/home",
      back: vi.fn(),
      push: vi.fn(),
      query: new URLSearchParams(),
    }),
    useLibrarySummary: () => ({
      data:
        mocks.libraryTotal == null ? undefined : { total: mocks.libraryTotal },
      isLoading: mocks.libraryLoading,
      isError: false,
    }),
    useHomeV5HeroFocus: () => ({
      isTrendingFallback: mocks.trendingFallback,
    }),
    cn: (...classes: Array<string | false | undefined>) =>
      classes.filter(Boolean).join(" "),
    Link: ({
      href,
      absolute: _absolute,
      children,
      ...rest
    }: {
      href: string;
      absolute?: boolean;
      children?: ReactNode;
      [key: string]: unknown;
    }) => React.createElement("a", { href, ...rest }, children),
    GameNodeLogo: (props: Record<string, unknown>) =>
      React.createElement("span", {
        "data-slot": "wordmark",
        className: props.className,
      }),
    UserAvatar: (props: { userId?: string }) =>
      React.createElement("span", {
        "data-slot": "avatar",
        "data-user": props.userId,
      }),
    BackToTopButton: () => null,
    buildPresenterComponent: (key: string) => () =>
      key === "HomeReleases" ? slot("releases") : null,
    CapturesFeedPageView: () => null,
    HomeView: () => null,
    HomeEventsSection: ({ layout }: { layout?: string }) =>
      slot("events", { "data-layout": layout }),
    HomeV5Activity: ({ layout }: { layout?: string }) =>
      slot("activity", { "data-layout": layout }),
    HomeV5Blog: ({
      layout,
      placement,
    }: {
      layout?: string;
      placement?: string;
    }) =>
      slot("blog", {
        "data-layout": layout,
        "data-placement": placement,
      }),
    HomeV5RecentReviews: () => slot("reviews"),
    HomeV5BringGames: ({ layout }: { layout?: string }) =>
      slot("bring-games", { "data-layout": layout }),
    HomeV5Captures: ({
      layout,
      onUpload,
    }: {
      layout?: string;
      onUpload?: () => void;
    }) =>
      React.createElement("span", {
        "data-section": "captures",
        "data-layout": layout,
        "data-has-upload": String(typeof onUpload === "function"),
      }),
    HomeV5ContextualShortcut: ({ layout }: { layout?: string }) =>
      slot("shortcut", { "data-layout": layout }),
    HomeDailyTeasers: () => null,
    HomeV5DailyCard: ({ layout }: { layout?: string }) =>
      slot("daily", { "data-layout": layout }),
    HomeV5DailyRanking: ({ layout }: { layout?: string }) =>
      slot("daily-ranking", { "data-layout": layout }),
    HomeV5FirstVisitHero: ({ layout }: { layout?: string }) =>
      slot("first-visit-hero", { "data-layout": layout }),
    HomeV5Guild: ({ layout }: { layout?: string }) =>
      slot("guild", { "data-layout": layout }),
    HomeV5Hero: ({ layout }: { layout?: string }) =>
      slot("hero", { "data-layout": layout }),
    HomeV5Trending: ({
      layout,
      hidden,
    }: {
      layout?: string;
      hidden?: boolean;
    }) =>
      slot("trending", {
        "data-layout": layout,
        "data-hidden": String(!!hidden),
      }),
    HomeV5VisitorHero: ({ layout }: { layout?: string }) =>
      slot("visitor-hero", { "data-layout": layout }),
    HomeV5WhatToPlay: ({ layout }: { layout?: string }) =>
      slot("what-to-play", { "data-layout": layout }),
    OnboardingHomeHeader: () => null,
    RecentBlogPostsCarousel: () => null,
    ReleaseStrip: () => null,
    TrendingGamesList: () => null,
    TrendingReviewCarousel: () => null,
    WhatToPlayHomeBlock: () => null,
  };
});

const renderHome = () =>
  render(<HomePage />, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MantineProvider>
        <QueryClientProvider
          client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
          }
        >
          {children}
        </QueryClientProvider>
      </MantineProvider>
    ),
  });

const sections = () =>
  Array.from(document.querySelectorAll("[data-section]")).map((node) =>
    node.getAttribute("data-section"),
  );

beforeEach(() => {
  setupDom();
  mocks.experience = "default";
  mocks.userId = undefined;
  mocks.sessionPending = false;
  mocks.userName = "Nina";
  mocks.libraryTotal = undefined;
  mocks.libraryLoading = false;
  mocks.trendingFallback = false;
  mocks.contentStyle = undefined;
  mocks.openUpload.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("mobile Home V5 composition", () => {
  it("composes the visitor page in M2 order with the wordmark topbar", () => {
    renderHome();

    expect(sections()).toEqual([
      "visitor-hero",
      "trending",
      "events",
      "daily-ranking",
      "bring-games",
      "captures",
      "reviews",
      "guild",
      "blog",
      "activity",
      "releases",
    ]);
    expect(
      document
        .querySelectorAll("[data-section]")[0]
        ?.getAttribute("data-layout"),
    ).toBe("mobile");

    const topbar = document.querySelector("[data-home-v5-topbar]");
    expect(topbar?.getAttribute("data-home-v5-topbar")).toBe("visitor");
    expect(topbar?.querySelector("[data-slot='wordmark']")).toBeTruthy();
    const login = screen.getByText("actions.login");
    expect(login.getAttribute("href")).toBe(
      `/m/auth?redirectTo=${encodeURIComponent("/home")}`,
    );
    expect(
      topbar
        ?.querySelector("a[aria-label='common.search']")
        ?.getAttribute("href"),
    ).toBe("/search");
    expect(
      screen.queryByRole("button", {
        name: "captures.common.uploadShort",
      }),
    ).toBeNull();

    expect(mocks.contentStyle?.["--padding-top"]).toBe(
      "var(--gn-home-v5-top-space)",
    );
    expect(mocks.contentStyle?.["--console-backdrop-pull"]).toBe(
      "var(--gn-home-v5-top-space)",
    );
  });

  it("composes M1 for a signed-in user with 5+ library games and hides repeated trending", () => {
    mocks.userId = "user-1";
    mocks.libraryTotal = 12;
    renderHome();

    expect(sections()).toEqual([
      "hero",
      "daily",
      "events",
      "what-to-play",
      "guild",
      "shortcut",
      "trending",
      "captures",
      "reviews",
      "blog",
      "activity",
      "releases",
    ]);

    const topbar = document.querySelector("[data-home-v5-topbar]");
    expect(topbar?.getAttribute("data-home-v5-topbar")).toBe("signedIn");
    expect(topbar?.querySelector("[data-slot='avatar']")).toBeTruthy();
    expect(
      topbar?.querySelector("[data-slot='avatar']")?.getAttribute("data-user"),
    ).toBe("user-1");
    const camera = screen.getByRole("button", {
      name: "captures.common.uploadShort",
    });
    fireEvent.click(camera);
    expect(mocks.openUpload).toHaveBeenCalledTimes(1);

    expect(
      document
        .querySelector("[data-section='trending']")
        ?.getAttribute("data-hidden"),
    ).toBe("false");
    expect(
      document
        .querySelector("[data-section='captures']")
        ?.getAttribute("data-has-upload"),
    ).toBe("true");
  });

  it("passes the hero trending fallback to the trending section", () => {
    mocks.userId = "user-1";
    mocks.libraryTotal = 12;
    mocks.trendingFallback = true;
    renderHome();

    expect(
      document
        .querySelector("[data-section='trending']")
        ?.getAttribute("data-hidden"),
    ).toBe("true");
  });

  it("composes M3 for a signed-in user with fewer than 5 library games", () => {
    mocks.userId = "user-1";
    mocks.libraryTotal = 2;
    renderHome();

    expect(sections()).toEqual([
      "first-visit-hero",
      "daily",
      "events",
      "guild",
      "shortcut",
      "trending",
      "captures",
      "reviews",
      "blog",
      "activity",
      "releases",
    ]);

    const topbar = document.querySelector("[data-home-v5-topbar]");
    expect(topbar?.getAttribute("data-home-v5-topbar")).toBe("firstVisit");
    expect(topbar?.textContent).toContain("N");
    expect(topbar?.querySelector("[data-slot='avatar']")).toBeNull();
    expect(topbar?.querySelector("a[aria-label='common.search']")).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: "captures.common.uploadShort",
      }),
    ).toBeNull();
  });

  it("renders a neutral skeleton while the session is loading", () => {
    mocks.sessionPending = true;
    renderHome();

    expect(screen.getByTestId("home-v5-skeleton")).toBeTruthy();
    expect(sections()).toEqual([]);
    expect(
      document
        .querySelector("[data-home-v5-topbar]")
        ?.getAttribute("data-home-v5-topbar"),
    ).toBe("loading");
  });

  it("renders the hero and keeps it mounted while the library summary loads", () => {
    mocks.userId = "user-1";
    mocks.libraryLoading = true;
    const { rerender } = renderHome();

    expect(screen.queryByTestId("home-v5-skeleton")).toBeNull();
    expect(screen.getByTestId("home-v5-sections-skeleton")).toBeTruthy();
    expect(sections()).toEqual(["hero"]);
    const hero = document.querySelector("[data-section='hero']");
    // Its dialogs would close if the library turns out to be a small one.
    expect(hero?.closest("[inert]")).toBeTruthy();
    expect(
      document
        .querySelector("[data-home-v5-topbar]")
        ?.getAttribute("data-home-v5-topbar"),
    ).toBe("loading");

    mocks.libraryLoading = false;
    mocks.libraryTotal = 12;
    rerender(<HomePage />);

    expect(document.querySelector("[data-section='hero']")).toBe(hero);
    expect(hero?.closest("[inert]")).toBeNull();
    expect(screen.queryByTestId("home-v5-sections-skeleton")).toBeNull();
    expect(sections()).toContain("daily");
  });
});
