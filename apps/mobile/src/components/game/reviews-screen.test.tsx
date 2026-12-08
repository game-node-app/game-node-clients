// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { GameInfoReviewScreen } from "../../../../../packages/ui/src/components/game/info/review/GameInfoReviewScreen";

const state = vi.hoisted(() => ({
  reviewEditorArgs: [] as Record<string, unknown>[],
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { resolvedLanguage: "en", language: "en" },
  }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/game/info/review/editor/GameInfoReviewEditorView",
  () => ({
    GameInfoReviewEditorView: (props: Record<string, unknown>) => {
      state.reviewEditorArgs.push(props);
      return React.createElement("span", null, "own-review");
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/game/info/review/GameInfoReviewList",
  () => ({
    GameInfoReviewList: ({ targetReviewId }: { targetReviewId?: string }) =>
      React.createElement("span", null, `community:${targetReviewId ?? ""}`),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/game/info/layout/GameUserRatingCard",
  () => ({
    GameUserRatingCard: () => React.createElement("span", null, "rating-card"),
  }),
);

afterEach(() => {
  cleanup();
  state.reviewEditorArgs = [];
});

it("lays the reviews tab out as the design and keeps the deep link", () => {
  const page = render(
    <GameInfoReviewScreen gameId={7} targetReviewId="pinned" />,
  );

  const layout = page.container.querySelector('[data-slot="game-tab-layout"]');
  // Rating card first on mobile, list first on desktop.
  expect(layout?.getAttribute("data-mobile-order")).toBe("side-first");

  expect(state.reviewEditorArgs.at(-1)).toEqual({
    gameId: 7,
    variant: "panel",
  });

  const text = page.container.textContent;
  expect(text).toContain("rating-card");
  expect(text).toContain("own-review");
  expect(text).toContain("community:pinned");
  expect(text).toContain("game.page.reviews.about.title");
  expect(text).toContain("game.page.reviews.about.description");

  // "Sobre as avaliações" is a desktop-only note (absent from the mobile frame).
  const aboutPanel = page.container.querySelector('[data-slot="game-panel"]');
  expect(aboutPanel?.className).toContain("hidden lg:flex");
});
