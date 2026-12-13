// @vitest-environment jsdom
import type { PropsWithChildren } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  GameAchievementGroupDto,
  GameAchievementService,
  GameObtainedAchievementDto,
} from "@repo/wrapper/server";
import { useGameAchievementsCount } from "../../../../../packages/ui/src/components/game/achievement/hooks/useGameAchievementsCount";
import { useGameAchievementsV2 } from "../../../../../packages/ui/src/components/game/achievement/hooks/useGameAchievementsV2";

const GAME_ID = 7;
const GROUP_KEY = ["game", "achievements", GAME_ID, "available"];

function createGroup(
  source: GameAchievementGroupDto.source,
  achievementCount: number,
): GameAchievementGroupDto {
  return {
    source,
    sourceName: "Store",
    sourceAbbreviatedName: "ST",
    iconName: "steam",
    achievements: Array.from({ length: achievementCount }, (_, index) => ({
      source,
      externalId: `achievement-${index}`,
      externalGameId: 42,
      gameId: GAME_ID,
      platformIds: [6],
      name: `Achievement ${index}`,
      description: "",
      iconUrl: "https://example.test/icon.png",
    })),
  } as unknown as GameAchievementGroupDto;
}

const catalogue = () =>
  GameAchievementService.gameAchievementV2ControllerFindAllByGameIdV2;
const obtained = () =>
  GameAchievementService.gameAchievementV2ControllerFindAllObtainedByUserIdAndGameIdV2;

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return {
    client,
    wrapper: ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

beforeEach(() => {
  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllByGameIdV2",
  ).mockResolvedValue([createGroup(GameAchievementGroupDto.source._1, 3)]);
  vi.spyOn(
    GameAchievementService,
    "gameAchievementV2ControllerFindAllObtainedByUserIdAndGameIdV2",
  ).mockResolvedValue([] as GameObtainedAchievementDto[]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("game achievements reads", () => {
  it("shares one store catalogue between the tab count and the list", async () => {
    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => ({
        count: useGameAchievementsCount(GAME_ID),
        list: useGameAchievementsV2("owner", GAME_ID),
      }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.count.isSuccess).toBe(true);
      expect(result.current.list.isSuccess).toBe(true);
    });

    // One catalogue request for both hooks, and the count comes from its data.
    expect(catalogue()).toHaveBeenCalledTimes(1);
    expect(catalogue()).toHaveBeenCalledWith(GAME_ID);
    expect(result.current.count.data).toBe(3);
    expect(result.current.list.data?.[0].achievements).toHaveLength(3);
  });

  it("reads the catalogue and the obtained progress in parallel", async () => {
    let resolveCatalogue: (
      groups: GameAchievementGroupDto[],
    ) => void = () => {};
    vi.mocked(catalogue()).mockReturnValue(
      new Promise<GameAchievementGroupDto[]>((resolve) => {
        resolveCatalogue = resolve;
      }) as never,
    );
    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useGameAchievementsV2("owner", GAME_ID),
      { wrapper },
    );

    // The obtained read starts while the catalogue is still pending.
    await waitFor(() =>
      expect(obtained()).toHaveBeenCalledWith("owner", GAME_ID),
    );
    expect(result.current.isSuccess).toBe(false);

    resolveCatalogue([
      createGroup(GameAchievementGroupDto.source._1, 2),
      createGroup(GameAchievementGroupDto.source._11, 5),
    ]);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(catalogue()).toHaveBeenCalledTimes(1);
    expect(result.current.data).toHaveLength(2);
  });

  it("counts the first store group and reuses the cached catalogue", async () => {
    const { client, wrapper } = createWrapper();
    const { result } = renderHook(() => useGameAchievementsCount(GAME_ID), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(3);
    expect(client.getQueryData(GROUP_KEY)).toEqual([
      createGroup(GameAchievementGroupDto.source._1, 3),
    ]);

    const second = renderHook(() => useGameAchievementsCount(GAME_ID), {
      wrapper,
    });
    await waitFor(() => expect(second.result.current.isSuccess).toBe(true));
    expect(catalogue()).toHaveBeenCalledTimes(1);
  });
});
