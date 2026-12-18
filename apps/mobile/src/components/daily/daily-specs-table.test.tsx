// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { GameRepositoryService } from "@repo/wrapper/server";
import { DailySpecsTable } from "../../../../../packages/ui/src/components/daily/guess/DailySpecsTable";
import { renderDaily, stubMatchMedia } from "./dailyTestUtils";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.column ? `${key}:${options.column}` : key,
    i18n: { language: "en" },
  }),
}));

stubMatchMedia();
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

beforeEach(() => {
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue([] as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("DailySpecsTable", () => {
  it("pins the revealed column as an answer row and mobile card", () => {
    renderDaily(
      <DailySpecsTable
        feedback={[]}
        reveal={{
          column: "genres" as never,
          values: ["Real Time Strategy (RTS)", "Strategy"],
        }}
      />,
    );

    expect(
      screen.getAllByText(/daily\.specs\.answer/).length,
    ).toBeGreaterThanOrEqual(2);
    expect(
      screen.getAllByText(/daily.specs.columns.genres/).length,
    ).toBeGreaterThanOrEqual(2);
    expect(
      screen.getAllByText("Real Time Strategy (RTS), Strategy").length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("omits the answer row before a hint is used", () => {
    renderDaily(<DailySpecsTable feedback={[]} />);

    expect(screen.queryByText(/daily\.specs\.answer/)).toBeNull();
  });
});
