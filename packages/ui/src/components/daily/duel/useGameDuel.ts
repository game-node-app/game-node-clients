import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DailyDuelCreateRequestDto,
  DailyDuelDto,
  DailyDuelGuessRequestDto,
  DailyDuelsService,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useDuelError } from "#@/components/daily/duel/useWordSearchDuel";

export type GameDuelMode = `${DailyDuelDto["mode"]}`;

/** Mirrors the server: specs takes longer per game, so it is a best of three. */
export const GAME_DUEL_RULES: Record<
  GameDuelMode,
  { games: number; attempts: number; minutes: number }
> = {
  cover: { games: 5, attempts: 6, minutes: 5 },
  artwork: { games: 5, attempts: 6, minutes: 5 },
  keywords: { games: 5, attempts: 6, minutes: 5 },
  specs: { games: 3, attempts: 10, minutes: 10 },
};

export const GAME_DUEL_MODES = Object.keys(GAME_DUEL_RULES) as GameDuelMode[];

export const gameDuelPath = (id: string) => `/daily/duel/games/${id}`;

export const useCreateGameDuel = (onCreated: (id: string) => void) => {
  const onError = useDuelError();
  return useMutation({
    mutationFn: (mode: GameDuelMode) =>
      DailyDuelsService.dailyDuelControllerCreateV1({
        mode: mode as DailyDuelCreateRequestDto.mode,
      }),
    onSuccess: (duel) => onCreated(duel.id),
    onError,
  });
};

/** The duel as this player sees it, read every second while it is open. */
export const useGameDuel = (
  id: string | undefined,
  /** A screen left behind stops reading, so the server sees the player gone. */
  active = true,
) => {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const onError = useDuelError();
  const queryKey = ["daily-duel", id, userId];

  const query = useQuery({
    queryKey,
    queryFn: () => DailyDuelsService.dailyDuelControllerFindOneV1(id!),
    enabled: !!id && !!userId && active,
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data?.status === "finished" || state.data?.status === "cancelled"
        ? false
        : 1000,
    // A player who switches tabs is still in the match.
    refetchIntervalInBackground: true,
  });

  const move = useMutation({
    mutationFn: (request: () => Promise<DailyDuelDto>) => request(),
    // A read already in flight would bring back the board before this move.
    onMutate: () => queryClient.cancelQueries({ queryKey }),
    onSuccess: (duel) => queryClient.setQueryData(queryKey, duel),
    onError,
  });

  // The server's clock times the match, not the device's.
  const offset = query.data
    ? Date.parse(query.data.serverTime) - query.dataUpdatedAt
    : 0;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);

  const service = DailyDuelsService;
  return {
    ...query,
    now: now + offset,
    isMoving: move.isPending,
    join: () => move.mutate(() => service.dailyDuelControllerJoinV1(id!)),
    ready: () => move.mutate(() => service.dailyDuelControllerReadyV1(id!)),
    leave: () => move.mutate(() => service.dailyDuelControllerLeaveV1(id!)),
    /** A guess, a skip (`gameId: null`) or a hint on the game `round`. */
    guess: (request: DailyDuelGuessRequestDto) =>
      move.mutate(() => service.dailyDuelControllerGuessV1(id!, request)),
  };
};

/** The viewer's ended matches. */
export const useGameDuelHistory = () => {
  const userId = useUserId();

  return useQuery({
    queryKey: ["daily-duel", "history", userId],
    queryFn: () => DailyDuelsService.dailyDuelControllerHistoryV1(),
    enabled: !!userId,
    // A match may have just ended.
    staleTime: 0,
  });
};
