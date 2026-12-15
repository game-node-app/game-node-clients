// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import {
  ActivityResponseDto as Activity,
  CollectionEntry,
} from "@repo/wrapper/server";
import { renderDaily } from "../daily/dailyTestUtils";
import {
  V5_LARGE_QUERY,
  V5_ULTRAWIDE_QUERY,
  V5_WIDE_QUERY,
  type V5WideTier,
} from "../../../../../packages/ui/src/components/home/v5/shared/wideTier";
import { HomeV5Activity } from "../../../../../packages/ui/src/components/home/v5/rails/HomeV5Activity";
import { HomeV5Blog } from "../../../../../packages/ui/src/components/home/v5/rails/HomeV5Blog";

const mocks = vi.hoisted(() => ({
  posts: [] as Array<Record<string, unknown>>,
  activities: [] as Activity[],
  blogLimits: [] as number[],
  fetchLimits: [] as number[],
}));

vi.mock(
  "../../../../../packages/ui/src/components/blog/hooks/useBlogPosts",
  () => ({
    useBlogPosts: (dto: { limit: number }) => {
      mocks.blogLimits.push(dto.limit);
      return {
        isLoading: false,
        isError: false,
        data: { data: mocks.posts },
      };
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/activity/hooks/useLatestActivities",
  () => ({
    useLatestActivities: (
      _userId: string | undefined,
      _offset: number,
      limit: number,
    ) => {
      mocks.fetchLimits.push(limit);
      return {
        isLoading: false,
        isError: false,
        data: { data: mocks.activities },
      };
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "me" }),
);
vi.mock(
  "../../../../../packages/ui/src/components/library/hooks/useLibrarySummary",
  () => ({ useLibrarySummary: () => ({ data: { total: 20 } }) }),
);
vi.mock(
  "../../../../../packages/ui/src/components/general/avatar/UserAvatar",
  () => ({ UserAvatar: () => null }),
);
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${Object.values(options).join(",")}` : key,
    i18n: { language: "en" },
  }),
}));

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

function setWideTier(tier: V5WideTier) {
  window.matchMedia = (query: string) =>
    ({
      media: query,
      matches:
        query === V5_LARGE_QUERY
          ? tier !== "base"
          : query === V5_ULTRAWIDE_QUERY
            ? tier === "ultrawide"
            : query === V5_WIDE_QUERY
              ? tier === "wide" || tier === "ultrawide"
              : false,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    }) as unknown as MediaQueryList;
}

function makePosts(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    title: `Post ${index + 1}`,
    content: "<p>A short post body.</p>",
    cover: { url: `https://img.test/post-${index + 1}.jpg`, alt: "" },
    tags: [{ id: "devlog", name: "Devlog" }],
  }));
}

function makeActivities(count: number): Activity[] {
  return Array.from({ length: count }, (_, index) => {
    const username = `user${index}`;
    return {
      id: `activity-${index}`,
      type: Activity.type.COLLECTION_ENTRY,
      profile: { userId: `user-${username}`, username, avatar: null },
      profileUserId: `user-${username}`,
      game: { id: index + 1, name: `Game ${index + 1}` },
      collectionEntry: {
        id: `entry-${index}`,
        gameId: index + 1,
        status: CollectionEntry.status.PLANNED,
      },
      collection: null,
      review: null,
      userFollow: null,
      post: null,
      obtainedGameAchievementActivity: null,
      obtainedAchievement: null,
      createdAt: "2026-12-14T12:00:00.000Z",
    } as Activity;
  });
}

const blogRows = () =>
  document.querySelectorAll('[data-slot="home-v5-blog-row"]');
const blogGrid = () =>
  document.querySelector('[data-slot="home-v5-blog-grid"]') as HTMLElement;
const activityRows = () =>
  document.querySelectorAll('[data-slot="home-v5-activity-row"]');

beforeEach(() => {
  mocks.posts = makePosts(4);
  mocks.activities = makeActivities(60);
  mocks.blogLimits = [];
  mocks.fetchLimits = [];
  setWideTier("base");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("HomeV5Blog wide tiers", () => {
  it("shows 2 posts in 2 columns at the base tier", () => {
    setWideTier("base");
    renderDaily(<HomeV5Blog layout={"web"} placement={"main"} />);

    expect(blogRows()).toHaveLength(2);
    expect(mocks.blogLimits.at(-1)).toBe(2);
    expect(blogGrid().className).toContain("md:grid-cols-2");
    expect(blogGrid().className).not.toContain("2xl:grid-cols-3");
  });

  it("shows 2 posts in 2 columns at the large tier", () => {
    setWideTier("large");
    renderDaily(<HomeV5Blog layout={"web"} placement={"main"} />);

    expect(blogRows()).toHaveLength(2);
    expect(mocks.blogLimits.at(-1)).toBe(2);
    expect(blogGrid().className).toContain("md:grid-cols-2");
    expect(blogGrid().className).not.toContain("2xl:grid-cols-3");
  });

  it("shows 3 posts in 3 columns at the wide tier", () => {
    setWideTier("wide");
    renderDaily(<HomeV5Blog layout={"web"} placement={"main"} />);

    expect(blogRows()).toHaveLength(3);
    expect(mocks.blogLimits.at(-1)).toBe(3);
    expect(blogGrid().className).toContain("2xl:grid-cols-3");
    expect(blogGrid().className).not.toContain("3xl:grid-cols-4");
  });

  it("shows 4 posts in 4 columns at the ultrawide tier", () => {
    setWideTier("ultrawide");
    renderDaily(<HomeV5Blog layout={"web"} placement={"main"} />);

    expect(blogRows()).toHaveLength(4);
    expect(mocks.blogLimits.at(-1)).toBe(4);
    expect(blogGrid().className).toContain("2xl:grid-cols-3");
    expect(blogGrid().className).toContain("3xl:grid-cols-4");
  });

  it("keeps 2 posts and 2 columns for the rail at any tier", () => {
    setWideTier("ultrawide");
    renderDaily(<HomeV5Blog layout={"web"} />);

    expect(blogRows()).toHaveLength(2);
    expect(mocks.blogLimits.at(-1)).toBe(2);
    expect(blogGrid().className).not.toContain("2xl:grid-cols-3");
  });

  it("keeps 2 posts and 2 columns on mobile at any tier", () => {
    setWideTier("ultrawide");
    renderDaily(<HomeV5Blog layout={"mobile"} placement={"main"} />);

    expect(blogRows()).toHaveLength(2);
    expect(mocks.blogLimits.at(-1)).toBe(2);
    expect(blogGrid().className).not.toContain("2xl:grid-cols-3");
  });

  it("does not leave an empty column when fewer posts exist than columns", () => {
    setWideTier("ultrawide");
    mocks.posts = makePosts(2);
    renderDaily(<HomeV5Blog layout={"web"} placement={"main"} />);

    expect(blogRows()).toHaveLength(2);
    expect(blogGrid().className).toContain("md:grid-cols-2");
    expect(blogGrid().className).not.toContain("2xl:grid-cols-3");
    expect(blogGrid().className).not.toContain("3xl:grid-cols-4");

    cleanup();
    mocks.posts = makePosts(3);
    setWideTier("ultrawide");
    renderDaily(<HomeV5Blog layout={"web"} placement={"main"} />);

    expect(blogRows()).toHaveLength(3);
    expect(blogGrid().className).toContain("2xl:grid-cols-3");
    expect(blogGrid().className).not.toContain("3xl:grid-cols-4");
  });
});

describe("HomeV5Activity wide tiers", () => {
  it("fills with 12 rows and fetches 20 at the base tier", () => {
    setWideTier("base");
    renderDaily(<HomeV5Activity layout={"web"} fill />);

    expect(mocks.fetchLimits.at(-1)).toBe(20);
    expect(activityRows()).toHaveLength(12);
  });

  it("fills with 16 rows and fetches 30 at the large tier", () => {
    setWideTier("large");
    renderDaily(<HomeV5Activity layout={"web"} fill />);

    expect(mocks.fetchLimits.at(-1)).toBe(30);
    expect(activityRows()).toHaveLength(16);
  });

  it("fills with 24 rows and fetches 50 at the wide tier", () => {
    setWideTier("wide");
    renderDaily(<HomeV5Activity layout={"web"} fill />);

    expect(mocks.fetchLimits.at(-1)).toBe(50);
    expect(activityRows()).toHaveLength(24);
  });

  it("fills with 24 rows and fetches 50 at the ultrawide tier", () => {
    setWideTier("ultrawide");
    renderDaily(<HomeV5Activity layout={"web"} fill />);

    expect(mocks.fetchLimits.at(-1)).toBe(50);
    expect(activityRows()).toHaveLength(24);
  });

  it("keeps 4 rows and 20 fetched without fill", () => {
    setWideTier("ultrawide");
    renderDaily(<HomeV5Activity layout={"web"} />);

    expect(mocks.fetchLimits.at(-1)).toBe(20);
    expect(activityRows()).toHaveLength(4);
  });

  it("keeps 4 rows and 20 fetched on mobile even with fill", () => {
    setWideTier("ultrawide");
    renderDaily(<HomeV5Activity layout={"mobile"} fill />);

    expect(mocks.fetchLimits.at(-1)).toBe(20);
    expect(activityRows()).toHaveLength(4);
  });
});
