import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { normalizeLanguageList } from "#@/components/translation/util/contentTranslationLanguages";
import { createErrorNotification } from "#@/util";
import {
  ApiError,
  TranslationPreferencesResponseDto,
  TranslationsService,
} from "@repo/wrapper/server";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const CONTENT_TRANSLATION_PREFERENCE_DEFAULTS: TranslationPreferencesResponseDto =
  { autoTranslate: true, keepOriginal: [] };

const UPDATE_MUTATION_KEY = ["translations", "preferences", "update"];

export function getContentTranslationPreferencesKey(
  userId: string | null | undefined,
) {
  return ["translations", "preferences", userId ?? null];
}

/**
 * The viewer's content translation preferences (saved on the account).
 *
 * Signed-out readers get the defaults (translate everything). `isReady` stays
 * false while a signed-in reader's preferences are still loading, so content
 * waits on the original instead of flashing a translation the reader turned off.
 * A failed read falls back to the defaults.
 */
export function useContentTranslationPreferences() {
  const userId = useUserId();
  const { isPending: isSessionPending } = authClient.useSession();
  const queryClient = useQueryClient();
  const queryKey = getContentTranslationPreferencesKey(userId);

  const query = useQuery({
    queryKey,
    queryFn: () => TranslationsService.translationControllerGetPreferencesV1(),
    enabled: !!userId,
    retry: false,
  });

  return {
    ...query,
    queryKey,
    invalidate: () => queryClient.invalidateQueries({ queryKey }),
    preferences: query.data ?? CONTENT_TRANSLATION_PREFERENCE_DEFAULTS,
    isReady: userId
      ? query.data != undefined || query.isError
      : !isSessionPending,
  };
}

/**
 * Saves the viewer's preferences. Every change sends the whole object (the
 * endpoint replaces it) built from the cache, which already holds earlier
 * optimistic changes, so quick successive edits never undo each other. The
 * cache is reconciled with the server once the last pending save settles.
 */
export function useUpdateContentTranslationPreferences() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = getContentTranslationPreferencesKey(userId);

  const mutation = useMutation<
    TranslationPreferencesResponseDto,
    ApiError,
    TranslationPreferencesResponseDto,
    { previous: TranslationPreferencesResponseDto | undefined }
  >({
    mutationKey: UPDATE_MUTATION_KEY,
    mutationFn: (next) =>
      TranslationsService.translationControllerUpdatePreferencesV1(next),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey });
      const previous =
        queryClient.getQueryData<TranslationPreferencesResponseDto>(queryKey);
      queryClient.setQueryData(queryKey, next);
      return { previous };
    },
    onError: (error, _next, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      createErrorNotification(error);
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: UPDATE_MUTATION_KEY }) <= 1) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  const update = (patch: Partial<TranslationPreferencesResponseDto>) => {
    const current =
      queryClient.getQueryData<TranslationPreferencesResponseDto>(queryKey) ??
      CONTENT_TRANSLATION_PREFERENCE_DEFAULTS;
    const next = { ...current, ...patch };
    mutation.mutate({
      autoTranslate: next.autoTranslate,
      keepOriginal: normalizeLanguageList(next.keepOriginal),
    });
  };

  return { update, isPending: mutation.isPending };
}
