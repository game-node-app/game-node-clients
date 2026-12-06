import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  JournalPlaylogGroupDto,
  JournalService,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { ExtendedUseQueryResult } from "#@/util/types/ExtendedUseQueryResult";

export type UseEntryJournalPlaylogResult = ExtendedUseQueryResult<
  JournalPlaylogGroupDto[]
> & {
  /**
   * The owner set the journal of this game to private. A 403 is expected and
   * final: it is rendered as the private state, never retried or toasted.
   */
  isPrivate: boolean;
};

/**
 * Playlog of one game in the owner's journal. Shares its key with
 * `useJournalPlaylog`, so the card and the full journal modal read one request.
 */
export function useEntryJournalPlaylog(
  userId: string | undefined,
  gameId: number | undefined,
): UseEntryJournalPlaylogResult {
  const queryClient = useQueryClient();
  const viewerId = useUserId();
  const queryKey = ["journal", "playlog", userId, gameId, viewerId ?? null];

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey });
  };

  const query = useQuery<JournalPlaylogGroupDto[], ApiError>({
    queryKey,
    queryFn: () =>
      JournalService.journalControllerGetJournalPlaylogV1(userId!, gameId!),
    enabled: !!userId && gameId != undefined,
    // A private journal answers 403 and a hidden game answers 404: both are
    // final states that must not spend the retry budget or surface an error.
    retry: (failureCount, error) =>
      !(
        error instanceof ApiError &&
        (error.status === 403 || error.status === 404)
      ) && failureCount < 2,
  });

  return {
    ...query,
    queryKey,
    invalidate,
    isPrivate: query.error instanceof ApiError && query.error.status === 403,
  };
}
