import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  OnboardingService,
  type UpdateOnboardingDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getOnboardingStateQueryKey } from "./useOnboardingState";

/**
 * PATCH of the onboarding status/step. Entering a counted step and skipping
 * both go through here; the server's answer replaces the cached state, so the
 * gate and the resume rule see the new status immediately.
 *
 * The mutation is silent on purpose: moving between steps must never be
 * interrupted by a notification.
 */
export function useUpdateOnboarding() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = getOnboardingStateQueryKey(userId);

  return useMutation({
    mutationFn: (dto: UpdateOnboardingDto) =>
      OnboardingService.onboardingControllerUpdateV1(dto),
    onMutate: async () => {
      // A read started before the write would answer with the previous state.
      await queryClient.cancelQueries({ queryKey });
    },
    onSuccess: (state) => {
      queryClient.setQueryData(queryKey, state);
    },
  });
}
