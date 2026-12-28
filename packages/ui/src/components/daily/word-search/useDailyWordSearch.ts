import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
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
import { dailyLocalLevels } from "#@/components/daily/util/toDailyLocalResult";
import {
  WORD_SEARCH_DIFFICULTIES,
  type WordSearchDifficulty,
} from "#@/components/daily/util/wordSearchTime";
import { trackEvent } from "#@/util";
import { createErrorNotification } from "#@/util/createErrorNotification";

const foundPaths = (play?: DailyWordSearchPlayResponseDto) =>
  play?.words.flatMap((word) => (word.cells ? [word.cells] : [])) ?? [];

type RequestDifficulty = DailyWordSearchPlayRequestDto["difficulty"];

export function useDailyWordSearch(
  puzzleId: number | undefined,
  /** The difficulty asked for; without one, whatever is under way. */
  picked?: WordSearchDifficulty,
) {
  const queryClient = useQueryClient();
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();
  const userId = session?.user.id;
  const [localResults, updateLocal] = useDailyLocalResults();
  const queryKey = ["daily", "play", puzzleId, userId, picked ?? null];

  const send = async (body: DailyWordSearchPlayRequestDto) => {
    const response = await DailyService.dailyControllerPlayWordSearchV1(
      puzzleId!,
      body,
    );
    const { startedAt, difficulty } = response;
    if (!userId && startedAt && difficulty) {
      updateLocal((current) => {
        const previous = current[response.puzzleId];
        const levels = dailyLocalLevels(previous);
        const level = {
          paths: foundPaths(response),
          startedAt,
          status: response.status,
          attempts: response.attempts,
          // Replaying a finished puzzle keeps its first finish time.
          finishedAt: levels[difficulty]?.finishedAt ?? response.finishedAt,
        };
        // The day keeps showing the difficulty that was won first.
        const keeps =
          previous?.status === "won" && previous.difficulty !== difficulty;
        return {
          ...current,
          [response.puzzleId]: {
            ...(keeps
              ? previous
              : {
                  puzzleId: response.puzzleId,
                  mode: response.mode,
                  number: response.number,
                  date: response.date,
                  guesses: [],
                  hintAt: null,
                  results: [],
                  difficulty,
                  ...level,
                }),
            levels: { ...levels, [difficulty]: level },
          },
        };
      });
    }
    return response;
  };

  const guestBody = (wanted = picked): DailyWordSearchPlayRequestDto => {
    const local = readDailyLocalResults()[puzzleId!];
    const difficulty = wanted ?? local?.difficulty;
    const level = difficulty && dailyLocalLevels(local)[difficulty];
    return {
      paths: level?.paths ?? [],
      difficulty: difficulty as RequestDifficulty,
      startedAt: level?.startedAt,
      elapsedSeconds: level?.status === "won" ? level.attempts : undefined,
    };
  };

  const query = useQuery({
    queryKey,
    enabled: puzzleId != undefined && !isSessionPending,
    // Another difficulty may have been finished since this one was read.
    staleTime: 0,
    // The switch keeps the page in place while the other board loads.
    placeholderData: keepPreviousData,
    // Without `start` this only reads: the clock stays stopped.
    queryFn: () =>
      send(userId ? { difficulty: picked as RequestDifficulty } : guestBody()),
  });

  const mutation = useMutation({
    // One at a time, so a slow answer can't undo a later word.
    scope: { id: `daily-word-search-${puzzleId}` },
    mutationFn: ({
      path,
      difficulty,
    }: {
      path?: number[];
      difficulty: WordSearchDifficulty;
    }) => {
      const wanted = difficulty as RequestDifficulty;
      if (!path) return send({ start: true, difficulty: wanted });
      if (userId) return send({ difficulty: wanted, paths: [path] });
      const body = guestBody(difficulty);
      return send({ ...body, paths: [...(body.paths ?? []), path] });
    },
    // The answer belongs to the board on screen when the move was made.
    onMutate: () => ({ key: queryKey }),
    onSuccess: (response, _variables, context) => {
      const previous = queryClient.getQueryData<DailyWordSearchPlayResponseDto>(
        context.key,
      );
      queryClient.setQueryData(context.key, response);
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

  /** The difficulties already finished, and the seconds each took. */
  const local = dailyLocalLevels(
    puzzleId == undefined ? undefined : localResults[puzzleId],
  );
  const done: Partial<Record<WordSearchDifficulty, number>> = {};
  for (const difficulty of WORD_SEARCH_DIFFICULTIES) {
    const level = userId
      ? query.data?.levels?.find((item) => item.difficulty === difficulty)
      : local[difficulty];
    if (level?.status === "won") done[difficulty] = level.attempts;
  }

  /**
   * Sends `cells` when they can be a word still to be found: spelling one of the
   * listed words, or having the length of a hidden one.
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
    if (word && play.difficulty)
      mutation.mutate({ path: cells, difficulty: play.difficulty });
  };

  return {
    ...query,
    done,
    isStarting: mutation.isPending,
    start: (difficulty: WordSearchDifficulty) =>
      mutation.mutate({ difficulty }),
    select,
  };
}
