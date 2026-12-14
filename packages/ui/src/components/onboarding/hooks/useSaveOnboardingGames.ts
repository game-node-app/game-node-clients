import { useMutation, useQueryClient } from "@tanstack/react-query";
import { OnboardingService } from "@repo/wrapper/server";
import { createErrorNotification, trackEvent } from "#@/util";
import type { OnboardingPick } from "../types";
import { toApiPickStatus } from "./onboardingApiMappings";
import { invalidateOnboardingResults } from "./invalidateOnboardingResults";

/**
 * Saves the draft picks to the library (idempotent on the server). The caller
 * owns the diff against what was already saved and the library state, so only
 * new or edited, representable picks arrive here; the answer lists the entries
 * the call created, which are the only ones the flow may delete later.
 */
export function useSaveOnboardingGames() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (picks: OnboardingPick[]) =>
      OnboardingService.onboardingControllerSaveGamesV1({
        picks: picks.map((pick) => ({
          gameId: pick.gameId,
          status: toApiPickStatus(pick.status),
          isFavorite: pick.isFavorite,
        })),
      }),
    onSuccess: (result, picks) => {
      const statusByGameId = new Map(
        picks.map((pick) => [pick.gameId, toApiPickStatus(pick.status)]),
      );

      for (const gameId of result.createdGameIds) {
        const status = statusByGameId.get(gameId);

        if (status == null) continue;

        trackEvent("game_added", {
          game_id: gameId,
          status,
          surface: "onboarding",
        });
      }

      return invalidateOnboardingResults(queryClient);
    },
    onError: createErrorNotification,
  });
}
