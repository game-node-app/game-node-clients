// @vitest-environment jsdom
import React from "react";
import { MantineProvider } from "@mantine/core";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Game } from "@repo/wrapper/server";
import { RecapAuraCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapAuraCard";
import { RecapBattleCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapBattleCard";
import { RecapBentoCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapBentoCard";
import { RecapDashCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapDashCard";
import { RecapDesktopCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapDesktopCard";
import {
  RecapMagazineWideCard,
  RecapMosaicWideCard,
  RecapPodiumWideCard,
  RecapTradingWideCard,
} from "../../../../../packages/ui/src/components/wrapped/card/RecapFeedCards";
import {
  RecapLeaderboardCard,
  RecapLeaderboardWideCard,
} from "../../../../../packages/ui/src/components/wrapped/card/RecapLeaderboardCard";
import { RecapMagazineCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapMagazineCard";
import { RecapMosaicCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapMosaicCard";
import { RecapPostCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapPostCard";
import {
  RecapPostHeroCard,
  RecapPostPodiumCard,
  RecapPostRankingCard,
  RecapPostStatsCard,
} from "../../../../../packages/ui/src/components/wrapped/card/RecapPostCards";
import { RecapPosterCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapPosterCard";
import { RecapReceiptCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapReceiptCard";
import { RecapSummaryCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapSummaryCard";
import { RecapTradingCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapTradingCard";
import { RecapVersusCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapVersusCard";
import { RecapBattleBackCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapBattleCard";
import { RecapDesktopBackCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapDesktopCard";
import { RecapVersusBackCard } from "../../../../../packages/ui/src/components/wrapped/card/RecapVersusCard";

vi.mock(
  "../../../../../packages/ui/src/components/wrapped/card/RecapCover",
  () => ({
    RecapCover: () => <div data-testid={"cover"} />,
    RecapBackdrop: () => <div />,
  }),
);
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
  }),
}));
vi.mock(
  "../../../../../packages/ui/src/components/wrapped/card/RecapPlatformMark",
  () => ({
    RecapPlatformMark: () => <span />,
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/general/GameNodeLogo",
  () => ({ GameNodeLogo: () => <span data-testid={"logo"} /> }),
);

const games = [1, 2, 3, 4, 5, 6, 7].map(
  (id) => ({ id, name: `Game ${id}` }) as unknown as Game,
);
const summary = {
  topGames: [1, 2, 3, 4, 5].map((gameId) => ({
    gameId,
    totalPlaytimeSeconds: 3600,
  })),
  playedGames: [6, 7].map((gameId) => ({
    gameId,
    totalPlaytimeSeconds: 1800,
  })),
  finishedInPeriod: 1,
} as never;

const props = (format: "story" | "feed" | "post") => ({
  format,
  userId: "user-1",
  username: "Ana",
  periodText: "Last 7 days",
  summary,
  figures: {
    hours: 2,
    games: 7,
    changePercent: 10,
    topGameSharePercent: 50,
    hasActivity: true,
  },
  games,
});

const show = (node: React.ReactNode) =>
  render(<MantineProvider>{node}</MantineProvider>);

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe.each(["story", "feed", "post"] as const)("%s", (format) => {
  it.each([
    ["desktop", RecapDesktopCard, RecapDesktopBackCard],
    ["battle", RecapBattleCard, RecapBattleBackCard],
    ["versus", RecapVersusCard, RecapVersusBackCard],
  ] as const)("draws both sides of %s", (template, Front, Back) => {
    show(<Front {...props(format)} />);
    expect(screen.getAllByTestId("logo").length).toBeGreaterThan(0);
    cleanup();

    show(<Back {...props(format)} template={template} gameIds={[6, 7]} />);
    expect(screen.getAllByTestId("logo").length).toBeGreaterThan(0);
    expect(screen.getAllByTestId("cover")).toHaveLength(2);
  });
});

it.each([
  ["RecapAuraCard", RecapAuraCard],
  ["RecapBentoCard", RecapBentoCard],
  ["RecapDashCard", RecapDashCard],
  ["RecapLeaderboardCard", RecapLeaderboardCard],
  ["RecapLeaderboardWideCard", RecapLeaderboardWideCard],
  ["RecapMagazineCard", RecapMagazineCard],
  ["RecapMagazineWideCard", RecapMagazineWideCard],
  ["RecapMosaicCard", RecapMosaicCard],
  ["RecapMosaicWideCard", RecapMosaicWideCard],
  ["RecapPodiumWideCard", RecapPodiumWideCard],
  ["RecapPostCard", RecapPostCard],
  ["RecapPostHeroCard", RecapPostHeroCard],
  ["RecapPostPodiumCard", RecapPostPodiumCard],
  ["RecapPostRankingCard", RecapPostRankingCard],
  ["RecapPostStatsCard", RecapPostStatsCard],
  ["RecapPosterCard", RecapPosterCard],
  ["RecapReceiptCard", RecapReceiptCard],
  ["RecapSummaryCard", RecapSummaryCard],
  ["RecapTradingCard", RecapTradingCard],
  ["RecapTradingWideCard", RecapTradingWideCard],
] as const)("%s shows the logo", (name, Card) => {
  const format =
    name.includes("Wide") || name.includes("Summary")
      ? "feed"
      : name.includes("Post")
        ? "post"
        : "story";
  show(<Card {...props(format)} />);
  expect(screen.getAllByTestId("logo").length).toBeGreaterThan(0);
});
