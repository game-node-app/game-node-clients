import { useEffect } from "react";
import { authClient, useRouter, useUserId, useOnboardingState } from "@repo/ui";
import {
  hasOnboardingGateRedirected,
  markOnboardingGateRedirected,
  ONBOARDING_PATH,
  shouldOpenOnboarding,
} from "@/components/onboarding/onboardingGateRules";

/**
 * Takes a signed-in user whose onboarding is still `not_started` to the flow,
 * once per device session. Mounted next to the router outlet, so it runs on
 * launch, after a sign-in and whenever the session or the state changes.
 */
export function OnboardingGate() {
  const router = useRouter();
  const userId = useUserId();
  const { isPending: sessionPending } = authClient.useSession();
  const onboardingState = useOnboardingState();
  const path = router.asPath ?? router.pathname;

  const stateLoading = onboardingState.isPending;
  const stateFailed = onboardingState.isError;
  const status = onboardingState.data?.status;

  useEffect(() => {
    if (
      !shouldOpenOnboarding({
        sessionPending,
        userId,
        status,
        stateLoading,
        stateFailed,
        path,
        alreadyRedirected: !!userId && hasOnboardingGateRedirected(userId),
      })
    ) {
      return;
    }

    markOnboardingGateRedirected(userId!);
    void router.push(ONBOARDING_PATH, { absolute: true });
  }, [router, sessionPending, userId, status, stateLoading, stateFailed, path]);

  return null;
}
