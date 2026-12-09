// @vitest-environment jsdom
import {
  GameRepositoryService,
  PickerDailyItemDto,
  RecommendationService,
  type PickerDailyResponseDto,
} from "@repo/wrapper/server";
import { I18nProvider } from "@repo/locales";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WhatToPlayHomeBlock } from "../../../../../packages/ui/src/components/what-to-play/WhatToPlayHomeBlock";
import { setupDom } from "../mcp/testUtils";

const session = vi.hoisted(() => ({ userId: "user-1" as string | undefined }));

// `useGames` reads the session to decide whether to personalize covers.
vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
}));
vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => session.userId }),
);
// The picker modal is owned by another module; this suite only asserts how the
// block opens it.
vi.mock(
  "../../../../../packages/ui/src/components/what-to-play/WhatToPlayModal",
  () => ({
    WhatToPlayModal: (props: {
      opened: boolean;
      initial?: { step: string; gameId?: number };
      onClose: () => void;
    }) => (
      <span
        data-testid={"picker-modal"}
        data-opened={String(props.opened)}
        data-step={props.initial ? JSON.stringify(props.initial) : ""}
      />
    ),
  }),
);

const daily: PickerDailyResponseDto = {
  plannedCount: 64,
  items: [
    {
      gameId: 1,
      kind: PickerDailyItemDto.kind.SHORT_SESSION,
      ttbMainSeconds: 2 * 3600,
      plannedAt: "2024-05-01T00:00:00.000Z",
      platformAbbreviations: ["PC"],
    },
    {
      gameId: 2,
      kind: PickerDailyItemDto.kind.LONGEST_QUEUED,
      ttbMainSeconds: 50 * 3600,
      plannedAt: "2021-03-01T00:00:00.000Z",
      platformAbbreviations: ["PS5", "PC"],
    },
    {
      gameId: 3,
      kind: PickerDailyItemDto.kind.MATCHES_YOU,
      ttbMainSeconds: 18 * 3600,
      plannedAt: "2023-08-01T00:00:00.000Z",
      platformAbbreviations: ["PC"],
      similarGameId: 42,
      similarGameName: "Sekiro",
      rating: 4,
    },
  ],
};

const games = [
  { id: 1, name: "Dishonored" },
  { id: 2, name: "Red Dead Redemption 2" },
  { id: 3, name: "Star Wars Jedi: Fallen Order" },
];

let queryClient: QueryClient;

const wrapper = ({ children }: import("react").PropsWithChildren) => (
  <QueryClientProvider client={queryClient}>
    <I18nProvider language={"en"}>
      <MantineProvider>{children}</MantineProvider>
    </I18nProvider>
  </QueryClientProvider>
);

const renderBlock = () => render(<WhatToPlayHomeBlock />, { wrapper });

beforeEach(() => {
  setupDom();
  session.userId = "user-1";
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  vi.spyOn(
    RecommendationService,
    "recommendationPickerControllerDailyV1",
  ).mockResolvedValue(daily);
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue(games as never);
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.clearAllMocks();
});

describe("what to play home block", () => {
  it("renders nothing when signed out", () => {
    session.userId = undefined;
    renderBlock();

    expect(screen.queryByRole("region")).toBeNull();
    expect(
      RecommendationService.recommendationPickerControllerDailyV1,
    ).not.toHaveBeenCalled();
  });

  it("renders nothing when the library has fewer than 5 planned games", async () => {
    vi.spyOn(
      RecommendationService,
      "recommendationPickerControllerDailyV1",
    ).mockResolvedValue({ plannedCount: 3, items: [] });
    renderBlock();

    await waitFor(() => expect(screen.queryByRole("region")).toBeNull());
    expect(
      RecommendationService.recommendationPickerControllerDailyV1,
    ).toHaveBeenCalled();
  });

  it("renders the three suggestions with eyebrow, description and meta", async () => {
    renderBlock();

    expect(await screen.findByText("Short session")).toBeTruthy();
    expect(
      screen.getByRole("region", { name: "Not sure what to play?" }),
    ).toBeTruthy();
    expect(
      screen.getByText("You have 64 planned games. We picked three for today."),
    ).toBeTruthy();
    expect(
      screen.getByText(/The three suggestions change once a day/),
    ).toBeTruthy();

    expect(screen.getByText("Dishonored")).toBeTruthy();
    expect(screen.getByText("You can beat it in an afternoon.")).toBeTruthy();
    expect(screen.getByText("~2 h · PC")).toBeTruthy();

    expect(screen.getByText("Longest in the queue")).toBeTruthy();
    expect(screen.getByText("Red Dead Redemption 2")).toBeTruthy();
    expect(
      screen.getByText("Planned since 2021. Maybe it's time."),
    ).toBeTruthy();
    expect(screen.getByText("~50 h · PS5, PC")).toBeTruthy();

    expect(screen.getByText("Matches you")).toBeTruthy();
    expect(screen.getByText("Star Wars Jedi: Fallen Order")).toBeTruthy();
    expect(
      screen.getByText("Similar to Sekiro, which you rated 4 stars."),
    ).toBeTruthy();
    expect(screen.getByText("~18 h · PC")).toBeTruthy();

    expect(
      screen.getByRole("button", { name: "Adjust and draw" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Draw now" })).toBeTruthy();
  });

  it("opens the picker on the result step when a card is clicked", async () => {
    renderBlock();

    const card = await screen.findByRole("button", { name: /Dishonored/ });
    const modal = screen.getByTestId("picker-modal");
    expect(modal.getAttribute("data-opened")).toBe("false");

    fireEvent.click(card);
    expect(modal.getAttribute("data-opened")).toBe("true");
    expect(JSON.parse(modal.getAttribute("data-step") ?? "{}")).toEqual({
      step: "result",
      gameId: 1,
    });
  });

  it("opens the picker on the filters and draw steps from the header buttons", async () => {
    renderBlock();

    expect(await screen.findByText("Short session")).toBeTruthy();
    const modal = screen.getByTestId("picker-modal");

    fireEvent.click(screen.getByRole("button", { name: "Adjust and draw" }));
    expect(JSON.parse(modal.getAttribute("data-step") ?? "{}")).toEqual({
      step: "filters",
    });

    fireEvent.click(screen.getByRole("button", { name: "Draw now" }));
    expect(JSON.parse(modal.getAttribute("data-step") ?? "{}")).toEqual({
      step: "draw",
    });
  });
});
