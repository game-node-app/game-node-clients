import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ProfileService,
  type ApiError,
  type SlugAvailabilityDto,
} from "@repo/wrapper/server";

/** Same rule as the server (`PROFILE_USERNAME_MIN/MAX_LENGTH`). */
export const ONBOARDING_USERNAME_MIN_LENGTH = 3;
export const ONBOARDING_USERNAME_MAX_LENGTH = 20;

/** How long typing pauses before the availability request fires. */
export const ONBOARDING_USERNAME_DEBOUNCE_MS = 350;

export function isValidUsernameLength(value: string): boolean {
  const length = value.trim().length;

  return (
    length >= ONBOARDING_USERNAME_MIN_LENGTH &&
    length <= ONBOARDING_USERNAME_MAX_LENGTH
  );
}

/** One cached answer per name; a name never has to be checked twice. */
export function getSlugAvailabilityQueryKey(username: string): unknown[] {
  return ["profile", "slug-availability", username];
}

export interface UseSlugAvailabilityResult {
  /** The server answer for the name currently shown, once it is stable. */
  availability: SlugAvailabilityDto | undefined;
  /** A request is queued for the debounce or already in flight. */
  isChecking: boolean;
  /** The name fits the username rule, so the check runs. */
  isCheckable: boolean;
  isError: boolean;
  error: ApiError | null;
  refetch: () => void;
}

/**
 * Live availability of a username for the identity step. Requests are
 * debounced (350 ms), keyed by the name and skipped outside the username
 * rule, so a half-typed name never reaches the API.
 */
export function useSlugAvailability(
  username: string,
): UseSlugAvailabilityResult {
  const trimmed = username.trim();
  const [debounced, setDebounced] = useState(trimmed);

  useEffect(() => {
    if (trimmed === debounced) return;

    const timer = window.setTimeout(
      () => setDebounced(trimmed),
      ONBOARDING_USERNAME_DEBOUNCE_MS,
    );

    return () => window.clearTimeout(timer);
  }, [trimmed, debounced]);

  const isSettling = trimmed !== debounced;
  const isCheckable = isValidUsernameLength(debounced);

  const query = useQuery<SlugAvailabilityDto, ApiError>({
    queryKey: getSlugAvailabilityQueryKey(debounced),
    queryFn: () => ProfileService.profileControllerSlugAvailableV1(debounced),
    enabled: isCheckable,
    // The answer only changes when somebody takes the name.
    staleTime: 30_000,
    retry: 1,
  });

  return {
    availability: !isSettling && isCheckable ? query.data : undefined,
    isChecking:
      isSettling || (isCheckable && (query.isPending || query.isFetching)),
    isCheckable,
    isError: query.isError && !isSettling,
    error: !isSettling ? (query.error ?? null) : null,
    refetch: () => {
      void query.refetch();
    },
  };
}
