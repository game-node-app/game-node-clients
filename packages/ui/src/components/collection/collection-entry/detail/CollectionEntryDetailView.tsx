import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Skeleton, Stack, Text, Title, type StackProps } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import type {
  CollectionEntry,
  CreateUpdateCollectionEntryDto,
  CollectionEntryListItemDto,
  GamePlatform,
  GameRepositoryFindOneDto,
} from "@repo/wrapper/server";
import { CollectionsEntriesService } from "@repo/wrapper/server";
import {
  IconClock,
  IconCloudCheck,
  IconLock,
  IconStarFilled,
  IconTrash,
  IconTrophy,
} from "@tabler/icons-react";
import { CollectionEntryAchievementTracker } from "./CollectionEntryAchievementTracker";
import { useCollectionEntry } from "#@/components/collection/collection-entry/hooks/useCollectionEntry";
import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { CollectionEntryEditModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryEditModal";
import { CollectionEntryRemoveModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryRemoveModal";
import { useCollectionEntryVisibilityMutation } from "#@/components/collection/collection-entry/visibility/useCollectionEntryVisibilityMutation";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { useGame } from "#@/components/game/hooks/useGame";
import { useRelatedGames } from "#@/components/game/hooks/useRelatedGames";
import { GameCoverPickerModal } from "#@/components/game/info/GameCoverPickerModal";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { useGameAchievementsV2 } from "#@/components/game/achievement/hooks/useGameAchievementsV2";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useLibraryBreakpoint } from "#@/components/library/hooks/useLibraryBreakpoint";
import { LibraryProvider } from "#@/components/library/context/LibraryContext";
import { LibrarySidebar } from "#@/components/library/desktop/LibrarySidebar";
import { LibraryAddToCollectionPicker } from "#@/components/library/actions/LibraryAddToCollectionPicker";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { getLibraryPlaytimeHours } from "#@/components/library/util/formatLibraryEntry";
import type { LibraryEntryStatus } from "#@/components/library/state";
import {
  readLibraryEntryNavContext,
  type LibraryEntryNavMatch,
} from "#@/components/library/state/libraryEntryNavigation";
import { useAccumulatedPlaytimeForGame } from "#@/components/playtime/hooks/useAccumulatedPlaytimeForGame";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import {
  cn,
  createErrorNotification,
  isNotFoundApiError,
  Modal,
  useRouter,
} from "#@/util";
import { EntryComparisonCard, EntryRecordFields } from "./primitives";
import { useLibraryEntriesByGameIds } from "./hooks/useLibraryEntriesByGameIds";
import {
  CollectionEntryAchievementsCard,
  getCollectionEntryAchievementProgress,
  CollectionEntryDlcsCard,
  CollectionEntryFranchiseCard,
  CollectionEntryHero,
  CollectionEntryJournalCard,
  CollectionEntryMobileRecordCard,
  CollectionEntryNavBar,
  CollectionEntryPlaytimeCard,
  CollectionEntryReviewCard,
} from "./sections";
import { formatEntryRating } from "./sections/format";

/**
 * Minimum available width inside the entry container before the library rail
 * opens inline by default (same tier as `LIBRARY_INLINE_SIDEBAR_MIN_WIDTH`).
 */
const ENTRY_INLINE_SIDEBAR_MIN_WIDTH = 1024;

/** Relations needed by the hero, record details and the review/playtime cards. */
const ENTRY_GAME_VIEW_DTO: GameRepositoryFindOneDto = {
  relations: {
    cover: true,
    screenshots: true,
    artworks: true,
    genres: true,
    involvedCompanies: {
      company: true,
    },
    platforms: true,
  },
};

type SaveState = "saved" | "saving" | "error";
type MobileTab = "summary" | "journal" | "achievements";

interface Props extends StackProps {
  userId: string;
  collectionEntryId: string;
  withTitle?: boolean;
  onGoBack?: () => void;
  backgroundImageSize?: ImageSize;
}

function buildEntryBody(
  entry: CollectionEntry,
): CreateUpdateCollectionEntryDto {
  return {
    collectionIds: entry.collections.map((collection) => collection.id),
    gameId: entry.gameId,
    platformIds: entry.ownedPlatforms.map((platform) => platform.id),
    status: entry.status as CreateUpdateCollectionEntryDto.status,
    startedAt: entry.startedAt,
    finishedAt: entry.finishedAt,
    visibility: entry.visibility as CreateUpdateCollectionEntryDto.visibility,
  };
}

/**
 * Complete game-in-library page (Figma W7′/W8′ desktop and M8′/M9′ mobile).
 *
 * The owner edits the entry inline (status, favorite, dates, platforms,
 * collections, visibility, journal privacy, cover and removal) with the same
 * auto-save contract as the library panel. Visitors compare their record with
 * the owner's, edit their own entry or add the game to their library.
 */
const CollectionEntryDetailView = ({
  userId,
  collectionEntryId,
  onGoBack,
  withTitle = true,
  backgroundImageSize = ImageSize.SCREENSHOT_HUGE,
  ...others
}: Props) => {
  const { t, i18n } = useTranslation();
  const language = i18n?.resolvedLanguage || i18n?.language || "en";
  const router = useRouter();
  const queryClient = useQueryClient();
  const viewerId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const breakpoint = useLibraryBreakpoint();
  const isMobile = breakpoint === "mobile";

  const profileQuery = useUserProfile(userId);
  const collectionEntryQuery = useCollectionEntry(collectionEntryId);
  const entry = collectionEntryQuery.data;
  const gameId = entry?.gameId;

  const isOwner = viewerId != null && viewerId === userId;
  const isSignedIn = viewerId != null;
  const ownerName = profileQuery.data?.username;

  const gameQuery = useGame(gameId, ENTRY_GAME_VIEW_DTO, {
    ownerUserId: userId,
  });
  const game = gameQuery.data;

  const relatedQuery = useRelatedGames(gameId);
  const related = relatedQuery.data;
  const dlcs = useMemo(() => related?.dlcs ?? [], [related?.dlcs]);
  const expansions = useMemo(
    () => related?.expansions ?? [],
    [related?.expansions],
  );
  const franchise = related?.franchise ?? null;
  const franchiseGames = useMemo(
    () =>
      (related?.franchiseGames ?? []).filter((candidate) => {
        return candidate.id !== gameId;
      }),
    [gameId, related?.franchiseGames],
  );

  const relatedGameIds = useMemo(
    () => [
      ...dlcs.map((candidate) => candidate.id),
      ...expansions.map((candidate) => candidate.id),
      ...franchiseGames.map((candidate) => candidate.id),
    ],
    [dlcs, expansions, franchiseGames],
  );
  const ownerEntriesQuery = useLibraryEntriesByGameIds(userId, relatedGameIds);

  const ownCollectionEntryQuery = useOwnCollectionEntryForGameId(gameId);
  const ownEntry = ownCollectionEntryQuery.data ?? null;

  const accumulatedQuery = useAccumulatedPlaytimeForGame(userId, gameId ?? 0);
  const ownAccumulatedQuery = useAccumulatedPlaytimeForGame(
    !isOwner ? viewerId : undefined,
    gameId ?? 0,
  );
  const reviewQuery = useReviewForUserIdAndGameId(userId, gameId);
  const ownReviewQuery = useReviewForUserIdAndGameId(
    !isOwner ? viewerId : undefined,
    gameId,
  );
  const achievementsQuery = useGameAchievementsV2(userId, gameId ?? 0, true, {
    enabled: gameId != undefined,
  });
  const achievementProgress = getCollectionEntryAchievementProgress(
    achievementsQuery.data,
  );

  const [localEntry, setLocalEntry] = useState<CollectionEntry | null>(null);
  const currentEntry = localEntry ?? entry;
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [mobileTab, setMobileTab] = useState<MobileTab>("summary");
  const [navMatch, setNavMatch] = useState<LibraryEntryNavMatch | null>(null);

  const [coverOpened, coverUtils] = useDisclosure(false);
  const [platformsOpened, platformsUtils] = useDisclosure(false);
  const [collectionsOpened, collectionsUtils] = useDisclosure(false);
  const [removeOpened, removeUtils] = useDisclosure(false);
  const [ownEditorOpened, ownEditorUtils] = useDisclosure(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query result is the source of truth after a refetch
    setLocalEntry(entry ?? null);
  }, [entry]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only readable after mount (SSR-safe)
    setNavMatch(readLibraryEntryNavContext(userId, collectionEntryId));
  }, [userId, collectionEntryId]);

  const updateMutation = useMutation({
    mutationFn: (body: CreateUpdateCollectionEntryDto) =>
      CollectionsEntriesService.collectionsEntriesControllerCreateOrUpdateV1(
        body,
      ),
    onSuccess: (saved) => {
      if (typeof saved === "object" && saved != null) {
        const next = saved as Partial<CollectionEntry>;
        if (typeof next.id === "string") {
          setLocalEntry((previous) => {
            if (previous == null || previous.id !== next.id) return previous;
            return {
              ...previous,
              ...(next.status != null ? { status: next.status } : {}),
              ...(next.startedAt !== undefined
                ? { startedAt: next.startedAt }
                : {}),
              ...(next.finishedAt !== undefined
                ? { finishedAt: next.finishedAt }
                : {}),
              ...(next.collections != null
                ? { collections: next.collections }
                : {}),
              ...(next.ownedPlatforms != null
                ? { ownedPlatforms: next.ownedPlatforms }
                : {}),
              ...(next.isFavorite !== undefined
                ? { isFavorite: next.isFavorite }
                : {}),
              ...(next.visibility != null
                ? { visibility: next.visibility }
                : {}),
              ...(next.isJournalPrivate !== undefined
                ? { isJournalPrivate: next.isJournalPrivate }
                : {}),
            };
          });
        }
      }
      setSaveState("saved");
      void collectionEntryQuery.refetch();
      void invalidateLibraryContentQueries(queryClient);
    },
    onError: (error) => {
      createErrorNotification(error);
      setSaveState("error");
    },
  });

  const favoriteMutation = useMutation({
    mutationFn: (isFavorite: boolean) =>
      CollectionsEntriesService.collectionsEntriesControllerChangeFavoriteStatusV1(
        gameId!,
        { isFavorite },
      ),
    onMutate: (isFavorite) => {
      setLocalEntry((previous) =>
        previous != null ? { ...previous, isFavorite } : previous,
      );
      setSaveState("saving");
    },
    onSuccess: () => {
      setSaveState("saved");
      void invalidateLibraryContentQueries(queryClient);
    },
    onError: (error, isFavorite) => {
      setLocalEntry((previous) =>
        previous != null ? { ...previous, isFavorite: !isFavorite } : previous,
      );
      setSaveState("error");
      createErrorNotification(error);
    },
  });

  const visibilityMutation = useCollectionEntryVisibilityMutation();

  const journalPrivacyMutation = useMutation({
    mutationFn: (isJournalPrivate: boolean) =>
      CollectionsEntriesService.collectionsEntriesControllerChangeJournalVisibilityV1(
        gameId!,
        { isJournalPrivate },
      ),
    onSuccess: (_result, isJournalPrivate) => {
      setLocalEntry((previous) =>
        previous != null ? { ...previous, isJournalPrivate } : previous,
      );
      notifications.show({
        message: t("library.entryPage.journalPrivacyUpdated"),
      });
      void queryClient.invalidateQueries({ queryKey: ["journal"] });
    },
    onError: createErrorNotification,
  });

  const ownStatusMutation = useMutation({
    mutationFn: (status: LibraryEntryStatus) => {
      if (ownEntry == null) {
        throw new Error("The viewer has no entry for this game");
      }
      const body = buildEntryBody({
        ...ownEntry,
        status: status as CollectionEntry.status,
      });
      return CollectionsEntriesService.collectionsEntriesControllerCreateOrUpdateV1(
        body,
      );
    },
    onSuccess: () => {
      void ownCollectionEntryQuery.invalidate();
      void invalidateLibraryContentQueries(queryClient);
    },
    onError: createErrorNotification,
  });

  const defaultBackLabel = isOwner
    ? t("library.entryPage.allGames")
    : t("library.entryPage.ownerLibrary", { username: ownerName ?? "" });
  const backLabel = navMatch?.context.backLabel ?? defaultBackLabel;

  const handleGoBack = useCallback(() => {
    if (onGoBack) {
      onGoBack();
      return;
    }
    void router.push(navMatch?.context.backHref ?? `/library/${userId}`);
  }, [navMatch?.context.backHref, onGoBack, router, userId]);

  const saveEntry = (patch: Partial<CollectionEntry>) => {
    if (currentEntry == null) return;
    const next: CollectionEntry = { ...currentEntry, ...patch };
    setLocalEntry(next);
    setSaveState("saving");
    updateMutation.mutate(buildEntryBody(next));
  };

  const handleStatus = (status: LibraryEntryStatus) => {
    if (currentEntry == null || status === currentEntry.status) return;
    saveEntry({ status: status as CollectionEntry.status });
  };

  const handleDateChange = (
    field: "startedAt" | "finishedAt",
    value: string | null,
  ) => {
    saveEntry({ [field]: value } as Partial<CollectionEntry>);
  };

  const handleRemovePlatform = (platformId: number) => {
    if (currentEntry == null) return;
    saveEntry({
      ownedPlatforms: currentEntry.ownedPlatforms.filter(
        (platform) => platform.id !== platformId,
      ),
    });
  };

  const togglePlatform = (platform: GamePlatform) => {
    if (currentEntry == null) return;
    const selected = currentEntry.ownedPlatforms.some(
      (owned) => owned.id === platform.id,
    );
    saveEntry({
      ownedPlatforms: selected
        ? currentEntry.ownedPlatforms.filter(
            (owned) => owned.id !== platform.id,
          )
        : [...currentEntry.ownedPlatforms, platform],
    });
  };

  const handleRemoveCollection = (collectionId: string) => {
    if (currentEntry == null) return;
    saveEntry({
      collections: currentEntry.collections.filter(
        (collection) => collection.id !== collectionId,
      ),
    });
  };

  const handleVisibilityChange = async (visible: boolean) => {
    if (currentEntry == null) return;
    const previous = (currentEntry.visibility ??
      "public") as LibraryVisibilityLevel;
    const next: LibraryVisibilityLevel = visible
      ? previous === "private"
        ? "public"
        : previous
      : "private";
    if (next === previous) return;

    setLocalEntry({
      ...currentEntry,
      visibility: next as CollectionEntry.visibility,
    });
    setSaveState("saving");
    try {
      await visibilityMutation.mutateAsync({
        gameId: currentEntry.gameId,
        visibility: next,
      });
      setSaveState("saved");
    } catch {
      // The mutation already reports the error.
      setLocalEntry({
        ...currentEntry,
        visibility: previous as CollectionEntry.visibility,
      });
      setSaveState("error");
    }
  };

  const closeCollections = () => {
    collectionsUtils.close();
    void collectionEntryQuery.refetch();
    void invalidateLibraryContentQueries(queryClient);
  };

  const toggleFavorite = () => {
    if (currentEntry == null) return;
    favoriteMutation.mutate(!currentEntry.isFavorite);
  };

  const toggleJournalPrivacy = () => {
    if (currentEntry == null) return;
    journalPrivacyMutation.mutate(!currentEntry.isJournalPrivate);
  };

  const copyLink = async () => {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard is not available");
      }
      await navigator.clipboard.writeText(window.location.href);
      notifications.show({ message: t("library.notifications.linkCopied") });
    } catch (error) {
      createErrorNotification(
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  };

  const openOwnEditor = () => {
    if (!isSignedIn) {
      void redirectToAuth();
      return;
    }
    ownEditorUtils.open();
  };

  const closeOwnEditor = () => {
    ownEditorUtils.close();
    void ownCollectionEntryQuery.invalidate();
  };

  const openMobileSection = (tab: MobileTab, sectionId?: string) => {
    setMobileTab(tab);
    if (sectionId == null || typeof window === "undefined") return;
    window.requestAnimationFrame(() => {
      document
        .getElementById(sectionId)
        ?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    });
  };

  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (typeof width === "number" && width > 0) {
        setContainerWidth(Math.round(width));
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const canShowSidebar = breakpoint === "laptop" || breakpoint === "desktop";
  const hasInlineRoom =
    breakpoint === "desktop" &&
    (containerWidth == null ||
      containerWidth >= ENTRY_INLINE_SIDEBAR_MIN_WIDTH);
  const overlaySidebar = !hasInlineRoom;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the rail state when the layout tier or available width tier changes
    setSidebarOpen(canShowSidebar && hasInlineRoom);
  }, [canShowSidebar, hasInlineRoom]);

  const navigateToLibrary = useCallback(
    (href: string) => {
      void router.push(href);
    },
    [router],
  );

  /*
   * A hidden entry answers the same 404 as a missing one. Never retried
   * (`useCollectionEntry`) and never toasted: render the shared "not visible"
   * notice instead of an empty page.
   */
  if (isNotFoundApiError(collectionEntryQuery.error)) {
    return (
      <Stack
        {...others}
        align={"center"}
        justify={"center"}
        gap={"xs"}
        py={"xl"}
        className={cn("w-full", others.className)}
        data-testid={"collection-entry-hidden-state"}
      >
        <IconLock size={40} className={"text-dimmed"} aria-hidden />
        <Title size={"h3"} className={"text-center"}>
          {t("libraryVisibility.hidden.title")}
        </Title>
        <Text c={"dimmed"} className={"text-center max-w-md"}>
          {t("libraryVisibility.hidden.description")}
        </Text>
      </Stack>
    );
  }

  if (currentEntry == null || gameId == undefined) {
    return (
      <Stack
        {...others}
        className={cn("flex w-full flex-col gap-4", others.className)}
      >
        <Skeleton height={240} radius={16} />
        <Skeleton height={360} radius={16} />
      </Stack>
    );
  }

  const accumulatedSeconds = accumulatedQuery.data?.totalPlaytimeSeconds ?? 0;
  const playtimeHours = getLibraryPlaytimeHours(accumulatedSeconds);
  const ratingValue =
    reviewQuery.data?.rating != null
      ? formatEntryRating(reviewQuery.data.rating, language)
      : "—";
  const achievementTileValue =
    achievementProgress.totalCount > 0
      ? `${achievementProgress.obtainedCount}/${achievementProgress.totalCount}`
      : "—";

  const ownerRecordCard = (
    <section
      className="flex w-full flex-col gap-5 rounded-[16px] border border-nav-border bg-nav-surface p-5"
      data-slot="entry-owner-record"
    >
      <div className="flex w-full items-center gap-2">
        <p className="min-w-0 truncate text-[16px] font-semibold text-nav-text">
          {t("library.entryPage.record.title")}
        </p>
        <span className="min-w-px flex-1" aria-hidden />
        <span
          className={cn(
            "flex shrink-0 items-center gap-1 text-[12px]",
            saveState === "error" ? "text-status-danger-text" : "text-dimmed-1",
          )}
          aria-live="polite"
          data-slot="entry-save-state"
          data-state={saveState}
        >
          <IconCloudCheck size={14} aria-hidden />
          {saveState === "saving"
            ? t("library.entryPage.record.saving")
            : saveState === "error"
              ? t("library.entryPage.record.saveError")
              : t("library.entryPage.record.saved")}
        </span>
      </div>

      <EntryRecordFields
        entry={currentEntry}
        onDateChange={handleDateChange}
        onRemovePlatform={handleRemovePlatform}
        onOpenPlatforms={platformsUtils.open}
        onRemoveCollection={handleRemoveCollection}
        onOpenCollections={collectionsUtils.open}
        onVisibilityChange={(visible) => void handleVisibilityChange(visible)}
        visibleHelper={t("library.entryPage.record.visibleHelper")}
        hiddenHelper={t("library.entryPage.record.hiddenHelper")}
      />

      <div className="h-px w-full bg-nav-border" aria-hidden />

      <button
        type="button"
        onClick={removeUtils.open}
        className="flex items-center gap-1.5 text-[13px] font-medium text-status-danger-text transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <IconTrash size={14} aria-hidden />
        {t("library.entryPage.record.remove")}
      </button>
    </section>
  );

  const hero = (
    <CollectionEntryHero
      entry={currentEntry}
      game={game}
      ownerProfile={profileQuery.data}
      isOwner={isOwner}
      ownEntry={ownEntry}
      isSignedIn={isSignedIn}
      isMobile={isMobile}
      onStatusChange={handleStatus}
      onToggleFavorite={toggleFavorite}
      onOwnStatusChange={(status) => ownStatusMutation.mutate(status)}
      onOpenAddOwn={openOwnEditor}
      onCopyLink={() => void copyLink()}
      onChangeCover={coverUtils.open}
      onToggleJournalPrivacy={toggleJournalPrivacy}
      onRequestRemove={removeUtils.open}
      onGoBack={handleGoBack}
      backLabel={backLabel}
      isPending={updateMutation.isPending || favoriteMutation.isPending}
      backdropImageSize={backgroundImageSize}
    />
  );

  const dialogs = (
    <>
      {coverOpened && game != null ? (
        <GameCoverPickerModal opened onClose={coverUtils.close} game={game} />
      ) : null}

      <CollectionEntryEditModal
        gameId={gameId}
        opened={ownEditorOpened}
        onClose={closeOwnEditor}
      />

      <CollectionEntryRemoveModal
        gameId={gameId}
        opened={removeOpened}
        onClose={removeUtils.close}
        onSuccess={handleGoBack}
      />

      <Modal
        opened={platformsOpened}
        onClose={platformsUtils.close}
        title={t("library.entryPage.record.platforms")}
        size="md"
      >
        <div className="flex flex-wrap gap-2">
          {(game?.platforms ?? []).map((platform) => {
            const selected = currentEntry.ownedPlatforms.some(
              (owned) => owned.id === platform.id,
            );
            return (
              <button
                key={platform.id}
                type="button"
                onClick={() => togglePlatform(platform)}
                aria-pressed={selected}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                  selected
                    ? "border-brand bg-nav-accent-subtle text-brand"
                    : "border-nav-border bg-nav-canvas text-nav-muted hover:text-nav-text",
                )}
              >
                {platform.abbreviation || platform.name}
              </button>
            );
          })}
        </div>
      </Modal>

      <Modal
        opened={collectionsOpened}
        onClose={closeCollections}
        title={t("library.panel.addToCollection")}
        size="md"
      >
        <LibraryAddToCollectionPicker
          entryIds={[currentEntry.id]}
          entries={[currentEntry as unknown as CollectionEntryListItemDto]}
          onClose={closeCollections}
        />
      </Modal>
    </>
  );

  const desktopLayout = (
    <div
      ref={containerRef}
      className="relative flex w-full items-start gap-6"
      data-slot="collection-entry-desktop-layout"
    >
      {sidebarOpen && !overlaySidebar ? (
        <LibrarySidebar
          variant="inline"
          onCollapsedChange={() => setSidebarOpen(false)}
        />
      ) : null}

      {sidebarOpen && overlaySidebar ? (
        <>
          <div
            aria-hidden
            className="fixed inset-0 z-30 bg-media-scrim/40"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 z-40">
            <LibrarySidebar
              variant="overlay"
              className="sticky top-[72px]"
              onCollapsedChange={() => setSidebarOpen(false)}
            />
          </div>
        </>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <CollectionEntryNavBar
          userId={userId}
          collectionEntryId={collectionEntryId}
          ownerName={ownerName}
          isOwner={isOwner}
          onGoBack={onGoBack ? handleGoBack : undefined}
          showSidebarToggle={canShowSidebar && !sidebarOpen}
          onOpenSidebar={() => setSidebarOpen(true)}
        />
        {hero}

        <div className="flex w-full flex-col items-start gap-4 xl:flex-row">
          <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
            <CollectionEntryPlaytimeCard
              userId={userId}
              gameId={gameId}
              ownerName={ownerName}
              isOwner={isOwner}
            />
            <CollectionEntryReviewCard
              userId={userId}
              gameId={gameId}
              ownerName={ownerName}
              isOwner={isOwner}
            />
            <CollectionEntryJournalCard
              userId={userId}
              gameId={gameId}
              ownerName={ownerName}
              isOwner={isOwner}
              entry={currentEntry}
              totalPlaytimeSeconds={accumulatedSeconds}
            />
            <CollectionEntryDlcsCard
              userId={userId}
              ownerName={ownerName}
              isOwner={isOwner}
              dlcs={dlcs}
              expansions={expansions}
              ownerEntriesByGameId={ownerEntriesQuery.entriesByGameId}
            />
            <CollectionEntryFranchiseCard
              userId={userId}
              franchise={franchise}
              games={franchiseGames}
              ownerEntriesByGameId={ownerEntriesQuery.entriesByGameId}
            />
          </div>

          <div className="flex w-full shrink-0 flex-col gap-4 xl:sticky xl:top-4 xl:w-[360px]">
            {isOwner ? (
              ownerRecordCard
            ) : (
              <EntryComparisonCard
                ownerName={ownerName ?? ""}
                ownerEntry={currentEntry}
                viewerEntry={ownEntry}
                ownerPlaytimeSeconds={accumulatedSeconds}
                viewerPlaytimeSeconds={
                  ownAccumulatedQuery.data?.totalPlaytimeSeconds
                }
                ownerRating={reviewQuery.data?.rating}
                viewerRating={ownReviewQuery.data?.rating}
                onEditOwnRecord={openOwnEditor}
                hasOwnEntry={ownEntry != null}
              />
            )}
            <CollectionEntryAchievementsCard
              userId={userId}
              gameId={gameId}
              ownerName={ownerName}
              isOwner={isOwner}
            />
          </div>
        </div>
      </div>
      {dialogs}
    </div>
  );

  const summaryTileClass =
    "flex min-w-0 flex-col items-start gap-0.5 overflow-clip rounded-[10px] border border-nav-border bg-nav-surface px-3 py-2.5 text-left transition-colors hover:bg-nav-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";
  const tabClass = (active: boolean) =>
    cn(
      "flex min-w-0 flex-1 items-center justify-center rounded-[7px] py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
      active ? "bg-nav-raised text-nav-text" : "text-dimmed-1",
    );

  const mobileLayout = (
    <div
      className="flex w-full flex-col gap-4 pb-6"
      data-slot="collection-entry-mobile-layout"
    >
      {hero}

      <div className="grid w-full grid-cols-3 gap-2 px-4">
        <button
          type="button"
          onClick={() => openMobileSection("summary", "entry-playtime-card")}
          className={summaryTileClass}
          data-slot="entry-summary-playtime"
        >
          <span className="flex min-w-0 items-center gap-1.5 text-nav-text">
            <IconClock size={15} aria-hidden />
            <span className="truncate text-[18px] font-semibold tabular-nums">
              {playtimeHours != null
                ? t("library.cover.hours", { hours: playtimeHours })
                : "—"}
            </span>
          </span>
          <span className="w-full truncate text-[11px] text-dimmed-1">
            {isOwner
              ? t("library.entryPage.mobile.played")
              : t("library.entryPage.mobile.playedBy", {
                  username: ownerName ?? "",
                })}
          </span>
        </button>

        <button
          type="button"
          onClick={() => openMobileSection("summary", "entry-review-card")}
          className={summaryTileClass}
          data-slot="entry-summary-rating"
        >
          <span className="flex min-w-0 items-center gap-1.5 text-nav-text">
            <IconStarFilled size={15} aria-hidden />
            <span className="truncate text-[18px] font-semibold tabular-nums">
              {ratingValue}
            </span>
          </span>
          <span className="w-full truncate text-[11px] text-dimmed-1">
            {isOwner
              ? t("library.entryPage.mobile.yourRating")
              : t("library.entryPage.mobile.ownerRating", {
                  username: ownerName ?? "",
                })}
          </span>
        </button>

        <button
          type="button"
          onClick={() => openMobileSection("achievements")}
          className={summaryTileClass}
          data-slot="entry-summary-achievements"
        >
          <span className="flex min-w-0 items-center gap-1.5 text-nav-text">
            <IconTrophy size={15} aria-hidden />
            <span className="truncate text-[18px] font-semibold tabular-nums">
              {achievementTileValue}
            </span>
          </span>
          <span className="w-full truncate text-[11px] text-dimmed-1">
            {t("library.entryPage.mobile.achievements")}
          </span>
        </button>
      </div>

      <div className="px-4">
        <div
          className="grid w-full grid-cols-3 gap-1 rounded-[10px] border border-nav-border bg-nav-surface p-1"
          role="tablist"
          aria-label={t("library.entryPage.mobile.tabs.summary")}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "summary"}
            onClick={() => setMobileTab("summary")}
            className={tabClass(mobileTab === "summary")}
          >
            {t("library.entryPage.mobile.tabs.summary")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "journal"}
            onClick={() => setMobileTab("journal")}
            className={tabClass(mobileTab === "journal")}
          >
            {t("library.entryPage.mobile.tabs.journal")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "achievements"}
            onClick={() => setMobileTab("achievements")}
            className={tabClass(mobileTab === "achievements")}
          >
            {t("library.entryPage.mobile.tabs.achievements")}
          </button>
        </div>
      </div>

      <div className="flex w-full flex-col gap-4 px-4">
        {mobileTab === "summary" ? (
          <>
            {isOwner ? (
              <CollectionEntryMobileRecordCard
                entry={currentEntry}
                game={game ?? undefined}
                saveState={saveState}
                onDateChange={(started, iso) =>
                  handleDateChange(started ? "startedAt" : "finishedAt", iso)
                }
                onOpenPlatforms={platformsUtils.open}
                onOpenCollections={collectionsUtils.open}
                onToggleVisibility={(visible) =>
                  void handleVisibilityChange(visible)
                }
              />
            ) : (
              <EntryComparisonCard
                ownerName={ownerName ?? ""}
                ownerEntry={currentEntry}
                viewerEntry={ownEntry}
                ownerPlaytimeSeconds={accumulatedSeconds}
                viewerPlaytimeSeconds={
                  ownAccumulatedQuery.data?.totalPlaytimeSeconds
                }
                ownerRating={reviewQuery.data?.rating}
                viewerRating={ownReviewQuery.data?.rating}
                onEditOwnRecord={openOwnEditor}
                hasOwnEntry={ownEntry != null}
                compact
              />
            )}

            <CollectionEntryPlaytimeCard
              id="entry-playtime-card"
              userId={userId}
              gameId={gameId}
              ownerName={ownerName}
              isOwner={isOwner}
              compact
            />
            <CollectionEntryReviewCard
              id="entry-review-card"
              userId={userId}
              gameId={gameId}
              ownerName={ownerName}
              isOwner={isOwner}
              compact
            />
            <CollectionEntryDlcsCard
              userId={userId}
              ownerName={ownerName}
              isOwner={isOwner}
              dlcs={dlcs}
              expansions={expansions}
              ownerEntriesByGameId={ownerEntriesQuery.entriesByGameId}
              compact
            />
            <CollectionEntryFranchiseCard
              userId={userId}
              franchise={franchise}
              games={franchiseGames}
              ownerEntriesByGameId={ownerEntriesQuery.entriesByGameId}
              compact
            />
          </>
        ) : null}

        {mobileTab === "journal" ? (
          <CollectionEntryJournalCard
            userId={userId}
            gameId={gameId}
            ownerName={ownerName}
            isOwner={isOwner}
            entry={currentEntry}
            totalPlaytimeSeconds={accumulatedSeconds}
            compact
            showAll
          />
        ) : null}

        {mobileTab === "achievements" ? (
          <section className="flex w-full flex-col rounded-[12px] border border-nav-border bg-nav-surface p-[14px]">
            <CollectionEntryAchievementTracker
              userId={userId}
              gameId={gameId}
              withTitle={false}
            />
          </section>
        ) : null}
      </div>
      {dialogs}
    </div>
  );

  return (
    <Stack
      {...others}
      className={cn("w-full", others.className)}
      data-with-title={withTitle || undefined}
    >
      <LibraryProvider
        ownerId={userId}
        onNavigate={navigateToLibrary}
        applyDefaultView={false}
      >
        {isMobile ? mobileLayout : desktopLayout}
      </LibraryProvider>
    </Stack>
  );
};

export { CollectionEntryDetailView };
