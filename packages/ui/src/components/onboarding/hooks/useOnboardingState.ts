import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  OnboardingService,
  type OnboardingStateDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import type { ExtendedUseQueryResult } from "#@/util";

/**
 * Query key of the onboarding state. The user id keeps two accounts signing in
 * on the same device from sharing a status.
 */
export function getOnboardingStateQueryKey(
  userId: string | undefined | null,
): unknown[] {
  return ["onboarding", userId ?? null];
}

/**
 * The signed-in user's onboarding status and last step. A user without a row
 * (legacy account) is answered as completed by the server. The read never runs
 * without a session, so the public welcome screen fires no request.
 */
export function useOnboardingState(): ExtendedUseQueryResult<OnboardingStateDto> {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = getOnboardingStateQueryKey(userId);

  return {
    queryKey,
    invalidate: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
    ...useQuery({
      queryKey,
      queryFn: () => OnboardingService.onboardingControllerFindStateV1(),
      enabled: !!userId,
    }),
  };
}
