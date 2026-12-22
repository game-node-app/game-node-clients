// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useGame",
  () => ({
    useGame: () => ({
      isLoading: false,
      data: {
        id: 1,
        genres: [{ id: 12, name: "RPG" }],
        themes: [{ id: 18, name: "Fantasy" }],
        gameModes: [],
        playerPerspectives: [],
      },
    }),
  }),
);

import { GameInfoDetailsTags } from "../../../../../packages/ui/src/components/game/info/GameInfoDetailsTags";

afterEach(cleanup);

describe("GameInfoDetailsTags", () => {
  it("links tags to the explore games route", () => {
    render(
      <MantineProvider>
        <UIProvider
          presenters={{
            DetailsBox: ({ children }: { children?: React.ReactNode }) => (
              <div>{children}</div>
            ),
            Link: ({
              href,
              absolute,
              children,
              ...others
            }: React.ComponentProps<"a"> & { absolute?: boolean }) => (
              <a
                href={href}
                data-absolute={absolute ? "true" : undefined}
                {...others}
              >
                {children}
              </a>
            ),
          }}
          hooks={{
            useRouter: () => ({
              pathname: "/game/1",
              asPath: "/game/1",
              back: vi.fn(),
              push: vi.fn(),
              query: new URLSearchParams(),
            }),
          }}
        >
          <GameInfoDetailsTags gameId={1} />
        </UIProvider>
      </MantineProvider>,
    );

    const genreLink = screen.getByText("RPG").closest("a");
    expect(genreLink?.getAttribute("href")).toBe("/explore/games?genres=12");

    const themeLink = screen.getByText("Fantasy").closest("a");
    expect(themeLink?.getAttribute("href")).toBe("/explore/games?themes=18");
  });
});
