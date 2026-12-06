import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import { FollowService } from "@repo/wrapper/server";
import { createErrorNotification, useRouter } from "#@/util";
import { useOpenGameSearch } from "#@/context";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryEntries } from "#@/components/library/hooks/useLibraryEntries";
import { useIsLibraryHidden } from "#@/components/library/hooks/useIsLibraryHidden";
import type { LibraryVisibilityProfile } from "#@/components/library/view/LibraryHiddenState";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { useFollowStatus } from "#@/components/follow/hooks/useFollowStatus";
import { invalidateFollowedUserQueries } from "#@/components/follow/hooks/useUserFollow";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { LibraryEmptyState } from "#@/components/library/primitives/LibraryEmptyState";
import { LibraryNoResultsState } from "#@/components/library/primitives/LibraryNoResultsState";
import { LibraryHiddenLibraryState } from "#@/components/library/primitives/LibraryHiddenLibraryState";
import { LibraryErrorState } from "#@/components/library/primitives/LibraryErrorState";
import type { LibraryNoResultsChip } from "#@/components/library/primitives/types";
import { LibraryGrid } from "#@/components/library/content/LibraryGrid";
import { LibraryTable } from "#@/components/library/content/LibraryTable";
import { LibraryList } from "#@/components/library/content/LibraryList";
import { LibraryGroupedSections } from "#@/components/library/content/LibraryGroupedSections";
import { LibraryCollectionReorderGrid } from "#@/components/library/collection/LibraryCollectionReorderGrid";
import { clearLibraryFilters } from "#@/components/library/state/libraryQuery";
import { useActiveLibraryChips } from "#@/components/library/desktop/useActiveLibraryChips";

type LibraryHiddenProfile = LibraryVisibilityProfile & {
  username?: string;
};

function LibraryHiddenContent({
  profile,
}: {
  profile: LibraryHiddenProfile | undefined;
}) {
  const { ownerId, viewerId } = useLibrary();
  const ownerProfile = useUserProfile(ownerId);
  const queryClient = useQueryClient();
  const redirectToAuth = useRedirectToAuth();
  const followStatus = useFollowStatus(viewerId, ownerId);
  const isFollowing = followStatus.data?.isFollowing ?? false;

  const followMutation = useMutation({
    mutationFn: () =>
      FollowService.followControllerRegisterFollowV1({
        followedUserId: ownerId,
      }),
    onError: createErrorNotification,
    onSuccess: () => {
      void invalidateFollowedUserQueries(queryClient, ownerId);
      void queryClient.invalidateQueries({ queryKey: ["follow"] });
    },
    onSettled: () => followStatus.invalidate(),
  });

  return (
    <LibraryHiddenLibraryState
      username={ownerProfile.data?.username ?? profile?.username}
      variant={
        profile?.libraryVisibility === "private" ? "private" : "followers"
      }
      following={isFollowing}
      onFollow={() => {
        if (!viewerId) {
          void redirectToAuth();
          return;
        }
        followMutation.mutate();
      }}
    />
  );
}

/**
 * Chooses the content layout (reorder grid, grouped sections, grid, table or
 * mobile list) and renders the states that apply to every layout: hidden
 * library for visitors, the owner's empty library, no results and the error
 * with retry. Grid/table/list only render items, skeletons and the end footer.
 */
export interface LibraryContentProps {
  className?: string;
}

export function LibraryContent({ className }: LibraryContentProps) {
  const { t } = useTranslation();
  const {
    ownerId,
    collectionId,
    query,
    breakpoint,
    reorderMode,
    isOwner,
    librarySummary,
    setQuery,
    patchQuery,
  } = useLibrary();
  const router = useRouter();
  const openGameSearch = useOpenGameSearch();
  const hidden = useIsLibraryHidden(ownerId);
  const chips = useActiveLibraryChips();
  const entriesQuery = useLibraryEntries({
    ownerId,
    collectionId,
    query,
    // Grouped sections own their listing; the flat one only drives the states.
    enabled: query.group == null,
  });

  if (reorderMode && isOwner) {
    return <LibraryCollectionReorderGrid className={className} />;
  }

  if (hidden.isHidden) {
    return <LibraryHiddenContent profile={hidden.profile} />;
  }

  const hasFilters = chips.length > 0;
  const clearAll = () => {
    setQuery(clearLibraryFilters({ ...query, search: "" }));
  };

  const isEmptyOwnerLibrary =
    isOwner &&
    collectionId == null &&
    librarySummary != undefined &&
    librarySummary.total === 0 &&
    !hasFilters;

  if (isEmptyOwnerLibrary) {
    return (
      <LibraryEmptyState
        onImport={() => void router.push("/importer")}
        onSearch={openGameSearch}
        className={className}
      />
    );
  }

  if (entriesQuery.isError) {
    return (
      <LibraryErrorState
        onRetry={() => void entriesQuery.refetch()}
        className={className}
      />
    );
  }

  const hasNoResults =
    entriesQuery.isSuccess &&
    !entriesQuery.isPlaceholderData &&
    entriesQuery.totalItems === 0;

  if (hasNoResults) {
    if (hasFilters) {
      const noResultsChips: LibraryNoResultsChip[] = chips.map((chip) => ({
        key: chip.key,
        label: chip.label,
        value: chip.value,
        onRemove: () => patchQuery(chip.clear),
      }));
      return (
        <LibraryNoResultsState
          chips={noResultsChips}
          onClear={clearAll}
          className={className}
        />
      );
    }

    if (collectionId != undefined) {
      if (!isOwner) {
        return (
          <LibraryEmptyState
            title={t("library.states.emptyVisitor.title")}
            description={t("library.states.emptyVisitor.description")}
            className={className}
          />
        );
      }
      return (
        <LibraryEmptyState
          title={t("library.collection.empty")}
          description={t("library.collection.emptyDescription")}
          className={className}
        />
      );
    }

    if (!isOwner) {
      return (
        <LibraryEmptyState
          title={t("library.states.emptyVisitor.title")}
          description={t("library.states.emptyVisitor.description")}
          className={className}
        />
      );
    }
  }

  if (query.group != null) {
    return <LibraryGroupedSections className={className} />;
  }

  if (breakpoint === "mobile") {
    return query.layout === "table" ? (
      <LibraryList className={className} />
    ) : (
      <LibraryGrid className={className} />
    );
  }

  return query.layout === "table" ? (
    <LibraryTable className={className} />
  ) : (
    <LibraryGrid className={className} />
  );
}
