import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PreferredPlatformService,
  type GamePlatform,
  type PreferredPlatformDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { PREFERRED_PLATFORMS_QUERY_KEY } from "#@/components/preferred-platform/hooks/usePreferredPlatforms";
import { createErrorNotification } from "#@/util";
import { applyPreferredPlatformToggle } from "./preferencesModel";

interface ToggleVariables {
  platform: GamePlatform;
  enabled: boolean;
}

/**
 * Enables or disables a preferred platform from the preferences step. The
 * stored list is updated optimistically (see `applyPreferredPlatformToggle`),
 * restored when the request fails, and refetched once it settles.
 */
export function usePreferredPlatformToggle() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = [...PREFERRED_PLATFORMS_QUERY_KEY];

  const mutation = useMutation({
    mutationFn: ({ platform, enabled }: ToggleVariables) =>
      PreferredPlatformService.preferredPlatformControllerCreateOrUpdateV1({
        platformId: platform.id,
        isEnabled: enabled,
      }),
    onMutate: async ({ platform, enabled }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous =
        queryClient.getQueryData<PreferredPlatformDto[]>(queryKey);

      queryClient.setQueryData<PreferredPlatformDto[]>(queryKey, (current) =>
        applyPreferredPlatformToggle(
          current ?? [],
          platform,
          enabled,
          userId,
          new Date().toISOString(),
        ),
      );

      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
      createErrorNotification(error);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  return {
    toggle: mutation.mutate,
    isPending: mutation.isPending,
  };
}
