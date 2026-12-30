// @vitest-environment jsdom
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createMemoryHistory } from "history";
import { IonReactMemoryRouter } from "@ionic/react-router";
import { ProfileService } from "@repo/wrapper/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { setupDom } from "@/components/mcp/testUtils";

/**
 * Every page is stubbed so the test exercises the real route table
 * (`Tabs` + `getCommonRoutes`) without pulling in their data layers.
 * `not_found` itself is not stubbed: it renders through `AppPage`, and only
 * the shared view is replaced with a marker.
 */
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@repo/ui", () => ({
  cn: (...values: unknown[]) => values.filter(Boolean).join(" "),
  useAppExperience: () => "default",
  NotFoundView: ({
    homeHref,
    searchHref,
  }: {
    homeHref?: string;
    searchHref: string;
  }) => <div>{`not-found-view:${homeHref}:${searchHref}`}</div>,
}));

vi.mock("@/components/general/AppPage.tsx", () => ({
  AppPage: ({ title, children }: { title?: string; children?: ReactNode }) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

vi.mock("@/components/notifications/NotificationsIcon.tsx", () => ({
  default: () => null,
}));

vi.mock("@/components/sidebar/MobileSidebarMenu.tsx", () => ({
  MobileSidebarMenu: () => null,
}));

const PAGE_MODULES = [
  "explore",
  "explore_games",
  "home",
  "library/library",
  "notifications",
  "profile/profile",
  "wrapped/wrapped_home",
  "search.tsx",
  "auth",
  "mcp",
  "game",
  "profile/stats",
  "profile/review_list",
  "feats",
  "importer/importer",
  "importer/source",
  "activity",
  "activity/detail",
  "blog",
  "blog/detail",
  "blog/archive.tsx",
  "collection_entry.tsx",
  "preferences.tsx",
  "preferences_supporter",
  "awards/vote.tsx",
  "awards/nominees.tsx",
  "library/library_collections",
  "library/collection",
  "library/collection_reorder",
  "awards",
  "awards/result",
  "recap/recap_stats",
  "journal/journal_achievements",
  "journal/journal",
  "connection_callback",
  "daily",
  "daily/play",
  "daily/archive",
];

let findBySlug: ReturnType<typeof vi.spyOn>;

const NOT_FOUND_TEXT = "not-found-view:/:/search";

async function renderAt(path: string) {
  const { default: Tabs } = await import("../Tabs");
  const history = createMemoryHistory({ initialEntries: [path] });

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const view = render(
    <MantineProvider>
      <QueryClientProvider client={client}>
        <IonReactMemoryRouter history={history}>
          <Tabs />
        </IonReactMemoryRouter>
      </QueryClientProvider>
    </MantineProvider>,
  );
  return { ...view, history };
}

beforeEach(() => {
  setupDom();
  findBySlug = vi
    .spyOn(ProfileService, "profileControllerFindOneBySlugV1")
    .mockRejectedValue(new Error("Not found") as never);
});

beforeAll(() => {
  for (const page of PAGE_MODULES) {
    vi.doMock(`@/pages/${page}`, () => {
      const Page = ({ userId }: { userId?: string }) => (
        <div data-user={userId}>{`page:${page}`}</div>
      );
      // A few common routes import named page exports instead of defaults.
      return {
        default: Page,
        BlogPostsPage: Page,
        BlogPostDetailPage: Page,
        BlogPostsArchivePage: Page,
      };
    });
  }
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("mobile not-found route", () => {
  it("renders the not-found page for an unknown path", async () => {
    await renderAt("/this-does-not-exist");

    expect(await screen.findByText(NOT_FOUND_TEXT)).toBeTruthy();
    expect(screen.getByText("notFoundPage.title")).toBeTruthy();
    expect(screen.queryByText(/^page:/)).toBeNull();
  });

  it.each(["/bea-joga", "/home/bea-joga"])(
    "opens the profile a shared address at %s points to",
    async (path) => {
      findBySlug.mockResolvedValue({ userId: "user-1" } as never);
      const { history } = await renderAt(path);

      const page = await screen.findByText("page:profile/profile");
      expect(page.dataset.user).toBe("user-1");
      expect(findBySlug).toHaveBeenCalledWith("bea-joga");
      expect(history.location.pathname).toBe("/home/profile/user-1");
      expect(screen.queryByText(NOT_FOUND_TEXT)).toBeNull();
    },
  );

  it("does not look up a nested unknown path as a profile address", async () => {
    await renderAt("/home/unknown/path");

    expect(screen.getByText(NOT_FOUND_TEXT)).toBeTruthy();
    expect(findBySlug).not.toHaveBeenCalled();
  });

  it("does not render the not-found page for a known tab route", async () => {
    await renderAt("/home");

    expect(screen.getByText("page:home")).toBeTruthy();
    expect(screen.queryByText(NOT_FOUND_TEXT)).toBeNull();
  });

  it("opens Wrapped from the tab bar and remembers each tab's nested route", async () => {
    const { container, history } = await renderAt("/home/game/12");
    const wrapped = container.querySelector('ion-tab-button[tab="wrapped"]')!;
    const home = container.querySelector('ion-tab-button[tab="home"]')!;
    const clickTab = (tab: Element) =>
      fireEvent(tab, new CustomEvent("ionTabButtonClick"));

    clickTab(wrapped);
    expect(history.location.pathname).toBe("/wrapped");
    expect(screen.getByText("page:wrapped/wrapped_home")).toBeTruthy();
    act(() => history.push("/wrapped/preferences"));
    expect(screen.getByText("page:preferences.tsx")).toBeTruthy();
    expect(wrapped.getAttribute("href")).toBe("/wrapped/preferences");

    clickTab(home);
    expect(history.location.pathname).toBe("/home/game/12");
    clickTab(wrapped);
    expect(history.location.pathname).toBe("/wrapped/preferences");
  });

  it("keeps user profiles within the Wrapped tab", async () => {
    const { container } = await renderAt("/wrapped/profile/user-1");
    expect(screen.getByText("page:profile/profile")).toBeTruthy();
    expect(
      container
        .querySelector('ion-tab-button[tab="wrapped"]')
        ?.getAttribute("href"),
    ).toBe("/wrapped/profile/user-1");
  });

  it("hides the tab bar on a blog route opened from Wrapped", async () => {
    const { container } = await renderAt("/wrapped/blog");
    expect(screen.getByText("page:blog")).toBeTruthy();
    expect(
      container.querySelector("ion-tab-bar")?.getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it.each(["/home/wrapped", "/profile/wrapped"])(
    "redirects the old Wrapped entry at %s and preserves the period",
    async (path) => {
      const { history } = await renderAt(`${path}?period=year#top`);
      expect(history.location).toMatchObject({
        pathname: "/wrapped",
        search: "?period=year",
        hash: "#top",
      });
      expect(screen.getByText("page:wrapped/wrapped_home")).toBeTruthy();
    },
  );

  it("has no standalone profile route", async () => {
    await renderAt("/profile");
    expect(await screen.findByText(NOT_FOUND_TEXT)).toBeTruthy();
  });

  it("does not render the not-found page for a common nested route", async () => {
    await renderAt("/home/preferences");

    expect(screen.getByText("page:preferences.tsx")).toBeTruthy();
    expect(screen.queryByText(NOT_FOUND_TEXT)).toBeNull();
  });

  it("does not render the not-found page for a parameterized common route", async () => {
    await renderAt("/home/game/12");

    expect(screen.getByText("page:game")).toBeTruthy();
    expect(screen.queryByText(NOT_FOUND_TEXT)).toBeNull();
  });

  it("does not render the not-found page for a top-level route outside the tabs", async () => {
    await renderAt("/m/auth");

    expect(screen.getByText("page:auth")).toBeTruthy();
    expect(screen.queryByText(NOT_FOUND_TEXT)).toBeNull();
  });

  it("renders the games screen inside the current tab", async () => {
    await renderAt("/home/explore/games");

    expect(await screen.findByText("page:explore_games")).toBeTruthy();
    expect(screen.queryByText(NOT_FOUND_TEXT)).toBeNull();
    expect(findBySlug).not.toHaveBeenCalled();
  });

  it.each([
    ["/home/posts?postId=post-1", "/home/explore"],
    ["/home/captures?postId=post-1", "/home/explore"],
    ["/library/posts?postId=post-1", "/library/explore"],
  ])(
    "redirects %s to the feed inside the same tab keeping postId",
    async (path, expectedPathname) => {
      const { history } = await renderAt(path);

      expect(await screen.findByText("page:explore")).toBeTruthy();
      expect(history.location).toMatchObject({
        pathname: expectedPathname,
        search: "?postId=post-1",
      });
      expect(screen.queryByText(NOT_FOUND_TEXT)).toBeNull();
    },
  );

  it("renders the feed at the tab-prefixed explore route without leaving the tab", async () => {
    const { history } = await renderAt("/home/explore?postId=post-1");

    expect(await screen.findByText("page:explore")).toBeTruthy();
    expect(history.location).toMatchObject({
      pathname: "/home/explore",
      search: "?postId=post-1",
    });
  });

  it("returns to the home feed after switching tabs", async () => {
    const { container, history } = await renderAt("/home/explore");
    expect(await screen.findByText("page:explore")).toBeTruthy();

    const explore = container.querySelector('ion-tab-button[tab="explore"]')!;
    const home = container.querySelector('ion-tab-button[tab="home"]')!;
    const clickTab = (tab: Element) =>
      fireEvent(tab, new CustomEvent("ionTabButtonClick"));

    clickTab(explore);
    await waitFor(() =>
      expect(history.location.pathname).toBe("/explore"),
    );
    clickTab(home);
    await waitFor(() =>
      expect(history.location.pathname).toBe("/home/explore"),
    );
    expect(screen.getByText("page:explore")).toBeTruthy();
  });

  it("opens /explore directly as the feed tab", async () => {
    const { history } = await renderAt("/explore?postId=post-1");

    expect(await screen.findByText("page:explore")).toBeTruthy();
    expect(history.location).toMatchObject({
      pathname: "/explore",
      search: "?postId=post-1",
    });
  });

  it("clears the pinned post when leaving Explore and tapping its tab again", async () => {
    const { container, history } = await renderAt("/explore?postId=post-1");
    const home = container.querySelector('ion-tab-button[tab="home"]')!;
    const explore = container.querySelector('ion-tab-button[tab="explore"]')!;

    fireEvent(home, new CustomEvent("ionTabButtonClick"));
    expect(await screen.findByText("page:home")).toBeTruthy();

    fireEvent(explore, new CustomEvent("ionTabButtonClick"));
    expect(await screen.findByText("page:explore")).toBeTruthy();
    await waitFor(() => {
      expect(history.location.pathname).toBe("/explore");
      expect(history.location.search).toBe("");
    });
  });

  it("clears the pinned post when re-tapping the active Explore tab", async () => {
    const { container, history } = await renderAt("/explore?postId=post-1");
    const explore = container.querySelector('ion-tab-button[tab="explore"]')!;

    fireEvent(explore, new CustomEvent("ionTabButtonClick"));

    await waitFor(() => {
      expect(history.location.pathname).toBe("/explore");
      expect(history.location.search).toBe("");
    });
    expect(screen.getByText("page:explore")).toBeTruthy();
  });

  it("keeps /explore/search on the search screen", async () => {
    await renderAt("/explore/search");

    expect(await screen.findByText("page:search.tsx")).toBeTruthy();
  });

  it("returns to home when going back from the games screen", async () => {
    const { history } = await renderAt("/home");

    expect(await screen.findByText("page:home")).toBeTruthy();
    act(() => history.push("/home/explore/games"));
    expect(await screen.findByText("page:explore_games")).toBeTruthy();
    act(() => history.goBack());
    expect(await screen.findByText("page:home")).toBeTruthy();
  });
});
