import { useEffect, useRef, useState } from "react";
import { Button, Stack } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ConnectionsService, OnboardingStatus } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { useOnboardingState } from "#@/components/onboarding/hooks/useOnboardingState";
import { useRouter } from "#@/util/link";

const CONNECTIONS_HREF = "/preferences/connections";
/** A store connected from the onboarding flow returns to its stores step. */
const ONBOARDING_STORES_HREF = "/wizard/init?step=stores";

export const ConnectionAuthCallback = ({ type }: { type: string }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const onboarding = useOnboardingState();
  const started = useRef(false);
  // Mutation observers detach during StrictMode's effect replay.
  const [error, setError] = useState<Error | null>(null);

  /**
   * The onboarding state decides where the round trip came from. On a cold
   * page it may still be loading when the server answers, so wait for it
   * instead of guessing (a wrong guess costs the user their place in the flow).
   */
  const resolveReturnHref = async () => {
    const known = onboarding.data?.status;
    if (known) {
      return known === OnboardingStatus.IN_PROGRESS
        ? ONBOARDING_STORES_HREF
        : CONNECTIONS_HREF;
    }
    try {
      const { data } = await onboarding.refetch();
      if (data?.status === OnboardingStatus.IN_PROGRESS) {
        return ONBOARDING_STORES_HREF;
      }
    } catch {
      // Fall through to the connections page.
    }
    return CONNECTIONS_HREF;
  };

  /**
   * The onboarding flow lives outside the app's tabs, so its return target is
   * pushed absolutely (the app would otherwise nest it under the current tab).
   */
  const pushReturn = async () => {
    const href = await resolveReturnHref();
    void router.push(
      href,
      href === ONBOARDING_STORES_HREF
        ? { replace: true, absolute: true }
        : { replace: true },
    );
  };

  const { mutate } = useMutation({
    retry: false,
    onError: setError,
    mutationFn: async () => {
      if (type !== "steam" && type !== "xbox") {
        throw new Error(t("preferences.messages.connectionUnsupported"));
      }
      const params = new URLSearchParams(window.location.search);
      if (params.has("error") || params.get("openid.mode") === "cancel") {
        throw new Error(t("preferences.messages.connectionAuthCancelled"));
      }
      const state = params.get("state");
      if (
        !state ||
        params.getAll("state").length !== 1 ||
        (type === "xbox" && !params.get("code"))
      ) {
        throw new Error(t("preferences.messages.connectionAuthInvalid"));
      }
      params.delete("state");
      return ConnectionsService.connectionsControllerCompleteRedirectAuthV1(
        type,
        {
          state,
          callbackParams: Object.fromEntries(params),
        },
      );
    },
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: ["connections"] });
      notifications.show({
        color: "green",
        message: t("preferences.messages.connectionSetup", { type }),
      });
      await pushReturn();
    },
  });
  useEffect(() => {
    // The server consumes auth state once; React StrictMode must not replay it.
    if (started.current) return;
    started.current = true;
    mutate();
  }, [mutate]);

  const backToOrigin = async () => {
    await pushReturn();
  };

  return (
    <Stack align="center" p="md">
      {!error && (
        <CenteredLoading
          message={t("preferences.messages.connectionAuthCompleting")}
        />
      )}
      {error && <CenteredErrorMessage error={error} />}
      {error && (
        <Button onClick={() => void backToOrigin()}>
          {t("preferences.actions.backToConnections")}
        </Button>
      )}
    </Stack>
  );
};
