import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExtendedUseQueryResult } from "#@/util";
import {
  ApiError,
  PreferredPlatformDto,
  PreferredPlatformService,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components";

export const PREFERRED_PLATFORMS_QUERY_KEY = [
  "preferred",
  "platforms",
  "own",
] as const;

/** The signed-in user's preferred platforms (the list quick-add uses). */
export function preferredPlatformsOptions() {
  return queryOptions<PreferredPlatformDto[], ApiError>({
    queryKey: PREFERRED_PLATFORMS_QUERY_KEY,
    queryFn: () =>
      PreferredPlatformService.preferredPlatformControllerFindAllByUserIdV1(),
  });
}

export interface UsePreferredPlatformsOptions {
  /**
   * Keeps the read off until the caller needs it (e.g. a dropdown that was
   * never opened), so no request fires on mount.
   */
  enabled?: boolean;
}

export function usePreferredPlatforms(
  options?: UsePreferredPlatformsOptions,
): ExtendedUseQueryResult<PreferredPlatformDto[]> {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = [...PREFERRED_PLATFORMS_QUERY_KEY];
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey });
  };

  return {
    queryKey,
    invalidate,
    ...useQuery({
      ...preferredPlatformsOptions(),
      enabled: (options?.enabled ?? true) && !!userId,
    }),
  };
}
