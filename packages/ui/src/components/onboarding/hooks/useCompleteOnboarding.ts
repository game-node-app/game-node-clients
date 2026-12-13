import { useMutation, useQueryClient } from "@tanstack/react-query";
import { OnboardingService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { createErrorNotification } from "#@/util";
import type { OnboardingFocusMode } from "../types";
import { toApiFocusModes } from "./onboardingApiMappings";
import { invalidateOnboardingResults } from "./invalidateOnboardingResults";
import { getOnboardingStateQueryKey } from "./useOnboardingState";

/**
 * Closes the flow: unlocks the milestone, awards the XP and answers with the
 * completion the done screen renders. Idempotent, so re-entering `done` can
 * call it again to recover the completion after a refresh.
 */
export function useCompleteOnboarding() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = getOnboardingStateQueryKey(userId);

  return useMutation({
    mutationFn: (focusModes: OnboardingFocusMode[]) =>
      OnboardingService.onboardingControllerCompleteV1({
        focusModes: toApiFocusModes(focusModes),
      }),
    onSuccess: (completion) => {
      queryClient.setQueryData(queryKey, completion.state);
      void invalidateOnboardingResults(queryClient);
    },
    onError: createErrorNotification,
  });
}
