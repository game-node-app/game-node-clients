import { useMemo, useState } from "react";
import { Button, Skeleton, Text, TextInput, Title } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconPlayerPlay,
  IconSearch,
  IconStar,
  IconTrash,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useOwnEntriesForGames } from "#@/components/library/hooks/useOwnEntriesForGames";
import { LIBRARY_VISIBILITY_LEVELS } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { useLibraryVisibilitySetting } from "#@/components/settings/hooks/useLibraryVisibilitySetting";
import { Modal, cn } from "#@/util";
import { ONBOARDING_FAVORITE_LIMIT, ONBOARDING_PICK_LIMIT } from "../constants";
import { useOnboarding } from "../context/OnboardingProvider";
import { ChoiceChip } from "../primitives/ChoiceChip";
import { GamePickCard } from "../primitives/GamePickCard";
import { MilestoneBanner } from "../primitives/MilestoneBanner";
import { StickyActionBar } from "../primitives/StickyActionBar";
import { useGenreLabel } from "../games/useGenreLabel";
import { useGamesCatalogue } from "../games/useGamesCatalogue";
import { getPickStatus, toOnboardingLibraryStatus } from "../games/util";
import type {
  OnboardingGameInput,
  OnboardingLibraryEntry,
  OnboardingPickStatus,
} from "../types";
import stepClasses from "./steps.module.css";
import classes from "../games/GamesStep.module.css";

const PICK_STATUS_OPTIONS: readonly OnboardingPickStatus[] = [
  "playing",
  "finished",
  "planned",
];

const SKELETON_COUNT = 8;

/** Transparent pixel: a card without cover art keeps its tinted frame. */
const EMPTY_COVER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/**
 * Marks the games that define the player. The grid is the catalogue (trending
 * by default, search and genre chips on demand); tapping a cover picks it and a
 * second tap unpicks it, while the badge opens the status options.
 *
 * On compact this is the last counted step: the library visibility chips are
 * folded in and the action finishes the flow.
 */
export function GamesStep() {
  const { t } = useTranslation();
  const genreLabel = useGenreLabel();
  const {
    isCompact,
    picks,
    togglePick,
    updatePick,
    removePick,
    next,
    back,
    savePicks,
    finish,
    isSavingPicks,
    isFinishing,
  } = useOnboarding();
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch] = useDebouncedValue(searchInput, 300);
  const [genre, setGenre] = useState<string | null>(null);
  const [optionsGameId, setOptionsGameId] = useState<number | null>(null);
  const catalogue = useGamesCatalogue(debouncedSearch, genre);
  const { visibility, setVisibility } = useLibraryVisibilitySetting();

  const gameIds = useMemo(
    () => catalogue.items.map((item) => item.id),
    [catalogue.items],
  );
  const ownEntries = useOwnEntriesForGames(gameIds);
  // A card is only interactive once the viewer's own entries are known: a tap
  // before that could not tell an owned game from a new one, and saving it
  // would overwrite its status.
  const isGridLoading =
    catalogue.isLoading || (gameIds.length > 0 && ownEntries.isLoading);
  const isGridError =
    catalogue.isError || (gameIds.length > 0 && ownEntries.isError);
  const picksById = useMemo(
    () => new Map(picks.map((pick) => [pick.gameId, pick])),
    [picks],
  );

  const getLibraryEntry = (
    gameId: number,
  ): OnboardingLibraryEntry | undefined => {
    const entry = ownEntries.entriesByGameId.get(gameId);
    const status = entry && toOnboardingLibraryStatus(entry.status);

    if (!entry || !status) return undefined;

    return { status, isFavorite: entry.isFavorite };
  };

  const gameById = useMemo(() => {
    const items = new Map<number, OnboardingGameInput>(
      catalogue.items.map((item) => [item.id, item]),
    );
    const optionsPick =
      optionsGameId != null ? picksById.get(optionsGameId) : undefined;

    return { items, optionsPick };
  }, [catalogue.items, optionsGameId, picksById]);

  const markedCount = picks.length;
  const recommendationsUnlocked = markedCount >= ONBOARDING_FAVORITE_LIMIT;
  const limitReached = markedCount >= ONBOARDING_PICK_LIMIT;
  const activeOptionsGame = optionsGameId != null ? gameById.optionsPick : null;
  const activeOptionsItem =
    optionsGameId != null ? gameById.items.get(optionsGameId) : undefined;
  const optionsName = activeOptionsGame?.name ?? activeOptionsItem?.name ?? "";

  const toggle = (item: OnboardingGameInput) => {
    togglePick({ ...item, existing: getLibraryEntry(item.id) });
  };

  const applyStatus = (
    gameId: number,
    item: OnboardingGameInput | undefined,
    status: OnboardingPickStatus,
  ) => {
    if (picksById.has(gameId) || !item) {
      updatePick(gameId, { status });
    } else {
      togglePick({ ...item, existing: getLibraryEntry(gameId) });
      updatePick(gameId, { status });
    }

    setOptionsGameId(null);
  };

  const toggleFavorite = (
    gameId: number,
    item: OnboardingGameInput | undefined,
  ) => {
    const pick = picksById.get(gameId);

    if (pick) {
      updatePick(gameId, { isFavorite: !pick.isFavorite });
    } else if (item) {
      togglePick({ ...item, existing: getLibraryEntry(gameId) });
      updatePick(gameId, { isFavorite: true });
    }

    setOptionsGameId(null);
  };

  const handleRemove = (gameId: number) => {
    removePick(gameId);
    setOptionsGameId(null);
  };

  // Wide: save first (the preferences step can then just finish); the flow
  // moves on even when the save fails, because finishing retries it.
  const handleWideContinue = () => {
    void savePicks()
      .catch(() => undefined)
      .then(() => next());
  };

  const progressPill = (
    <span className={classes.progressPill}>
      {t("onboarding.games.markedCount", {
        count: markedCount,
        total: ONBOARDING_FAVORITE_LIMIT,
      })}
    </span>
  );

  const milestone = (
    <MilestoneBanner
      title={t("onboarding.games.milestoneTitle")}
      description={
        recommendationsUnlocked
          ? t("onboarding.games.markedComplete")
          : t("onboarding.games.markedHint", {
              count: ONBOARDING_FAVORITE_LIMIT - markedCount,
            })
      }
      trailing={progressPill}
      state={recommendationsUnlocked ? "ready" : "progress"}
    />
  );

  const renderGrid = () => {
    if (isGridLoading) {
      return (
        <div className={classes.grid} aria-busy="true">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <div key={`pick-skeleton-${index}`} className={classes.skeleton}>
              <Skeleton height="100%" radius={6} />
            </div>
          ))}
        </div>
      );
    }

    if (isGridError) {
      return (
        <div className={classes.state} role="alert">
          <Text className={classes.stateText}>
            {t("onboarding.errors.loadFailed")}
          </Text>
          <Button
            variant="default"
            size="sm"
            radius="md"
            onClick={() => {
              catalogue.refetch();
              void ownEntries.invalidate();
            }}
          >
            {t("onboarding.errors.retry")}
          </Button>
        </div>
      );
    }

    if (catalogue.items.length === 0) {
      return (
        <div className={classes.state}>
          <Text className={classes.stateTitle}>
            {t("onboarding.games.searchNoResults")}
          </Text>
          <Text className={classes.stateText}>
            {t("onboarding.games.searchNoResultsHint")}
          </Text>
        </div>
      );
    }

    return (
      <ul className={classes.grid} aria-label={t("onboarding.games.title")}>
        {catalogue.items.map((item) => {
          const pick = picksById.get(item.id);
          const libraryEntry = getLibraryEntry(item.id);
          const state = pick
            ? pick.isFavorite
              ? "favorite"
              : "selected"
            : "default";

          return (
            <li key={item.id} className={classes.gridItem}>
              <GamePickCard
                name={item.name}
                coverUrl={item.coverUrl ?? item.heroUrl ?? EMPTY_COVER}
                state={state}
                statusLabel={
                  pick
                    ? t(
                        `onboarding.games.status.${pick.isFavorite ? "favorite" : getPickStatus(pick)}`,
                      )
                    : undefined
                }
                libraryLabel={
                  !pick && libraryEntry
                    ? t("onboarding.games.inLibrary")
                    : undefined
                }
                onToggle={() => toggle(item)}
                onOpenOptions={() => setOptionsGameId(item.id)}
                optionsLabel={t("onboarding.games.gameOptions", {
                  name: item.name,
                })}
                compact={isCompact}
              />
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div
      className={cn(
        stepClasses.step,
        isCompact && stepClasses.compact,
        classes.step,
      )}
    >
      <header className={stepClasses.header}>
        <Title order={1} className={stepClasses.title}>
          {t("onboarding.games.title")}
        </Title>
        <Text component="p" className={stepClasses.description}>
          {t("onboarding.games.description")}
        </Text>
      </header>

      <div className={classes.body}>
        <div className={classes.filters}>
          <TextInput
            value={searchInput}
            onChange={(event) => setSearchInput(event.currentTarget.value)}
            leftSection={<IconSearch size={16} stroke={1.8} />}
            placeholder={t("onboarding.games.searchPlaceholder")}
            aria-label={t("onboarding.games.searchPlaceholder")}
            radius="md"
            size="md"
            classNames={{ input: classes.searchInput }}
          />

          <div
            className={classes.chips}
            role="group"
            aria-label={t("onboarding.games.title")}
          >
            <ChoiceChip
              label={t("onboarding.games.genreTrending")}
              selected={genre === null}
              onToggle={() => setGenre(null)}
            />
            {catalogue.genreChips.map((chip) => (
              <ChoiceChip
                key={chip.genre}
                label={genreLabel(chip.genre)}
                selected={genre === chip.genre}
                onToggle={() =>
                  setGenre((current) =>
                    current === chip.genre ? null : chip.genre,
                  )
                }
              />
            ))}
          </div>
        </div>

        {renderGrid()}

        {catalogue.hasNextPage ? (
          <div className={classes.more}>
            <Button
              variant="default"
              size="sm"
              radius="md"
              loading={catalogue.isFetchingNextPage}
              onClick={catalogue.fetchNextPage}
            >
              {t("onboarding.common.seeMore")}
            </Button>
          </div>
        ) : null}

        {limitReached ? (
          <p className={classes.limit} role="status">
            {t("onboarding.games.limitReached", {
              count: ONBOARDING_PICK_LIMIT,
            })}
          </p>
        ) : null}

        {isCompact ? (
          <div className={classes.compactFooter}>
            {milestone}

            <div
              className={classes.visibility}
              role="group"
              aria-label={t("onboarding.games.visibilityLabel")}
            >
              <span className={classes.visibilityLabel}>
                {t("onboarding.games.visibilityLabel")}
              </span>
              {LIBRARY_VISIBILITY_LEVELS.map((level) => (
                <ChoiceChip
                  key={level}
                  label={t(`onboarding.games.visibility.${level}`)}
                  selected={visibility === level}
                  onToggle={() => setVisibility(level)}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {isCompact ? (
        <StickyActionBar className={stepClasses.ctaBar}>
          <Button
            color="brand"
            radius="md"
            size="md"
            loading={isFinishing || isSavingPicks}
            rightSection={<IconArrowRight size={16} />}
            onClick={() => void finish()}
          >
            {t("onboarding.games.finishCta")}
          </Button>
        </StickyActionBar>
      ) : (
        <div className={classes.footer}>
          <div className={classes.footerProgress}>
            <p className={classes.footerCount}>
              {t("onboarding.games.markedCount", {
                count: markedCount,
                total: ONBOARDING_FAVORITE_LIMIT,
              })}
            </p>
            <p className={classes.footerHint}>
              {recommendationsUnlocked
                ? t("onboarding.games.markedComplete")
                : t("onboarding.games.finishWithFewer")}
            </p>
          </div>
          <div className={classes.actions}>
            <Button
              variant="subtle"
              color="gray"
              radius="md"
              size="md"
              onClick={back}
            >
              {t("onboarding.common.back")}
            </Button>
            <Button
              color="brand"
              radius="md"
              size="md"
              loading={isSavingPicks}
              onClick={handleWideContinue}
            >
              {t("onboarding.common.continue")}
            </Button>
          </div>
        </div>
      )}

      <Modal
        opened={optionsGameId != null}
        onClose={() => setOptionsGameId(null)}
        title={optionsName}
        size="sm"
      >
        <div className={classes.options}>
          {PICK_STATUS_OPTIONS.map((status) => {
            const Icon =
              status === "finished"
                ? IconCheck
                : status === "playing"
                  ? IconPlayerPlay
                  : IconClock;

            return (
              <Button
                key={status}
                variant="default"
                justify="flex-start"
                radius="md"
                leftSection={<Icon size={16} />}
                disabled={optionsGameId == null}
                onClick={() =>
                  optionsGameId != null &&
                  applyStatus(optionsGameId, activeOptionsItem, status)
                }
              >
                {t(`onboarding.games.status.${status}`)}
              </Button>
            );
          })}

          <Button
            variant="default"
            justify="flex-start"
            radius="md"
            leftSection={<IconStar size={16} />}
            disabled={optionsGameId == null}
            onClick={() =>
              optionsGameId != null &&
              toggleFavorite(optionsGameId, activeOptionsItem)
            }
          >
            {t("onboarding.games.status.favorite")}
          </Button>

          {activeOptionsGame ? (
            <Button
              variant="subtle"
              color="red"
              justify="flex-start"
              radius="md"
              leftSection={<IconTrash size={16} />}
              onClick={() =>
                optionsGameId != null && handleRemove(optionsGameId)
              }
            >
              {t("onboarding.games.status.remove")}
            </Button>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
