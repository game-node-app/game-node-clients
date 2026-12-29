// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { DailyRankingSignInCard } from "../../../../../packages/ui/src/components/daily/ranking/DailyRankingSignInCard";
import { DailyRankingFilters } from "../../../../../packages/ui/src/components/daily/ranking/DailyRankingFilters";
import { renderDaily, stubMatchMedia } from "./dailyTestUtils";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${Object.values(options).join(",")}` : key,
    i18n: { language: "en" },
  }),
}));

stubMatchMedia();
afterEach(cleanup);

describe("DailyRankingSignInCard", () => {
  it("links both actions to the auth page and back", () => {
    renderDaily(<DailyRankingSignInCard redirectTo={"/daily/ranking"} />);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/auth?redirectTo=%2Fdaily%2Franking",
      "/auth?redirectTo=%2Fdaily%2Franking",
    ]);
    expect(screen.getByText("daily.ranking.signIn.create")).toBeTruthy();
    expect(screen.getByText("daily.ranking.signIn.signIn")).toBeTruthy();
  });
});

describe("DailyRankingFilters", () => {
  const filters = { period: "week", mode: null, scope: "all" } as const;

  it("disables people I follow while signed out", () => {
    renderDaily(
      <DailyRankingFilters
        filters={filters}
        onChange={() => {}}
        signedIn={false}
      />,
    );
    for (const button of screen.getAllByRole("button", {
      name: /daily\.ranking\.scopes\.following/,
    })) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it("changes mode and period", () => {
    const onChange = vi.fn();
    renderDaily(
      <DailyRankingFilters filters={filters} onChange={onChange} signedIn />,
    );
    const [modes] = screen.getAllByRole("group", {
      name: "daily.ranking.filters.mode",
    });
    fireEvent.click(within(modes).getByRole("button", { name: /cover/ }));
    expect(onChange).toHaveBeenLastCalledWith({ ...filters, mode: "cover" });

    const [periods] = screen.getAllByRole("group", {
      name: "daily.ranking.filters.period",
    });
    fireEvent.click(
      within(periods).getByRole("button", {
        name: "daily.ranking.periods.today",
      }),
    );
    expect(onChange).toHaveBeenLastCalledWith({ ...filters, period: "today" });

    const [scopes] = screen.getAllByRole("group", {
      name: "daily.ranking.filters.scope",
    });
    fireEvent.click(
      within(scopes).getByRole("button", {
        name: "daily.ranking.scopes.following",
      }),
    );
    expect(onChange).toHaveBeenLastCalledWith({
      ...filters,
      scope: "following",
    });
  });
});
