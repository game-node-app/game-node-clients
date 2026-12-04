// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { UserConnectionDto } from "@repo/wrapper/server";
import PreferencesConnectionsItems from "./PreferencesConnectionsItems";
import { ProfileUserInfoConnections } from "../../../../../../packages/ui/src/components/profile/view/ProfileUserInfoConnections";

vi.mock("./PreferencesConnectionItem", () => ({
  default: ({ type }: { type: string }) => <span>{type}</span>,
}));
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock(
  "../../../../../../packages/ui/src/components/connections/hooks/useUserConnections",
  () => ({
    useUserConnections: () => ({
      data: [
        { type: "gog", sourceUserId: "123456", profileUserId: "user" },
        { type: "amazongames", sourceUserId: "amzn-1", profileUserId: "user" },
      ],
    }),
  }),
);
beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
});
afterEach(cleanup);
it("includes every generated connection in mobile preferences", () => {
  render(<PreferencesConnectionsItems />);
  for (const type of Object.values(UserConnectionDto.type))
    expect(screen.getByText(type)).toBeTruthy();
});
it("renders GOG and Amazon Games profile icons without external links", () => {
  render(
    <MantineProvider>
      <ProfileUserInfoConnections userId="user" />
    </MantineProvider>,
  );
  const srcs = screen
    .getAllByRole("img", { hidden: true })
    .map((img) => img.getAttribute("src"));
  expect(srcs).toEqual(
    expect.arrayContaining([
      expect.stringContaining("/v1/public/icons/gog.png"),
      expect.stringContaining("/v1/public/icons/amazongames.png"),
    ]),
  );
  expect(screen.queryByRole("link")).toBeNull();
});
