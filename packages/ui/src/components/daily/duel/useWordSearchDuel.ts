import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import {
  WordSearchDuelCardRequestDto,
  WordSearchDuelCreateRequestDto,
  WordSearchDuelDto,
  WordSearchDuelsService,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getErrorMessage } from "#@/util/getErrorMessage";

export type DuelCard = WordSearchDuelDto["hand"][number];

export interface DuelOptions {
  size: number;
  difficulty: "easy" | "medium" | "hard";
}

/** The generated request types the same names as an enum. */
const cardRequest = (card: DuelCard) => ({
  card: card as WordSearchDuelCardRequestDto["card"],
});

/** Refusals the server names by code. */
const ERROR_CODES = [
  "frozen",
  "cooling-down",
  "penalized",
  "protected",
  "no-hint",
  "shield-up",
  "no-target",
  "no-effect",
  "stale",
  "discard-first",
  "full",
  "closed",
  "in-another-duel",
] as const;

/** Shows a refused move, in words. */
export const useDuelError = () => {
  const { t } = useTranslation();
  return (error: unknown) => {
    const message = getErrorMessage(error);
    const code = ERROR_CODES.find((item) => item === message);
    notifications.show({
      color: "red",
      message: code ? t(`daily.duel.errors.${code}`) : message,
    });
  };
};

export const useCreateWordSearchDuel = (onCreated: (id: string) => void) => {
  const onError = useDuelError();
  return useMutation({
    mutationFn: (options: DuelOptions) =>
      WordSearchDuelsService.wordSearchDuelControllerCreateV1(
        // Same names and numbers, typed as enums by the generator.
        options as unknown as WordSearchDuelCreateRequestDto,
      ),
    onSuccess: (duel) => onCreated(duel.id),
    onError,
  });
};

/** The duel as this player sees it, read every second while it is open. */
export const useWordSearchDuel = (
  id: string | undefined,
  /** A screen left behind stops reading, so the server sees the player gone. */
  active = true,
) => {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const onError = useDuelError();
  const queryKey = ["word-search-duel", id, userId];

  const query = useQuery({
    queryKey,
    queryFn: () =>
      WordSearchDuelsService.wordSearchDuelControllerFindOneV1(id!),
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
    mutationFn: (request: () => Promise<WordSearchDuelDto>) => request(),
    // A read already in flight would bring back the board before this move.
    onMutate: () => queryClient.cancelQueries({ queryKey }),
    onSuccess: (duel) => queryClient.setQueryData(queryKey, duel),
    onError,
  });

  // The server's clock times the match, not the device's.
  const clockOffset = query.data
    ? Date.parse(query.data.serverTime) - query.dataUpdatedAt
    : 0;
  const isRunning = query.data?.status === "active";
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [isRunning]);

  const service = WordSearchDuelsService;
  return {
    ...query,
    clockOffset,
    now: now + clockOffset,
    isMoving: move.isPending,
    join: () => move.mutate(() => service.wordSearchDuelControllerJoinV1(id!)),
    ready: () =>
      move.mutate(() => service.wordSearchDuelControllerReadyV1(id!)),
    leave: () =>
      move.mutate(() => service.wordSearchDuelControllerLeaveV1(id!)),
    select: (path: number[]) =>
      move.mutate(() =>
        service.wordSearchDuelControllerSelectV1(id!, { path }),
      ),
    usePower: (card: DuelCard, onUsed?: (duel: WordSearchDuelDto) => void) =>
      move.mutate(
        () =>
          service.wordSearchDuelControllerUsePowerV1(id!, cardRequest(card)),
        { onSuccess: onUsed },
      ),
    discard: (card: DuelCard) =>
      move.mutate(() =>
        service.wordSearchDuelControllerDiscardV1(id!, cardRequest(card)),
      ),
  };
};

/** The viewer's ended matches. */
export const useDuelHistory = () => {
  const userId = useUserId();

  return useQuery({
    queryKey: ["word-search-duel", "history", userId],
    queryFn: () => WordSearchDuelsService.wordSearchDuelControllerHistoryV1(),
    enabled: !!userId,
    // A match may have just ended.
    staleTime: 0,
  });
};
