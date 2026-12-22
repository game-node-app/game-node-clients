// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getAppUrlTarget } from "./getAppUrlTarget";
import { getEquivalentDeepLink } from "./getEquivalentDeepLink";

describe("getAppUrlTarget", () => {
  it("routes a native sign-in error to the auth screen", () => {
    expect(getAppUrlTarget("app.gamenode://m/auth?error=banned")).toBe(
      "/m/auth?error=banned",
    );
  });

  it("ignores URLs that carry the session cookie", () => {
    expect(getAppUrlTarget("app.gamenode://home?cookie=abc")).toBeNull();
  });

  it("ignores scheme URLs without an error", () => {
    expect(getAppUrlTarget("app.gamenode://home")).toBeNull();
  });

  it("leaves https app links unchanged", () => {
    expect(getAppUrlTarget("https://gamenode.app/game/12?x=1#top")).toBe(
      "/game/12?x=1#top",
    );
  });
});

describe("supporter settings links", () => {
  it.each([
    "https://gamenode.app/home?settings=premium",
    "https://gamenode.app/en/home?settings=premium",
    "https://gamenode.app/pt-BR/home?settings=premium",
  ])("maps %s to the real Preferences Supporter route", (url) => {
    expect(getAppUrlTarget(url)).toBe("/home/preferences/supporter");
  });

  it("keeps checkout/interval and drops settings/section", () => {
    expect(
      getAppUrlTarget(
        "https://gamenode.app/pt-BR/home?settings=premium&section=billing&checkout=success&interval=yearly&from=stripe",
      ),
    ).toBe(
      "/home/preferences/supporter?checkout=success&interval=yearly&from=stripe",
    );
  });

  it.each([
    "https://gamenode.app/home",
    "https://gamenode.app/home?checkout=success",
    "https://gamenode.app/home?settings=privacy",
  ])("leaves %s without settings=premium unchanged", (url) => {
    const { pathname, search } = new URL(url);

    expect(getAppUrlTarget(url)).toBe(`${pathname}${search}`);
  });

  it("strips the website locale from an unrelated path", () => {
    expect(
      getAppUrlTarget(
        "https://gamenode.app/pt-BR/library/collection/8?page=2#top",
      ),
    ).toBe("/library/collection/8?page=2#top");
  });

  it("keeps an unprefixed unrelated path unchanged", () => {
    expect(
      getAppUrlTarget("https://gamenode.app/library/collection/8?page=2#top"),
    ).toBe("/library/collection/8?page=2#top");
  });
});

describe("supporter settings navigation", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/wrapped");
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it.each([
    [
      "https://gamenode.app/home?settings=premium&checkout=success",
      "/home/preferences/supporter?checkout=success",
      "/wrapped/preferences/supporter?checkout=success",
    ],
    [
      "https://gamenode.app/en/home?settings=premium&interval=yearly",
      "/home/preferences/supporter?interval=yearly",
      "/wrapped/preferences/supporter?interval=yearly",
    ],
    [
      "https://gamenode.app/pt-BR/home?settings=premium&checkout=cancel",
      "/home/preferences/supporter?checkout=cancel",
      "/wrapped/preferences/supporter?checkout=cancel",
    ],
  ])(
    "maps %s to a tab-prefixed route and opens it in the current tab",
    (url, target, currentTabTarget) => {
      const slug = getAppUrlTarget(url);

      expect(slug).toBe(target);
      expect(getEquivalentDeepLink(slug!)).toBe(currentTabTarget);
    },
  );

  it("leaves a tab-relative deep link nested under the current tab", () => {
    expect(getEquivalentDeepLink("/connections/callback/xbox?code=1")).toBe(
      "/wrapped/connections/callback/xbox?code=1",
    );
  });
});

describe("Wrapped widget links", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/library/game/1");
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it.each(["week", "month", "year"])(
    "opens the Wrapped tab on the %s period",
    (period) => {
      const slug = getAppUrlTarget(
        `https://gamenode.app/wrapped?period=${period}`,
      );

      expect(slug).toBe(`/wrapped?period=${period}`);
      expect(getEquivalentDeepLink(slug!)).toBe(`/wrapped?period=${period}`);
    },
  );

  it.each(["home", "library", "explore", "notifications", "profile"])(
    "preserves legacy Wrapped links under /%s",
    (tab) => {
      expect(getEquivalentDeepLink(`/${tab}/wrapped?period=year#top`)).toBe(
        "/wrapped?period=year#top",
      );
    },
  );

  it("keeps an explicit Wrapped subroute under Wrapped", () => {
    expect(getEquivalentDeepLink("/wrapped/preferences/connections")).toBe(
      "/wrapped/preferences/connections",
    );
  });

  it("keeps the profile segment when opening a user profile", () => {
    expect(getEquivalentDeepLink("/profile/user-1")).toBe(
      "/library/profile/user-1",
    );
  });
});

describe("profile address links", () => {
  afterEach(() => window.history.replaceState({}, "", "/"));

  it("strips the website locale from a shared address", () => {
    expect(getAppUrlTarget("https://gamenode.app/pt-BR/bea-joga")).toBe(
      "/bea-joga",
    );
  });

  it("opens a shared address in the current tab when it has no user-id route", () => {
    window.history.replaceState({}, "", "/explore/game/1");

    const target = getAppUrlTarget("https://gamenode.app/bea-joga");

    expect(target).toBe("/bea-joga");
    expect(getEquivalentDeepLink(target!)).toBe("/explore/bea-joga");
  });

  it.each(["/library/game/1", "/profile/user-1/reviews"])(
    "moves a shared address out of %s, where the slug would read as a user id",
    (currentPath) => {
      window.history.replaceState({}, "", currentPath);

      const target = getAppUrlTarget("https://gamenode.app/bea-joga");

      expect(getEquivalentDeepLink(target!)).toBe("/home/bea-joga");
    },
  );

  it("tells an address that starts like the search route apart from it", () => {
    window.history.replaceState({}, "", "/home");

    expect(getEquivalentDeepLink("/search-lover")).toBe("/home/search-lover");
    expect(getEquivalentDeepLink("/search?q=zelda")).toBe("/home");
  });

  it("opens a shared tab link on that tab", () => {
    window.history.replaceState({}, "", "/home/game/12");

    const target = getAppUrlTarget("https://gamenode.app/library");

    expect(getEquivalentDeepLink(target!)).toBe("/library");
  });
});

describe("Explore games deep links", () => {
  beforeEach(() => window.history.replaceState({}, "", "/home"));
  afterEach(() => window.history.replaceState({}, "", "/"));

  it.each([
    ["/explore?genres=4&period=week", "/home/explore/games?genres=4&period=week"],
    ["/explore?view=ranking", "/home/explore/games?view=ranking"],
    ["/explore?themes=8#top", "/home/explore/games?themes=8#top"],
  ])("moves the legacy filter link %s to /explore/games", (slug, expected) => {
    expect(getEquivalentDeepLink(slug)).toBe(expected);
  });

  it("keeps /explore without a filter query untouched", () => {
    expect(getEquivalentDeepLink("/explore")).toBe("/explore");
  });

  it("keeps /explore/games links with their filters", () => {
    expect(getEquivalentDeepLink("/explore/games?genres=4")).toBe(
      "/home/explore/games?genres=4",
    );
  });

  it("maps a website legacy filter URL through the app link listener", () => {
    const target = getAppUrlTarget(
      "https://gamenode.app/pt-BR/explore?platforms=9&period=week",
    );

    expect(target).toBe("/explore?platforms=9&period=week");
    expect(getEquivalentDeepLink(target!)).toBe(
      "/home/explore/games?platforms=9&period=week",
    );
  });
});

describe("Feed deep links", () => {
  beforeEach(() => window.history.replaceState({}, "", "/home"));
  afterEach(() => window.history.replaceState({}, "", "/"));

  it.each([
    ["/posts?postId=post-1", "/home/posts?postId=post-1"],
    ["/captures?postId=post-1", "/home/captures?postId=post-1"],
    ["/home/posts?postId=post-1", "/home/posts?postId=post-1"],
    ["/home/captures?postId=post-1", "/home/captures?postId=post-1"],
    ["/library/captures?postId=post-1", "/home/captures?postId=post-1"],
    ["/explore/captures?postId=post-1", "/home/captures?postId=post-1"],
    ["/posts", "/home/posts"],
    ["/captures#top", "/home/captures#top"],
  ])(
    "keeps the retired feed link %s in the current tab",
    (slug, expected) => {
      expect(getEquivalentDeepLink(slug)).toBe(expected);
    },
  );

  it("keeps the retired feed links in the Explore tab when it is active", () => {
    window.history.replaceState({}, "", "/explore");

    expect(getEquivalentDeepLink("/captures?postId=post-1")).toBe(
      "/explore/captures?postId=post-1",
    );
  });

  it("maps website /posts and /captures URLs through the app link listener", () => {
    expect(
      getEquivalentDeepLink(
        getAppUrlTarget("https://gamenode.app/pt-BR/posts?postId=post-1")!,
      ),
    ).toBe("/home/posts?postId=post-1");
    expect(
      getEquivalentDeepLink(getAppUrlTarget("https://gamenode.app/captures")!),
    ).toBe("/home/captures");
  });

  it("leaves capture permalinks and saved captures unchanged", () => {
    expect(getEquivalentDeepLink("/captures/capture-1")).toBe(
      "/home/captures/capture-1",
    );
    expect(getEquivalentDeepLink("/captures/saved")).toBe(
      "/home/captures/saved",
    );
  });
});

describe("OAuth app links", () => {
  it.each([
    "https://gamenode.app/auth?client_id=client&sig=signed&resource=a&resource=b&ba_param=resource&ba_param=state",
    "https://gamenode.app/oauth/consent?sig=signed",
    "https://gamenode.app/pt-BR/oauth/consent?sig=signed",
  ])("never maps canonical authorization into a tab: %s", (url) => {
    expect(getAppUrlTarget(url)).toBeNull();
  });
  it("keeps ordinary sign-in routing", () => {
    expect(getAppUrlTarget("https://gamenode.app/auth")).toBe("/auth");
  });
});
