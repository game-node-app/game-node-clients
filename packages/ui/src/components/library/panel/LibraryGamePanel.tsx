import { useMemo, useState, type MouseEvent } from "react";
import { Skeleton, Tooltip } from "@mantine/core";
import {
  IconChevronRight,
  IconCloudCheck,
  IconPencil,
  IconStar,
  IconStarFilled,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import {
  type InfiniteData,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import type {
  CollectionEntriesPaginatedResponseDto,
  CollectionEntryListItemDto,
  CreateUpdateCollectionEntryDto,
  GamePlatform,
} from "@repo/wrapper/server";
import { CollectionsEntriesService } from "@repo/wrapper/server";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { getLibraryEntriesQueryKey } from "#@/components/library/hooks/useLibraryEntries";
import { useLibraryItems } from "#@/components/library/hooks/useLibraryItems";
import { useLibraryEntryNavigation } from "#@/components/library/hooks/useLibraryEntryNavigation";
import { useGame } from "#@/components/game/hooks/useGame";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import {
  countReviewCaptureIds,
  stripReviewCaptureMarkers,
} from "#@/components/review/captures/reviewCaptureContentModel";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { useCollectionEntryVisibilityMutation } from "#@/components/collection/collection-entry/visibility/useCollectionEntryVisibilityMutation";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { toLibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import {
  EntryIconButton,
  EntryRecordFields,
  EntryStatusSelect,
} from "#@/components/collection/collection-entry/detail/primitives";
import type { LibraryEntryStatus } from "#@/components/library/state/libraryQuery";
import { GameInfoReviewEditorView } from "#@/components/game/info/review/editor/GameInfoReviewEditorView";
import {
  REVIEW_EDITOR_MODAL_CLASS_NAMES,
  REVIEW_EDITOR_MODAL_STYLES,
} from "#@/components/game/info/review/editor/reviewEditorModalConfig";
import { LibraryStars } from "#@/components/library/primitives/LibraryStars";
import { LibraryAddToCollectionPicker } from "#@/components/library/actions/LibraryAddToCollectionPicker";
import { LibraryRemoveEntriesModal } from "#@/components/library/actions/LibraryRemoveEntriesModal";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import {
  getLibraryGameDeveloper,
  getLibraryGameYear,
} from "#@/components/library/util/formatLibraryEntry";
import { cn, createErrorNotification, Link, Modal } from "#@/util";

type SaveState = "saved" | "saving" | "error";

/**
 * Game side panel (design.md §1 panel/, Figma W9′): reads the entry opened by
 * `useLibrary().openPanel` and edits it inline, saving every change
 * immediately. It is a sticky column at ≥ 1280 px, an overlay at 1024–1279 px
 * and a bottom-sheet modal below 1024 px.
 */
export interface LibraryGamePanelProps {
  className?: string;
}

export function LibraryGamePanel({ className }: LibraryGamePanelProps) {
  const { panelEntry } = useLibrary();
  if (panelEntry == null) return null;

  return (
    <LibraryGamePanelBody
      key={panelEntry.id}
      initialEntry={panelEntry}
      className={className}
    />
  );
}

function LibraryGamePanelBody({
  initialEntry,
  className,
}: {
  initialEntry: CollectionEntryListItemDto;
  className?: string;
}) {
  const { t } = useTranslation();
  const { ownerId, collectionId, query, viewerId, breakpoint, closePanel } =
    useLibrary();
  const queryClient = useQueryClient();
  const navigateToEntry = useLibraryEntryNavigation();

  const [entry, setEntry] = useState(initialEntry);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [platformsOpened, setPlatformsOpened] = useState(false);
  const [collectionsOpened, setCollectionsOpened] = useState(false);
  const [reviewOpened, setReviewOpened] = useState(false);
  const [removeOpened, setRemoveOpened] = useState(false);

  const isSheet = breakpoint === "mobile" || breakpoint === "tablet";

  const entryItems = useMemo(() => [entry], [entry]);
  const { items } = useLibraryItems(entryItems, ownerId);
  const game = items[0]?.game;
  const year = getLibraryGameYear(game ?? entry.game);
  const developer = getLibraryGameDeveloper(game);
  const subtitle = [year, developer].filter(Boolean).join(" · ");

  const gameQuery = useGame(entry.gameId, DEFAULT_GAME_INFO_VIEW_DTO);
  const reviewQuery = useReviewForUserIdAndGameId(ownerId, entry.gameId);
  const visibilityMutation = useCollectionEntryVisibilityMutation();
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  const visibility: LibraryVisibilityLevel =
    toLibraryVisibilityLevel(entry.visibility) ?? "public";
  const rating = reviewQuery.data?.rating ?? entry.rating ?? null;
  const reviewPreview = reviewQuery.data?.content
    ? stripReviewCaptureMarkers(reviewQuery.data.content)
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";
  const reviewCaptureCount = reviewQuery.data
    ? Math.max(
        reviewQuery.data.captures?.length ?? 0,
        countReviewCaptureIds(reviewQuery.data.content),
      )
    : 0;

  const updateMutation = useMutation({
    mutationFn: (body: CreateUpdateCollectionEntryDto) =>
      CollectionsEntriesService.collectionsEntriesControllerCreateOrUpdateV1(
        body,
      ),
    onSuccess: (saved) => {
      mergeSavedEntry(saved);
      setSaveState("saved");
      void invalidateLibraryContentQueries(queryClient);
    },
    onError: (error) => {
      createErrorNotification(error);
      setSaveState("error");
    },
  });

  const mergeSavedEntry = (saved: unknown) => {
    if (typeof saved !== "object" || saved == null) return;
    const next = saved as Partial<CollectionEntryListItemDto>;
    if (typeof next.id !== "string") return;

    setEntry((previous) => {
      if (next.id !== previous.id) return previous;
      return {
        ...previous,
        ...(next.status != null ? { status: next.status } : {}),
        ...(next.startedAt !== undefined ? { startedAt: next.startedAt } : {}),
        ...(next.finishedAt !== undefined
          ? { finishedAt: next.finishedAt }
          : {}),
        ...(next.collections != null ? { collections: next.collections } : {}),
        ...(next.ownedPlatforms != null
          ? { ownedPlatforms: next.ownedPlatforms }
          : {}),
        ...(next.isFavorite !== undefined
          ? { isFavorite: next.isFavorite }
          : {}),
        ...(next.visibility != null ? { visibility: next.visibility } : {}),
      };
    });
  };

  const buildBody = (
    next: CollectionEntryListItemDto,
  ): CreateUpdateCollectionEntryDto => ({
    collectionIds: next.collections.map((collection) => collection.id),
    gameId: next.gameId,
    platformIds: next.ownedPlatforms.map((platform) => platform.id),
    status: next.status as CreateUpdateCollectionEntryDto.status,
    startedAt: next.startedAt,
    finishedAt: next.finishedAt,
    visibility: next.visibility as CreateUpdateCollectionEntryDto.visibility,
  });

  const saveEntry = (patch: Partial<CollectionEntryListItemDto>) => {
    const next = { ...entry, ...patch };
    setEntry(next);
    setSaveState("saving");
    updateMutation.mutate(buildBody(next));
  };

  const handleStatus = (status: LibraryEntryStatus) => {
    if (status === (entry.status as LibraryEntryStatus)) return;
    saveEntry({
      status: status as CollectionEntryListItemDto["status"],
    });
  };

  const handleDateChange = (
    field: "startedAt" | "finishedAt",
    value: string | null,
  ) => {
    saveEntry(
      field === "startedAt" ? { startedAt: value } : { finishedAt: value },
    );
  };

  const toggleFavorite = async () => {
    const nextValue = !entry.isFavorite;
    setEntry((previous) => ({ ...previous, isFavorite: nextValue }));
    setSaveState("saving");
    try {
      await CollectionsEntriesService.collectionsEntriesControllerChangeFavoriteStatusV1(
        entry.gameId,
        { isFavorite: nextValue },
      );
      setSaveState("saved");
      await invalidateLibraryContentQueries(queryClient);
    } catch (error) {
      setEntry((previous) => ({ ...previous, isFavorite: !nextValue }));
      setSaveState("error");
      createErrorNotification(
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  };

  const changeVisibility = async (next: LibraryVisibilityLevel) => {
    const previousVisibility = visibility;
    setEntry((previous) => ({
      ...previous,
      visibility: next as CollectionEntryListItemDto["visibility"],
    }));
    setSaveState("saving");
    try {
      await visibilityMutation.mutateAsync({
        gameId: entry.gameId,
        visibility: next,
      });
      setSaveState("saved");
      await invalidateLibraryContentQueries(queryClient);
    } catch {
      // The mutation already reports the error.
      setEntry((previous) => ({
        ...previous,
        visibility:
          previousVisibility as CollectionEntryListItemDto["visibility"],
      }));
      setSaveState("error");
    }
  };

  const closeCollections = () => {
    setCollectionsOpened(false);
    void invalidateLibraryContentQueries(queryClient);
    CollectionsEntriesService.collectionsEntriesControllerFindEntryByIdV1(
      entry.id,
    )
      .then((fresh) => {
        setEntry((previous) => ({
          ...previous,
          collections: fresh.collections,
          ownedPlatforms: fresh.ownedPlatforms,
          status: fresh.status,
          startedAt: fresh.startedAt,
          finishedAt: fresh.finishedAt,
          isFavorite: fresh.isFavorite,
          visibility: fresh.visibility,
        }));
      })
      .catch(() => undefined);
  };

  const closeReview = () => {
    setReviewOpened(false);
    void invalidateLibraryContentQueries(queryClient);
    void reviewQuery.invalidate();
  };

  const removeCollection = (collectionId: string) => {
    saveEntry({
      collections: entry.collections.filter(
        (collection) => collection.id !== collectionId,
      ),
    });
  };

  const removePlatform = (platformId: number) => {
    saveEntry({
      ownedPlatforms: entry.ownedPlatforms.filter(
        (platform) => platform.id !== platformId,
      ),
    });
  };

  const togglePlatform = (platform: GamePlatform) => {
    const selected = entry.ownedPlatforms.some(
      (owned) => owned.id === platform.id,
    );
    saveEntry({
      ownedPlatforms: selected
        ? entry.ownedPlatforms.filter((owned) => owned.id !== platform.id)
        : [...entry.ownedPlatforms, platform],
    });
  };

  /**
   * "Abrir página" is the panel's single navigation path (Figma W9′ note 3):
   * it stores the listing context so the entry page keeps "back", position and
   * J/K, then opens `/library/:userId/collection/entry/:id`.
   */
  const openEntryPage = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    const cached = queryClient.getQueryData<
      InfiniteData<CollectionEntriesPaginatedResponseDto>
    >(
      getLibraryEntriesQueryKey({
        ownerId,
        collectionId,
        query,
        viewerId,
      }),
    );
    const entryIds =
      cached?.pages.flatMap((page) => page.data.map((item) => item.id)) ?? [];
    const totalCount =
      cached?.pages[0]?.pagination?.totalItems ?? entryIds.length;

    navigateToEntry(entry, { entryIds, totalCount });
    closePanel();
  };

  const favoriteLabel = entry.isFavorite
    ? t("library.actions.removeFromFavorites")
    : t("library.actions.addToFavorites");
  const saveLabel =
    saveState === "saving"
      ? t("library.entryPage.record.saving")
      : saveState === "error"
        ? t("library.entryPage.record.saveError")
        : t("library.entryPage.record.saved");

  const content = (
    <div
      className={cn(
        "flex min-h-0 w-full flex-col bg-nav-surface",
        isSheet ? "max-h-full" : "flex-1",
        className,
      )}
      data-slot="library-game-panel"
    >
      <div className="flex w-full items-start gap-3 pb-4 pl-4 pr-3 pt-4">
        <span className="h-[75px] w-[56px] shrink-0 overflow-hidden rounded-[6px] border border-nav-border bg-nav-canvas">
          {game ? (
            <img
              src={src ?? GAME_COVER_PLACEHOLDER}
              alt={t("library.cover.coverAlt", { title: entry.game.name })}
              loading="lazy"
              decoding="async"
              onError={onError}
              className="size-full object-cover"
            />
          ) : (
            <Skeleton height={75} width={56} radius={6} />
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="truncate text-[16px] font-semibold text-nav-text">
            {game?.name ?? entry.game.name}
          </p>
          <p className="truncate text-[12px] text-dimmed-1">{subtitle}</p>
          <Link
            href={`/library/${ownerId}/collection/entry/${entry.id}`}
            onClick={openEntryPage}
            className="inline-flex w-fit items-center gap-1 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            data-slot="library-panel-open-page"
          >
            {t("library.entryPage.openPage")}
            <IconChevronRight size={14} aria-hidden />
          </Link>
        </div>

        <Tooltip label="Esc">
          <button
            type="button"
            onClick={closePanel}
            aria-label={t("library.panel.close")}
            className="shrink-0 rounded-[8px] p-[6px] text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <IconX size={16} aria-hidden />
          </button>
        </Tooltip>
      </div>

      <div className="flex w-full items-center gap-2 px-4 pb-4">
        <div className="min-w-0 flex-1">
          <EntryStatusSelect
            value={entry.status as LibraryEntryStatus}
            onChange={handleStatus}
            size={isSheet ? "mobile" : "desktop"}
            fullWidth
          />
        </div>
        <EntryIconButton
          icon={
            entry.isFavorite ? (
              <IconStarFilled size={16} aria-hidden />
            ) : (
              <IconStar size={16} aria-hidden />
            )
          }
          label={favoriteLabel}
          tooltip={favoriteLabel}
          active={entry.isFavorite}
          onClick={() => void toggleFavorite()}
          size={isSheet ? "mobile" : "desktop"}
          data-slot="library-panel-favorite"
        />
      </div>

      <div className="h-px w-full bg-nav-border" aria-hidden />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
        <EntryRecordFields
          entry={entry}
          onDateChange={handleDateChange}
          onRemovePlatform={removePlatform}
          onOpenPlatforms={() => setPlatformsOpened(true)}
          onRemoveCollection={removeCollection}
          onOpenCollections={() => setCollectionsOpened(true)}
          onVisibilityChange={(visible) =>
            void changeVisibility(
              visible
                ? visibility === "private"
                  ? "public"
                  : visibility
                : "private",
            )
          }
          visibleHelper={t("library.entryPage.record.visibleHelper")}
          hiddenHelper={t("library.entryPage.record.hiddenHelper")}
          middleSlot={
            <div className="flex w-full flex-col gap-2">
              <div className="flex w-full items-center gap-2">
                <p className="text-[12px] font-medium text-dimmed-1">
                  {t("library.entryPage.review.ownTitle")}
                </p>
                <span className="flex-1" aria-hidden />
                <button
                  type="button"
                  onClick={() => setReviewOpened(true)}
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  {t("library.entryPage.review.edit")}
                  <IconPencil size={14} aria-hidden />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpened(true)}
                aria-label={t("library.entryPage.review.edit")}
                className="w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <LibraryStars rating={rating} size={20} />
              </button>
              <div className="w-full rounded-[8px] border border-nav-border bg-nav-raised px-3 py-2.5 text-[13px] leading-5 text-nav-muted">
                <p className="line-clamp-2">
                  {reviewPreview ||
                    (reviewCaptureCount > 0
                      ? t("reviews.captures.previewCount", {
                          count: reviewCaptureCount,
                        })
                      : t("library.entryPage.review.emptyOwner"))}
                </p>
              </div>
            </div>
          }
        />
      </div>

      <div className="h-px w-full bg-nav-border" aria-hidden />

      <div className="flex w-full items-center gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setRemoveOpened(true)}
          className="flex items-center gap-1.5 text-[13px] font-medium text-status-danger-text transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <IconTrash size={14} aria-hidden />
          {t("library.entryPage.record.remove")}
        </button>
        <span className="flex-1" aria-hidden />
        <span
          className={cn(
            "flex items-center gap-1 text-[12px]",
            saveState === "error" ? "text-status-danger-text" : "text-dimmed-1",
          )}
          data-slot="library-panel-save-state"
          data-state={saveState}
        >
          <IconCloudCheck size={14} aria-hidden />
          {saveLabel}
        </span>
      </div>

      <Modal
        opened={platformsOpened}
        onClose={() => setPlatformsOpened(false)}
        title={t("library.entryPage.record.platforms")}
        size="md"
      >
        <div className="flex flex-wrap gap-2">
          {(gameQuery.data?.platforms ?? []).map((platform) => {
            const selected = entry.ownedPlatforms.some(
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
          entryIds={[entry.id]}
          entries={[entry]}
          onClose={closeCollections}
        />
      </Modal>

      <Modal
        opened={reviewOpened}
        onClose={closeReview}
        withCloseButton={false}
        padding={0}
        styles={REVIEW_EDITOR_MODAL_STYLES}
        classNames={REVIEW_EDITOR_MODAL_CLASS_NAMES}
      >
        <GameInfoReviewEditorView
          gameId={entry.gameId}
          onCancel={closeReview}
          onSaved={closeReview}
        />
      </Modal>

      <LibraryRemoveEntriesModal
        entryIds={[entry.id]}
        opened={removeOpened}
        onClose={() => setRemoveOpened(false)}
        onRemoved={() => {
          setRemoveOpened(false);
          closePanel();
        }}
      />
    </div>
  );

  if (isSheet) {
    return (
      <Modal
        opened
        onClose={closePanel}
        withCloseButton={false}
        padding={0}
        breakpoints={[0.85, 1]}
        initialBreakpoint={0.85}
        classNames={{ body: "p-0" }}
      >
        {content}
      </Modal>
    );
  }

  return (
    <aside
      className={cn(
        "flex w-[376px] shrink-0 flex-col overflow-clip rounded-[16px] border border-nav-border bg-nav-surface",
        breakpoint === "laptop"
          ? "absolute inset-y-0 right-0 z-30"
          : "sticky top-0 max-h-[calc(100vh-2rem)]",
        className,
      )}
      aria-label={t("library.panel.title")}
      data-slot="library-game-panel-aside"
    >
      {content}
    </aside>
  );
}
