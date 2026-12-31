// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  router: {
    pathname: "/explore/games",
    asPath: "/explore/games?genres=4",
    query: { genres: "4" } as Record<string, string | string[]>,
    push: vi.fn(),
    replace: vi.fn(),
  },
  exploreViewProps: undefined as
    | {
        value: { period: string; criteria?: Record<string, number[]> };
        onChange: (value: {
          period: string;
          criteria?: Record<string, number[]>;
        }) => void;
      }
    | undefined,
  openGraphProps: undefined as Record<string, unknown> | undefined,
}));

vi.mock("next/router", () => ({ useRouter: () => mocks.router }));
vi.mock("@mantine/core", () => ({
  ActionIcon: ({ children }: { children?: React.ReactNode }) => (
    <button type="button">{children}</button>
  ),
  Affix: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  Stack: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  Transition: ({
    children,
  }: {
    children: (styles: Record<string, unknown>) => React.ReactNode;
  }) => <>{children({})}</>,
}));
vi.mock("@mantine/hooks", () => ({
  useWindowScroll: () => [{ y: 0 }, vi.fn()],
}));
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("../../../../web/src/components/explore/ExploreScreenFilters", () => ({
  default: () => null,
}));
vi.mock("../../../../web/src/components/general/OpenGraph", () => ({
  OpenGraph: (props: Record<string, unknown>) => {
    mocks.openGraphProps = props;
    return null;
  },
}));
vi.mock("@repo/ui", async () => ({
  ...(await import(
    "../../../../../packages/ui/src/components/explore/util/exploreValue"
  )),
  PageHeading: (props: { title: string }) => <h1>{props.title}</h1>,
  TitleExploreIcon: () => null,
  ExploreView: (props: {
    value: { period: string; criteria?: Record<string, number[]> };
    onChange: (value: {
      period: string;
      criteria?: Record<string, number[]>;
    }) => void;
  }) => {
    mocks.exploreViewProps = props;
    return <div data-slot="explore-view" />;
  },
  useAppExperience: () => "default",
}));

import GamesPage from "../../../../web/src/pages/explore/games";

beforeEach(() => {
  mocks.router.pathname = "/explore/games";
  mocks.router.asPath = "/explore/games?genres=4";
  mocks.router.query = { genres: "4" };
  mocks.router.push.mockReset();
  mocks.router.replace.mockReset();
  mocks.exploreViewProps = undefined;
  mocks.openGraphProps = undefined;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("web /explore/games page", () => {
  it("sets the head metadata and canonical URL for /explore/games", () => {
    render(<GamesPage />);

    expect(mocks.openGraphProps).toMatchObject({
      title: "explore.metaTitle",
      description: "seo.explore.description",
      canonicalPath: "/explore/games",
    });
  });

  it("keeps filter changes on /explore/games when applying a new selection", () => {
    mocks.router.query = {};
    mocks.router.asPath = "/explore/games";

    render(<GamesPage />);

    act(() => {
      mocks.exploreViewProps!.onChange({
        period: "month",
        criteria: { genres: [4] },
      });
    });

    expect(mocks.router.push).toHaveBeenCalledWith(
      { pathname: "/explore/games", query: { genres: "4" } },
      undefined,
      { shallow: true },
    );
    expect(mocks.router.push).not.toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/explore" }),
      expect.anything(),
      expect.anything(),
    );
  });

  it("keeps period-only changes on /explore/games with a replace", () => {
    mocks.router.query = {};

    render(<GamesPage />);

    act(() => {
      mocks.exploreViewProps!.onChange({ period: "week" });
    });

    expect(mocks.router.replace).toHaveBeenCalledWith(
      { pathname: "/explore/games", query: { period: "week" } },
      undefined,
      { shallow: true },
    );
    expect(mocks.router.replace).not.toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/explore" }),
      expect.anything(),
      expect.anything(),
    );
  });
});
