import { describe, expect, it, vi } from "vitest";
import {
  DOCK_GROUPS,
  isDockItemActive,
  type DockItemDefinition,
} from "../../../../web/src/components/general/shell/navbar/dockItems";

vi.mock("@repo/ui", () => {
  const Icon = () => null;
  return {
    NavAchievementsIcon: Icon,
    NavActivityIcon: Icon,
    NavAiIcon: Icon,
    NavBlogIcon: Icon,
    NavCollectionsIcon: Icon,
    NavDailyIcon: Icon,
    NavExploreIcon: Icon,
    NavFeatsIcon: Icon,
    NavGuildIcon: Icon,
    NavHomeIcon: Icon,
    NavAwardsIcon: Icon,
    NavRecapIcon: Icon,
    NavJournalIcon: Icon,
    NavLibraryIcon: Icon,
    NavPremiumIcon: Icon,
    NavUserIcon: Icon,
    NavWrappedIcon: Icon,
  };
});

const items = DOCK_GROUPS.flatMap((group) => group.items);

function itemWithHref(href: string): DockItemDefinition {
  const item = items.find(
    (candidate) => candidate.kind === "link" && candidate.href === href,
  );
  if (!item) throw new Error(`No Dock item for ${href}`);
  return item;
}

describe("Explore Dock item", () => {
  const explore = itemWithHref("/explore");

  it.each([
    ["/explore", true],
    ["/explore/games", true],
    ["/captures", true],
    ["/captures/saved", true],
    ["/captures/capture-1", true],
    ["/home", false],
    ["/profile/user-1", false],
  ])("is %s active: %s", (pathname, expected) => {
    expect(isDockItemActive(explore, pathname)).toBe(expected);
  });

  it("does not duplicate the feed under a legacy captures or posts entry", () => {
    const feedEntries = items.filter(
      (item) =>
        item.kind === "link" &&
        ["/explore", "/captures", "/posts"].includes(item.href),
    );

    expect(feedEntries.map((item) => item.id)).toEqual(["explore"]);
  });
});
