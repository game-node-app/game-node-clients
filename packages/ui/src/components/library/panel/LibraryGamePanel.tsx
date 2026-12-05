import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ActionIcon, Skeleton, Switch } from "@mantine/core";
import { DatePickerInput, DatesProvider } from "@mantine/dates";
import {
  IconBrandSteam,
  IconCalendar,
  IconClock,
  IconExternalLink,
  IconFolder,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import type {
  CollectionEntryListItemDto,
  CreateUpdateCollectionEntryDto,
  GamePlatform,
} from "@repo/wrapper/server";
import { CollectionsEntriesService } from "@repo/wrapper/server";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryItems } from "#@/components/library/hooks/useLibraryItems";
import { useGame } from "#@/components/game/hooks/useGame";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { usePlaytimeForGame } from "#@/components/playtime/hooks/usePlaytimeForGame";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { useCollectionEntryVisibilityMutation } from "#@/components/collection/collection-entry/visibility/useCollectionEntryVisibilityMutation";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { toLibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import type { LibraryEntryStatus } from "#@/components/library/state/libraryQuery";
import { GameInfoReviewEditorView } from "#@/components/game/info/review/editor/GameInfoReviewEditorView";
import { LibraryStatusPill } from "#@/components/library/primitives/LibraryStatusPill";
import { LibraryStars } from "#@/components/library/primitives/LibraryStars";
import { LibraryAddToCollectionPicker } from "#@/components/library/actions/LibraryAddToCollectionPicker";
import { LibraryRemoveEntriesModal } from "#@/components/library/actions/LibraryRemoveEntriesModal";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import {
  getLibraryGameDeveloper,
  getLibraryGameGenre,
  getLibraryGameYear,
  getLibraryPlaytimeHours,
} from "#@/components/library/util/formatLibraryEntry";
import { cn, createErrorNotification, Link, Modal } from "#@/util";

/** Display names of the sync sources of the read-only playtime. */
const PLAYTIME_SOURCES: Record<string, string> = {
  steam: "Steam",
  psn: "PlayStation",
  xbox: "Xbox",
  epicgames: "Epic Games",
  gog: "GOG",
  battlenet: "Battle.net",
  emulator: "Emulator",
  nwii: "Nintendo Wii",
  nwiiu: "Nintendo Wii U",
  nswitch: "Nintendo Switch",
};

type SaveState = "saved" | "saving" | "error";

/**
 * dayjs locale and display format of the panel dates. The calendar and the
 * input use the active language, so “02 fev 2022” and “Feb 02, 2022” follow
 * the UI instead of an ISO string.
 */
function getDayjsDateLocale(language: string) {
  return language.toLowerCase().startsWith("pt") ? "pt-br" : "en";
}

/**
 * Game side panel (design.md §1 panel/, Figma W4): reads the entry opened by
 * `useLibrary().openPanel` and edits it inline, saving every change
 * immediately. It pushes the content at ≥ 1280 px and overlays it at
 * 1024–1279 px.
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
  const { t, i18n } = useTranslation();
  const { ownerId, breakpoint, closePanel } = useLibrary();
  const queryClient = useQueryClient();
  const dateLocale = getDayjsDateLocale(
    i18n.resolvedLanguage || i18n.language || "en",
  );
  const dateFormat = dateLocale === "pt-br" ? "DD MMM YYYY" : "MMM DD, YYYY";

  const [entry, setEntry] = useState(initialEntry);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [platformsOpened, setPlatformsOpened] = useState(false);
  const [collectionsOpened, setCollectionsOpened] = useState(false);
  const [reviewOpened, setReviewOpened] = useState(false);
  const [removeOpened, setRemoveOpened] = useState(false);

  const entryItems = useMemo(() => [entry], [entry]);
  const { items } = useLibraryItems(entryItems, ownerId);
  const game = items[0]?.game;
  const year = getLibraryGameYear(game ?? entry.game);
  const developer = getLibraryGameDeveloper(game);
  const genre = getLibraryGameGenre(game);
  const subtitle = [year, developer, genre].filter(Boolean).join(" · ");

  const gameQuery = useGame(entry.gameId, DEFAULT_GAME_INFO_VIEW_DTO);
  const playtimeQuery = usePlaytimeForGame(ownerId, entry.gameId);
  const reviewQuery = useReviewForUserIdAndGameId(ownerId, entry.gameId);
  const visibilityMutation = useCollectionEntryVisibilityMutation();
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  const playtimeHours = getLibraryPlaytimeHours(entry.playtimeSeconds);
  const playtimeSource = useMemo(() => {
    const sources = playtimeQuery.data ?? [];
    if (sources.length === 0) return undefined;
    const withPlaytime = sources.filter(
      (source) => source.totalPlaytimeSeconds > 0,
    );
    const best = (withPlaytime.length > 0 ? withPlaytime : sources)
      .slice()
      .sort((a, b) => b.totalPlaytimeSeconds - a.totalPlaytimeSeconds)[0];
    return best ? PLAYTIME_SOURCES[best.source] : undefined;
  }, [playtimeQuery.data]);

  const visibility: LibraryVisibilityLevel =
    toLibraryVisibilityLevel(entry.visibility) ?? "public";
  const rating = reviewQuery.data?.rating ?? entry.rating ?? null;
  const reviewPreview = reviewQuery.data?.content
    ?.replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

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

  const handleDateChange = (startedAt: boolean, value: string | null) => {
    const iso = value ? dayjs(value).toISOString() : null;
    saveEntry(startedAt ? { startedAt: iso } : { finishedAt: iso });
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

  return (
    <aside
      className={cn(
        "flex flex-col overflow-clip rounded-2xl border border-nav-border bg-nav-surface",
        breakpoint === "laptop"
          ? "absolute inset-y-0 right-0 z-30 w-[376px]"
          : "sticky top-0 max-h-[calc(100vh-2rem)] w-[376px] shrink-0",
        className,
      )}
      data-slot="library-game-panel"
      aria-label={t("library.panel.title")}
    >
      <div className="flex w-full items-start gap-3 py-4 pl-4 pr-3">
        <span className="h-24 w-[72px] shrink-0 overflow-hidden rounded-lg bg-nav-canvas">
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
            <Skeleton height={96} width={72} radius={8} />
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="truncate text-base font-semibold text-nav-text">
            {game?.name ?? entry.game.name}
          </p>
          <p className="truncate text-xs text-nav-muted">{subtitle}</p>
          <Link
            href={`/game/${entry.gameId}`}
            className="flex w-fit items-center gap-1 py-1 text-xs font-medium text-brand transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {t("library.panel.openGamePage")}
            <IconExternalLink size={12} aria-hidden />
          </Link>
        </div>

        <ActionIcon
          variant="subtle"
          color="gray"
          size="sm"
          aria-label={t("library.panel.close")}
          onClick={closePanel}
        >
          <IconX size={16} aria-hidden />
        </ActionIcon>
      </div>

      <div className="h-px w-full bg-nav-border" aria-hidden />

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-auto p-4">
        <PanelField label={t("library.panel.sections.status")}>
          <div className="flex flex-wrap gap-1.5">
            {(
              ["playing", "finished", "planned", "dropped", "ongoing"] as const
            ).map((status) => {
              const selected = (entry.status as LibraryEntryStatus) === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleStatus(status)}
                  aria-pressed={selected}
                  className="group/status rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <LibraryStatusPill
                    status={status}
                    variant={selected ? "tinted" : "option"}
                    className={cn(
                      "h-7 px-2.5 transition-colors",
                      selected
                        ? "border border-current"
                        : "group-hover/status:border-line-strong group-hover/status:text-nav-text",
                    )}
                  />
                </button>
              );
            })}
          </div>
        </PanelField>

        <PanelField label={t("library.panel.sections.dates")}>
          <DatesProvider settings={{ locale: dateLocale }}>
            <div className="flex w-full gap-2">
              <PanelDateField label={t("library.panel.started")}>
                <DatePickerInput
                  className="min-w-0"
                  value={
                    entry.startedAt
                      ? dayjs(entry.startedAt).format("YYYY-MM-DD")
                      : null
                  }
                  onChange={(value) => handleDateChange(true, value)}
                  valueFormat="YYYY-MM-DD"
                  valueFormatter={({ date }) =>
                    typeof date === "string"
                      ? dayjs(date).locale(dateLocale).format(dateFormat)
                      : ""
                  }
                  placeholder={t("library.panel.pickDate")}
                  aria-label={t("library.panel.started")}
                  leftSection={<IconCalendar size={14} aria-hidden />}
                  leftSectionWidth={20}
                  clearable
                  size="xs"
                  styles={PANEL_DATE_INPUT_STYLES}
                  classNames={{
                    input: "text-sm text-nav-text",
                    placeholder: "text-nav-muted",
                  }}
                />
              </PanelDateField>
              <PanelDateField label={t("library.panel.finished")}>
                <DatePickerInput
                  className="min-w-0"
                  value={
                    entry.finishedAt
                      ? dayjs(entry.finishedAt).format("YYYY-MM-DD")
                      : null
                  }
                  onChange={(value) => handleDateChange(false, value)}
                  valueFormat="YYYY-MM-DD"
                  valueFormatter={({ date }) =>
                    typeof date === "string"
                      ? dayjs(date).locale(dateLocale).format(dateFormat)
                      : ""
                  }
                  placeholder={t("library.panel.pickDate")}
                  aria-label={t("library.panel.finished")}
                  leftSection={<IconCalendar size={14} aria-hidden />}
                  leftSectionWidth={20}
                  clearable
                  size="xs"
                  styles={PANEL_DATE_INPUT_STYLES}
                  classNames={{
                    input: "text-sm text-nav-text",
                    placeholder: "text-nav-muted",
                  }}
                />
              </PanelDateField>
            </div>
          </DatesProvider>
        </PanelField>

        <PanelField
          label={t("library.panel.sections.platforms")}
          action={
            <button
              type="button"
              onClick={() => setPlatformsOpened(true)}
              className="text-xs font-medium text-brand transition-opacity hover:opacity-80"
            >
              {t("library.panel.edit")}
            </button>
          }
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {entry.ownedPlatforms.map((platform) => (
              <span
                key={platform.id}
                className="flex items-center gap-1.5 rounded-full border border-brand bg-brand-tint px-2.5 py-1 text-xs font-medium text-brand"
              >
                {platform.abbreviation || platform.name}
              </span>
            ))}
            <button
              type="button"
              onClick={() => setPlatformsOpened(true)}
              aria-label={t("library.panel.edit")}
              className="flex size-7 items-center justify-center rounded-full border border-nav-border text-nav-muted transition-colors hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <IconPlus size={12} aria-hidden />
            </button>
          </div>
        </PanelField>

        <div className="flex w-full gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="text-[10px] font-semibold uppercase text-dimmed-1">
              {t("library.panel.sections.rating")}
            </p>
            <button
              type="button"
              onClick={() => setReviewOpened(true)}
              aria-label={t("library.panel.editReview")}
              className="w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <LibraryStars rating={rating} size={18} />
            </button>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-[10px] font-semibold uppercase text-dimmed-1">
              {t("library.panel.sections.playtime")}
            </p>
            <p className="flex items-center gap-1.5 text-base font-semibold text-nav-text">
              <IconClock size={14} className="text-nav-muted" aria-hidden />
              {playtimeHours != null
                ? t("library.cover.hours", { hours: playtimeHours })
                : "—"}
            </p>
            {playtimeSource ? (
              <p className="flex items-center gap-1 text-xs text-dimmed-1">
                <IconBrandSteam size={12} aria-hidden />
                {t("library.panel.syncedVia", { source: playtimeSource })}
              </p>
            ) : null}
          </div>
        </div>

        <PanelField
          label={t("library.panel.sections.review")}
          action={
            <button
              type="button"
              onClick={() => setReviewOpened(true)}
              className="text-xs font-medium text-brand transition-opacity hover:opacity-80"
            >
              {t("library.panel.edit")}
            </button>
          }
        >
          <div className="w-full rounded-lg border border-nav-border bg-nav-canvas px-3 py-2.5">
            <p className="truncate text-sm text-nav-muted">
              {reviewPreview || t("library.panel.noReview")}
            </p>
          </div>
        </PanelField>

        <PanelField label={t("library.panel.sections.collections")}>
          <div className="flex flex-wrap items-center gap-1.5">
            {entry.collections.map((collection) => (
              <span
                key={collection.id}
                className="flex items-center gap-1.5 rounded-full border border-nav-border bg-nav-canvas px-2.5 py-1 text-xs font-medium text-nav-text"
              >
                <IconFolder size={12} aria-hidden />
                {collection.name}
                <button
                  type="button"
                  onClick={() => removeCollection(collection.id)}
                  aria-label={t("library.panel.removeFromCollection", {
                    collection: collection.name,
                  })}
                  className="text-dimmed-1 transition-colors hover:text-nav-text"
                >
                  <IconX size={10} aria-hidden />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={() => setCollectionsOpened(true)}
              className="flex items-center gap-1 rounded-full border border-nav-border px-2.5 py-1 text-xs text-nav-muted transition-colors hover:text-nav-text"
            >
              <IconPlus size={12} aria-hidden />
              {t("library.panel.add")}
            </button>
          </div>
        </PanelField>

        <div className="flex w-full flex-col gap-3 rounded-lg border border-nav-border bg-nav-canvas p-3">
          <label className="flex items-center gap-3">
            <span className="flex-1 text-sm text-nav-text">
              {t("library.panel.favorite")}
            </span>
            <Switch
              checked={entry.isFavorite}
              onChange={toggleFavorite}
              color="brand"
              size="sm"
              aria-label={t("library.panel.favorite")}
            />
          </label>
          <label className="flex items-center gap-3">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm text-nav-text">
                {t("library.panel.visibleInProfile")}
              </span>
              <span className="text-xs text-dimmed-1">
                {t(`library.panel.visibilityDescription.${visibility}`)}
              </span>
            </span>
            <Switch
              checked={visibility !== "private"}
              onChange={(event) =>
                void changeVisibility(
                  event.currentTarget.checked
                    ? visibility === "private"
                      ? "public"
                      : visibility
                    : "private",
                )
              }
              color="brand"
              size="sm"
              aria-label={t("library.panel.visibleInProfile")}
            />
          </label>
        </div>
      </div>

      <div className="h-px w-full bg-nav-border" aria-hidden />

      <div className="flex w-full items-center gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setRemoveOpened(true)}
          className="flex items-center gap-1.5 text-sm font-medium text-status-danger-text transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <IconTrash size={14} aria-hidden />
          {t("library.panel.remove")}
        </button>
        <span className="flex-1" />
        <p
          className={cn(
            "text-xs",
            saveState === "error" ? "text-status-danger-text" : "text-dimmed-1",
          )}
        >
          {saveState === "saving"
            ? t("library.panel.saving")
            : saveState === "error"
              ? t("library.panel.saveError")
              : t("library.panel.autoSaved")}
        </p>
      </div>

      <Modal
        opened={platformsOpened}
        onClose={() => setPlatformsOpened(false)}
        title={t("library.panel.sections.platforms")}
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
                    ? "border-brand bg-brand-tint text-brand"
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
        title={t("library.panel.sections.review")}
        size="xl"
      >
        <GameInfoReviewEditorView gameId={entry.gameId} />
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
    </aside>
  );
}

/**
 * W4 date box: the label sits inside the framed box, above the calendar icon
 * and the localized date. The input keeps only its text, so the box is the
 * frame.
 */
const PANEL_DATE_INPUT_STYLES = {
  input: {
    border: 0,
    backgroundColor: "transparent",
    height: "1.25rem",
    minHeight: "1.25rem",
    paddingBlock: 0,
    paddingInlineStart: "1.25rem",
    paddingInlineEnd: "1.5rem",
  },
} satisfies Partial<Record<string, CSSProperties>>;

function PanelDateField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-md border border-nav-border bg-nav-canvas px-2.5 py-2"
      data-slot="library-panel-date"
    >
      <span className="text-xs text-dimmed-1">{label}</span>
      {children}
    </div>
  );
}

function PanelField({
  label,
  action,
  children,
}: {
  label: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <p className="flex-1 text-[10px] font-semibold uppercase text-dimmed-1">
          {label}
        </p>
        {action}
      </div>
      {children}
    </div>
  );
}
