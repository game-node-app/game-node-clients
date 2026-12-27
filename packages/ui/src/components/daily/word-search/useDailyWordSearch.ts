import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DailyService,
  type DailyWordSearchPlayRequestDto,
  type DailyWordSearchPlayResponseDto,
} from "@repo/wrapper/server";
import { authClient } from "#@/components/auth/authClient";
import {
  readDailyLocalResults,
  useDailyLocalResults,
} from "#@/components/daily/hooks/useDailyLocalResults";
import { shouldRefreshAfterDailyPlay } from "#@/components/daily/hooks/useDailyPlay";
import type { WordSearchDifficulty } from "#@/components/daily/util/wordSearchTime";
import { trackEvent } from "#@/util";
import { createErrorNotification } from "#@/util/createErrorNotification";

const foundPaths = (play?: DailyWordSearchPlayResponseDto) =>
  play?.words.flatMap((word) => (word.cells ? [word.cells] : [])) ?? [];

/**
 * A word search's play state. Signed-in time and progress live on the server;
 * a guest's live on the device and are sent whole on every request.
 */
export function useDailyWordSearch(puzzleId: number | undefined) {
  const queryClient = useQueryClient();
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();
  const userId = session?.user.id;
  const [, updateLocal] = useDailyLocalResults();
  const queryKey = ["daily", "play", puzzleId, userId];

  const send = async (body: DailyWordSearchPlayRequestDto) => {
    const response = await DailyService.dailyControllerPlayWordSearchV1(
      puzzleId!,
      body,
    );
    const { startedAt } = response;
    if (!userId && startedAt) {
      updateLocal((current) => ({
        ...current,
        [response.puzzleId]: {
          puzzleId: response.puzzleId,
          mode: response.mode,
          number: response.number,
          date: response.date,
          guesses: [],
          hintAt: null,
          status: response.status,
          attempts: response.attempts,
          // Replaying a finished puzzle keeps its first finish time.
          finishedAt:
            current[response.puzzleId]?.finishedAt ?? response.finishedAt,
          results: [],
          paths: foundPaths(response),
          startedAt,
          difficulty: response.difficulty ?? undefined,
        },
      }));
    }
    return response;
  };

  const guestBody = (): DailyWordSearchPlayRequestDto => {
    const local = readDailyLocalResults()[puzzleId!];
    return {
      paths: local?.paths ?? [],
      difficulty:
        local?.difficulty as DailyWordSearchPlayRequestDto["difficulty"],
      startedAt: local?.startedAt,
      elapsedSeconds: local?.status === "won" ? local.attempts : undefined,
    };
  };

  const query = useQuery({
    queryKey,
    enabled: puzzleId != undefined && !isSessionPending,
    // Without `start` this only reads: the clock stays stopped.
    queryFn: () => send(userId ? {} : guestBody()),
  });

  const mutation = useMutation({
    // One at a time, so a slow answer can't undo a later word.
    scope: { id: `daily-word-search-${puzzleId}` },
    mutationFn: ({
      path,
      difficulty,
    }: {
      path?: number[];
      difficulty?: WordSearchDifficulty;
    }) => {
      if (!path)
        return send({
          start: true,
          difficulty: difficulty as DailyWordSearchPlayRequestDto["difficulty"],
        });
      if (userId) return send({ paths: [path] });
      const body = guestBody();
      return send({ ...body, paths: [...(body.paths ?? []), path] });
    },
    onSuccess: (response) => {
      const previous =
        queryClient.getQueryData<DailyWordSearchPlayResponseDto>(queryKey);
      queryClient.setQueryData(queryKey, response);
      if (
        previous?.status === "in_progress" &&
        response.status !== "in_progress"
      ) {
        trackEvent("daily_completed", {
          puzzle_id: response.puzzleId,
          kind: "daily",
          mode: response.mode,
          result: response.status,
          attempts: response.attempts,
          used_hint: false,
          is_guest: !userId,
        });
      }
      return queryClient.invalidateQueries({
        queryKey: ["daily"],
        predicate: ({ queryKey }) => shouldRefreshAfterDailyPlay(queryKey),
        // A word in between only marks the hub stale; it refetches when opened.
        refetchType:
          !previous?.startedAt || response.status !== "in_progress"
            ? "active"
            : "none",
      });
    },
    onError: createErrorNotification,
  });

  /**
   * Sends `cells` when they can be a word still to be found: spelling one of the
   * listed words, or, on a hidden list, having the length of one.
   */
  const select = (cells: number[]) => {
    const play = query.data;
    if (!play) return;
    const letters = play.rows.join("");
    const text = cells.map((cell) => letters[cell]).join("");
    const reversed = [...text].reverse().join("");
    const word = play.words.find(
      (item) =>
        !item.cells &&
        (item.letters
          ? item.letters === text || item.letters === reversed
          : item.length === cells.length),
    );
    if (word) mutation.mutate({ path: cells });
  };

  return {
    ...query,
    isStarting: mutation.isPending,
    start: (difficulty: WordSearchDifficulty) =>
      mutation.mutate({ difficulty }),
    select,
  };
}
