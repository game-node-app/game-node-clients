import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreateLibraryViewDto,
  LibraryView,
  LibraryViewsService,
  UpdateLibraryViewDto,
} from "@repo/wrapper/server";
import type { ExtendedUseQueryResult } from "#@/util/types/ExtendedUseQueryResult";
import { createErrorNotification } from "#@/util";
import { useUserId } from "#@/components/auth/hooks/useUserId";

export function getLibraryViewsQueryKey(): readonly unknown[] {
  return ["library", "views"];
}

/**
 * Saved views of the signed-in user, in position order. The route is always
 * scoped to the caller, so the key needs no owner id; it is disabled while
 * signed out to avoid a 401.
 */
export function useLibraryViews(): ExtendedUseQueryResult<LibraryView[]> {
  const queryClient = useQueryClient();
  const viewerId = useUserId();
  const queryKey = [...getLibraryViewsQueryKey()];

  return {
    ...useQuery({
      queryKey,
      queryFn: () => LibraryViewsService.libraryViewsControllerFindOwnV1(),
      enabled: !!viewerId,
    }),
    queryKey,
    invalidate: () =>
      queryClient.invalidateQueries({ queryKey: getLibraryViewsQueryKey() }),
  };
}

function useInvalidateLibraryViews() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: getLibraryViewsQueryKey() });
}

export function useCreateLibraryViewMutation() {
  const invalidate = useInvalidateLibraryViews();

  return useMutation({
    mutationFn: (dto: CreateLibraryViewDto) =>
      LibraryViewsService.libraryViewsControllerCreateV1(dto),
    onError: createErrorNotification,
    onSuccess: () => invalidate(),
  });
}

export function useUpdateLibraryViewMutation() {
  const invalidate = useInvalidateLibraryViews();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateLibraryViewDto }) =>
      LibraryViewsService.libraryViewsControllerUpdateV1(id, dto),
    onError: createErrorNotification,
    onSuccess: () => invalidate(),
  });
}

export function useDeleteLibraryViewMutation() {
  const invalidate = useInvalidateLibraryViews();

  return useMutation({
    mutationFn: (id: string) =>
      LibraryViewsService.libraryViewsControllerDeleteV1(id),
    onError: createErrorNotification,
    onSuccess: () => invalidate(),
  });
}

export function useSaveLibraryViewOrderMutation() {
  const invalidate = useInvalidateLibraryViews();

  return useMutation({
    mutationFn: (viewIds: string[]) =>
      LibraryViewsService.libraryViewsControllerSaveOrderV1({ viewIds }),
    onError: createErrorNotification,
    onSuccess: () => invalidate(),
  });
}
