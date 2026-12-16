import { CollectionEntryEditModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryEditModal";
import { useGame } from "#@/components/game/hooks/useGame";
import { useGames } from "#@/components/game/hooks/useGames";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { cn, Modal } from "#@/util";
import { HOTKEYS } from "#@/util/hotkeys";
import { Button, Loader, Text } from "@mantine/core";
import { useHotkeys } from "@tanstack/react-hotkeys";
import { useTranslation } from "@repo/locales";
import type {
  Game,
  GameRepositoryFindOneDto,
  PickerDrawResponseDto,
  PickerFiltersDto,
  PickerItemDto,
  PickerReasonDto,
} from "@repo/wrapper/server";
import {
  IconChevronLeft,
  IconDice5,
  IconPlayerPlay,
  IconPlus,
  IconRefresh,
  IconSwords,
  IconZzz,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { useEffect, useRef, useState } from "react";
import {
  chooseDuel,
  createDuelBracket,
  getDuelRound,
  getDuelStatus,
  type DuelBracket,
  type DuelChoice,
} from "./duelBracket";
import { usePickerCount } from "./hooks/usePickerCount";
import { usePickerDraw } from "./hooks/usePickerDraw";
import { usePickerDuel } from "./hooks/usePickerDuel";
import { usePickerOptions } from "./hooks/usePickerOptions";
import { usePickerSnooze } from "./hooks/usePickerSnooze";
import { usePickerSuggestion } from "./hooks/usePickerSuggestion";
import { useStartPlaying } from "./hooks/useStartPlaying";
import {
  formatTtbHours,
  joinPickerMeta,
  PickerChip,
  PickerCover,
  PickerDuelCard,
  PickerDuelProgress,
  PickerFilterGroup,
  PickerPanel,
  PickerReason,
} from "./view";

export type WhatToPlayInitialStep =
  | { step: "filters" }
  | { step: "draw" }
  | { step: "result"; gameId: number };

export interface WhatToPlayModalProps {
  opened: boolean;
  onClose: () => void;
  initial?: WhatToPlayInitialStep;
}

type PickerStep = "filters" | "result" | "duel";
type PickerStatus = "planned" | "playing" | "dropped";
type PickerPlaytime = "any" | "short" | "medium" | "long";
type PickerMood = "any" | "relax" | "story" | "challenge" | "action";

interface PickerSelection {
  statuses: PickerStatus[];
  /** Also draw games outside the library, similar to the ones you liked. */
  includeExternal: boolean;
  collectionId?: string;
  playtime: PickerPlaytime;
  platformIds: number[];
  mood: PickerMood;
}

const STATUS_ORDER: PickerStatus[] = ["planned", "playing", "dropped"];
const PLAYTIME_OPTIONS: PickerPlaytime[] = ["any", "short", "medium", "long"];
const MOOD_OPTIONS: PickerMood[] = [
  "any",
  "relax",
  "story",
  "challenge",
  "action",
];
const MAX_COLLECTION_CHIPS = 4;

/** Only what the picker renders: cover, first genre and the developer. */
const PICKER_GAME_DTO: GameRepositoryFindOneDto = {
  relations: {
    cover: true,
    genres: true,
    involvedCompanies: {
      company: true,
    },
  },
};

function createDefaultSelection(): PickerSelection {
  return {
    statuses: ["planned"],
    includeExternal: false,
    playtime: "any",
    platformIds: [],
    mood: "any",
  };
}

/**
 * A collection restricts the draw to its entries, so the server ignores
 * `includeExternal` then: the preference is only sent when the chip is on and
 * no collection is selected.
 */
function isIncludeExternalEffective(selection: PickerSelection) {
  return selection.includeExternal && selection.collectionId == null;
}

function toFiltersDto(
  selection: PickerSelection,
  excludeGameIds?: number[],
): PickerFiltersDto {
  const statuses = STATUS_ORDER.filter((status) =>
    selection.statuses.includes(status),
  );
  const platformIds = [...selection.platformIds].sort((a, b) => a - b);

  return {
    statuses: statuses as PickerFiltersDto["statuses"],
    ...(selection.collectionId != null
      ? { collectionId: selection.collectionId }
      : {}),
    ...(isIncludeExternalEffective(selection) ? { includeExternal: true } : {}),
    playtime: selection.playtime as PickerFiltersDto["playtime"],
    ...(platformIds.length > 0 ? { platformIds } : {}),
    mood: selection.mood as PickerFiltersDto["mood"],
    ...(excludeGameIds != null && excludeGameIds.length > 0
      ? { excludeGameIds }
      : {}),
  };
}

function getGameYear(game: Game | null | undefined) {
  if (!game?.firstReleaseDate) return undefined;
  const date = dayjs(game.firstReleaseDate);
  return date.isValid() ? date.year() : undefined;
}

function getGameGenre(game: Game | null | undefined) {
  return game?.genres?.[0]?.name;
}

function getGameDeveloper(game: Game | null | undefined) {
  return game?.involvedCompanies?.find((company) => company.developer)?.company
    ?.name;
}

function getDayjsLocale(locale: string) {
  return locale.toLowerCase().startsWith("pt") ? "pt-br" : "en";
}

/**
 * Duel keys are rendered inside the shared modal so they inherit its exclusive
 * hotkey scope; each press must be released before it can choose again.
 */
function DuelKeyboardShortcuts({
  onChoose,
}: {
  onChoose: (choice: DuelChoice) => void;
}) {
  useHotkeys(
    [
      {
        hotkey: HOTKEYS.whatToPlay.left,
        callback: () => onChoose("left"),
        options: { requireReset: true },
      },
      {
        hotkey: HOTKEYS.whatToPlay.right,
        callback: () => onChoose("right"),
        options: { requireReset: true },
      },
      {
        hotkey: HOTKEYS.whatToPlay.skip,
        callback: () => onChoose("skip"),
        options: { requireReset: true },
      },
    ],
    { ignoreInputs: false },
  );

  return null;
}

/**
 * "What to play?" picker: filters → weighted draw / duel of 8 → result step.
 * The same component opens on the filters, draws immediately, or shows the
 * result of a known game (a home suggestion card).
 */
const WhatToPlayModal = ({
  opened,
  onClose,
  initial,
}: WhatToPlayModalProps) => {
  const { t, i18n } = useTranslation();
  const onMobile = useOnMobile();
  const locale = i18n.resolvedLanguage || i18n.language || "en";

  const optionsQuery = usePickerOptions(opened);
  const options = optionsQuery.data;

  const [step, setStep] = useState<PickerStep>("filters");
  const [selection, setSelection] = useState<PickerSelection>(
    createDefaultSelection,
  );
  const [resultGameId, setResultGameId] = useState<number | null>(null);
  const [shownGameIds, setShownGameIds] = useState<number[]>([]);
  const [hasDrawContext, setHasDrawContext] = useState(false);
  const [duelItems, setDuelItems] = useState<PickerItemDto[]>([]);
  const [duel, setDuel] = useState<DuelBracket<PickerItemDto> | null>(null);
  const [filtersNotice, setFiltersNotice] = useState<string | null>(null);
  // "Add to library" of a result outside the library.
  const [addModalOpened, setAddModalOpened] = useState(false);
  // StrictMode mounts effects twice; the initial "draw" must request only once.
  const autoDrawStarted = useRef(false);

  const filtersDto = toFiltersDto(selection);
  const countQuery = usePickerCount(filtersDto, opened);
  const count = countQuery.data?.count;
  const noMatches = count === 0;

  const drawMutation = usePickerDraw();
  const duelMutation = usePickerDuel();
  const snoozeMutation = usePickerSnooze();
  const startPlayingMutation = useStartPlaying();

  const suggestionQuery = usePickerSuggestion(
    step === "result" ? resultGameId : null,
    selection.playtime,
  );
  const gameQuery = useGame(
    step === "result" ? (resultGameId ?? undefined) : undefined,
    PICKER_GAME_DTO,
  );

  const duelGameIds = duelItems.map((item) => item.gameId);
  const duelGamesQuery = useGames({
    gameIds: duelGameIds.length > 0 ? duelGameIds : undefined,
    relations: PICKER_GAME_DTO.relations,
  });
  const duelGamesById = new Map(
    (duelGamesQuery.data ?? []).map((game) => [game.id, game]),
  );

  const playtimeLabel = (value: PickerPlaytime) =>
    t(`whatToPlay.filters.playtime.${value}`);
  const moodLabel = (value: PickerMood) =>
    t(`whatToPlay.filters.mood.${value}`);
  const statusLabel = (value: PickerStatus) =>
    t(`whatToPlay.filters.chips.${value}`);

  const formatNumber = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);

  const formatReason = (reason: PickerReasonDto) => {
    switch (reason.type) {
      case "queued": {
        const since = reason.since ? dayjs(reason.since) : null;
        const date =
          since?.isValid() === true
            ? since.locale(getDayjsLocale(locale)).format("MMM YYYY")
            : "";
        const months =
          since?.isValid() === true ? dayjs().diff(since, "month") : 0;
        const age =
          months >= 12
            ? t("whatToPlay.result.reasons.queuedAge", {
                count: Math.max(Math.round(months / 12), 1),
              })
            : months >= 1
              ? t("whatToPlay.result.reasons.queuedMonths", { count: months })
              : "";

        return [t("whatToPlay.result.reasons.queued", { date }), age]
          .filter(Boolean)
          .join(" ");
      }
      case "fits_playtime":
        return t("whatToPlay.result.reasons.fitsPlaytime", {
          range:
            reason.playtime != null && reason.playtime !== "any"
              ? playtimeLabel(reason.playtime as PickerPlaytime)
              : playtimeLabel("any"),
        });
      case "similar":
        return reason.rating != null
          ? t("whatToPlay.result.reasons.similar", {
              name: reason.similarGameName ?? "",
              count: reason.rating,
            })
          : t("whatToPlay.result.reasons.similarNoRating", {
              name: reason.similarGameName ?? "",
            });
      case "friends_finished":
        if (reason.averageRating != null) {
          return t("whatToPlay.result.reasons.friendsFinished", {
            count: reason.count ?? 0,
            rating: formatNumber(reason.averageRating),
          });
        }
        return t("whatToPlay.result.reasons.friendsFinishedNoRating", {
          count: reason.count ?? 0,
        });
      default:
        return null;
    }
  };

  const suggestion = suggestionQuery.data;
  const resultGame = gameQuery.data;
  // `plannedAt: null` means the game is outside the library (library games
  // always carry the date they were planned).
  const resultIsExternal = suggestion != null && suggestion.plannedAt == null;
  // Keep the main action disabled while the suggestion of the shown game is
  // unknown: "Start playing" on a game outside the library would be wrong.
  // A failed suggestion falls back to the library behavior.
  const suggestionKnown = suggestion != null || suggestionQuery.isError;

  const resultMeta = joinPickerMeta([
    getGameYear(resultGame),
    getGameGenre(resultGame),
    getGameDeveloper(resultGame),
  ]);

  const resultTags: string[] = [];
  if (suggestion != null) {
    if (resultIsExternal) {
      resultTags.push(t("whatToPlay.result.tags.outsideLibrary"));
    }
    const hours = formatTtbHours(suggestion.ttbMainSeconds);
    if (hours != null) {
      resultTags.push(t("whatToPlay.result.tags.playtime", { hours }));
    }
    if (suggestion.platformAbbreviations.length > 0) {
      const platforms = suggestion.platformAbbreviations.join(", ");
      resultTags.push(
        resultIsExternal
          ? t("whatToPlay.result.tags.availableOn", { platforms })
          : t("whatToPlay.result.tags.ownedPlatforms", { platforms }),
      );
    }
  }

  const selectedPlatformLabels = (options?.platforms ?? [])
    .filter((platform) => selection.platformIds.includes(platform.id))
    .map((platform) => platform.abbreviation ?? platform.name);

  const filterSummary = joinPickerMeta([
    ...STATUS_ORDER.filter((status) => selection.statuses.includes(status)).map(
      statusLabel,
    ),
    isIncludeExternalEffective(selection)
      ? t("whatToPlay.filters.chips.outsideLibrary")
      : null,
    selection.collectionId != null
      ? t("whatToPlay.filters.chips.collection", {
          name:
            options?.collections.find(
              (collection) => collection.id === selection.collectionId,
            )?.name ?? "",
        })
      : null,
    selection.playtime !== "any" ? playtimeLabel(selection.playtime) : null,
    selectedPlatformLabels.length > 0
      ? selectedPlatformLabels.join(", ")
      : null,
    selection.mood !== "any" ? moodLabel(selection.mood) : null,
  ]);

  const handleDrawSuccess = (result: PickerDrawResponseDto) => {
    if (result.suggestion == null) {
      setFiltersNotice(t("whatToPlay.filters.footer.noMatches"));
      setStep("filters");
      return;
    }

    const gameId = result.suggestion.gameId;
    setShownGameIds((previous) =>
      previous.includes(gameId) ? previous : [...previous, gameId],
    );
    setResultGameId(gameId);
    setHasDrawContext(true);
    setStep("result");
  };

  const drawAnother = () => {
    setFiltersNotice(null);
    drawMutation.mutate(toFiltersDto(selection, shownGameIds), {
      onSuccess: handleDrawSuccess,
    });
  };

  const startDuel = () => {
    setFiltersNotice(null);
    duelMutation.mutate(filtersDto, {
      onSuccess: (result) => {
        if (result.items.length < 2) {
          setFiltersNotice(t("whatToPlay.duel.empty"));
          return;
        }

        setDuelItems(result.items);
        setDuel(createDuelBracket(result.items));
        setHasDrawContext(true);
        setStep("duel");
      },
    });
  };

  const applyDuelChoice = (choice: DuelChoice) => {
    if (duel == null) return;

    const next = chooseDuel(duel, choice);
    const status = getDuelStatus(next);
    setDuel(next);

    if (status.kind === "winner") {
      const { gameId } = status.winner;
      setShownGameIds((shown) =>
        shown.includes(gameId) ? shown : [...shown, gameId],
      );
      setResultGameId(gameId);
      setHasDrawContext(true);
      setStep("result");
    } else if (status.kind === "empty") {
      setFiltersNotice(t("whatToPlay.duel.empty"));
      setStep("filters");
    }
  };

  const handleSnooze = () => {
    if (resultGameId == null) return;

    const gameId = resultGameId;
    snoozeMutation.mutate(gameId, {
      onSuccess: () => {
        if (!hasDrawContext) {
          onClose();
          return;
        }

        drawMutation.mutate(
          toFiltersDto(selection, [...shownGameIds, gameId]),
          { onSuccess: handleDrawSuccess },
        );
      },
    });
  };

  const handleStartPlaying = () => {
    if (resultGameId == null) return;
    startPlayingMutation.mutate(resultGameId, {
      onSuccess: () => onClose(),
    });
  };

  useEffect(() => {
    if (!opened) {
      autoDrawStarted.current = false;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the dialog closes
      setAddModalOpened(false);
      return;
    }

    const nextSelection = createDefaultSelection();
    setSelection(nextSelection);
    setShownGameIds([]);
    setDuelItems([]);
    setDuel(null);
    setFiltersNotice(null);
    setResultGameId(null);
    setAddModalOpened(false);

    if (initial?.step === "result") {
      setResultGameId(initial.gameId);
      setHasDrawContext(false);
      setStep("result");
      return;
    }

    if (initial?.step === "draw") {
      if (autoDrawStarted.current) return;
      autoDrawStarted.current = true;
      setHasDrawContext(false);
      setStep("result");
      drawMutation.mutate(toFiltersDto(nextSelection), {
        onSuccess: handleDrawSuccess,
        onError: () => setStep("filters"),
      });
      return;
    }

    setHasDrawContext(false);
    setStep("filters");
    // Reset only when the modal opens; the initial step is fixed by the opener.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  const duelStatus = duel != null ? getDuelStatus(duel) : null;
  const duelRound = duel != null ? getDuelRound(duel) : 1;
  const duelTotal = duel?.total ?? 0;

  const selectStatus = (status: PickerStatus) => {
    setSelection((previous) => {
      const isSelected = previous.statuses.includes(status);
      // Never leave the source empty: the server would silently fall back to
      // "planned" while the chips show nothing selected.
      if (isSelected && previous.statuses.length === 1) return previous;

      return {
        ...previous,
        statuses: isSelected
          ? previous.statuses.filter((value) => value !== status)
          : [...previous.statuses, status],
      };
    });
  };

  const selectCollection = (collectionId: string) => {
    setSelection((previous) => ({
      ...previous,
      collectionId:
        previous.collectionId === collectionId ? undefined : collectionId,
    }));
  };

  const selectPlatform = (platformId: number) => {
    setSelection((previous) => ({
      ...previous,
      platformIds: previous.platformIds.includes(platformId)
        ? previous.platformIds.filter((id) => id !== platformId)
        : [...previous.platformIds, platformId],
    }));
  };

  const filtersBody = (
    <>
      <PickerFilterGroup
        title={t("whatToPlay.filters.groups.source")}
        hint={t("whatToPlay.filters.groups.sourceHint")}
      >
        {STATUS_ORDER.map((status) => (
          <PickerChip
            key={status}
            label={statusLabel(status)}
            count={
              status === "dropped"
                ? t("whatToPlay.filters.chips.droppedSecondChance")
                : options?.statusCounts[status]
            }
            selected={selection.statuses.includes(status)}
            onClick={() => selectStatus(status)}
          />
        ))}
        {/* A collection owns the draw, so externals are ignored by the server
            then: keep the preference but show the chip off and disabled. */}
        <PickerChip
          label={t("whatToPlay.filters.chips.outsideLibrary")}
          selected={isIncludeExternalEffective(selection)}
          disabled={selection.collectionId != null}
          onClick={() =>
            setSelection((previous) => ({
              ...previous,
              includeExternal: !previous.includeExternal,
            }))
          }
        />
        {(options?.collections ?? [])
          .slice(0, MAX_COLLECTION_CHIPS)
          .map((collection) => (
            <PickerChip
              key={collection.id}
              label={t("whatToPlay.filters.chips.collection", {
                name: collection.name,
              })}
              count={collection.count}
              selected={selection.collectionId === collection.id}
              onClick={() => selectCollection(collection.id)}
            />
          ))}
      </PickerFilterGroup>

      <PickerFilterGroup
        title={t("whatToPlay.filters.groups.playtime")}
        hint={t("whatToPlay.filters.groups.playtimeHint")}
      >
        {PLAYTIME_OPTIONS.map((playtime) => (
          <PickerChip
            key={playtime}
            label={
              onMobile && playtime === "long"
                ? t("whatToPlay.filters.playtime.longShort")
                : playtimeLabel(playtime)
            }
            selected={selection.playtime === playtime}
            onClick={() =>
              setSelection((previous) => ({ ...previous, playtime }))
            }
          />
        ))}
      </PickerFilterGroup>

      <PickerFilterGroup
        title={t("whatToPlay.filters.groups.platform")}
        hint={t("whatToPlay.filters.groups.platformHint")}
      >
        {(options?.platforms ?? []).map((platform) => (
          <PickerChip
            key={platform.id}
            label={platform.abbreviation ?? platform.name}
            selected={selection.platformIds.includes(platform.id)}
            onClick={() => selectPlatform(platform.id)}
          />
        ))}
      </PickerFilterGroup>

      <PickerFilterGroup
        title={t("whatToPlay.filters.groups.mood")}
        hint={t("whatToPlay.filters.groups.moodHint")}
      >
        {MOOD_OPTIONS.map((mood) => (
          <PickerChip
            key={mood}
            label={moodLabel(mood)}
            selected={selection.mood === mood}
            onClick={() => setSelection((previous) => ({ ...previous, mood }))}
          />
        ))}
      </PickerFilterGroup>

      {filtersNotice != null && (
        <Text className={"text-[13px] leading-[1.4] text-status-danger-text"}>
          {filtersNotice}
        </Text>
      )}
    </>
  );

  const countFooter = (
    <Text className={"text-[14px] leading-none text-dimmed"}>
      {count == null ? (
        <Loader size={14} aria-label={t("common.loading")} />
      ) : noMatches ? (
        t("whatToPlay.filters.footer.noMatches")
      ) : (
        <>
          <span className={"font-semibold text-foreground"}>
            {t("whatToPlay.filters.footer.count", { count })}
          </span>{" "}
          {t("whatToPlay.filters.footer.matches", { count })}
        </>
      )}
    </Text>
  );

  const filtersActions = (
    <div className={cn("flex gap-2", onMobile ? "w-full" : "items-center")}>
      <Button
        variant={"default"}
        leftSection={<IconSwords size={16} aria-hidden />}
        onClick={startDuel}
        loading={duelMutation.isPending}
        disabled={noMatches}
        className={onMobile ? "flex-1" : undefined}
      >
        {onMobile
          ? t("whatToPlay.filters.footer.duelShort")
          : t("whatToPlay.filters.footer.duel")}
      </Button>
      <Button
        leftSection={<IconDice5 size={16} aria-hidden />}
        onClick={drawAnother}
        loading={drawMutation.isPending}
        disabled={noMatches}
        className={onMobile ? "flex-[2]" : undefined}
      >
        {onMobile
          ? t("whatToPlay.filters.footer.drawAmong", { count: count ?? 0 })
          : t("whatToPlay.filters.footer.draw")}
      </Button>
    </div>
  );

  const reasonsList = (suggestion?.reasons.length ?? 0) > 0 && (
    <div className={"flex w-full flex-col gap-2"}>
      {suggestion?.reasons.map((reason, index) => {
        const text = formatReason(reason);
        return text != null ? (
          <PickerReason key={`${reason.type}-${index}`}>{text}</PickerReason>
        ) : null;
      })}
    </div>
  );

  const resultBody =
    resultGameId == null ? (
      <CenteredLoading />
    ) : (
      <div className={"flex min-w-0 flex-col gap-5"}>
        <div className={"flex items-start gap-4"}>
          <PickerCover
            variant={"result"}
            game={resultGame}
            className={onMobile ? "h-[155px] w-[116px]" : undefined}
          />
          <div className={"flex min-w-0 flex-1 flex-col gap-4"}>
            <div className={"flex flex-col gap-2"}>
              <span
                className={
                  "text-[10px] font-semibold uppercase leading-none tracking-[0.8px] text-brand"
                }
              >
                {t("whatToPlay.result.eyebrow")}
              </span>
              <Text
                component={"h3"}
                className={cn(
                  "font-medium leading-[1.15] text-foreground",
                  onMobile ? "text-[24px]" : "text-[32px]",
                )}
              >
                {resultGame?.name ?? ""}
              </Text>
              {resultMeta != null && (
                <span className={"text-[14px] leading-[1.43] text-dimmed"}>
                  {resultMeta}
                </span>
              )}
            </div>

            {resultTags.length > 0 && (
              <div className={"flex flex-wrap gap-2"}>
                {resultTags.map((tag) => (
                  <PickerChip key={tag} label={tag} static={true} />
                ))}
              </div>
            )}

            {!onMobile && reasonsList}
          </div>
        </div>

        {onMobile && reasonsList}
      </div>
    );

  const backToFilters = (
    <button
      type={"button"}
      onClick={() => setStep("filters")}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent text-[14px] leading-none text-dimmed transition-colors hover:text-foreground",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
      )}
    >
      <IconChevronLeft size={16} aria-hidden />
      {t("whatToPlay.result.back")}
    </button>
  );

  /**
   * One main action for both placements: "Start playing" on a library game,
   * "Add to library" when the suggestion is outside it (the picker stays open
   * and the entry opens the existing edit modal).
   */
  const resultMainAction = (
    <Button
      onClick={
        resultIsExternal ? () => setAddModalOpened(true) : handleStartPlaying
      }
      loading={!resultIsExternal && startPlayingMutation.isPending}
      disabled={resultGameId == null || !suggestionKnown}
      fullWidth={onMobile}
      leftSection={
        resultIsExternal ? (
          <IconPlus size={16} aria-hidden />
        ) : (
          <IconPlayerPlay size={16} aria-hidden />
        )
      }
    >
      {resultIsExternal
        ? t("game.buttons.addLibrary")
        : t("whatToPlay.result.startPlaying")}
    </Button>
  );

  const resultActions = (
    <div
      className={cn(
        "flex gap-2",
        onMobile ? "flex-col items-stretch" : "items-center",
      )}
    >
      {onMobile && resultMainAction}
      <div className={cn("flex gap-2", onMobile && "w-full")}>
        <Button
          variant={"default"}
          leftSection={<IconRefresh size={16} aria-hidden />}
          onClick={drawAnother}
          loading={drawMutation.isPending}
          className={onMobile ? "flex-1" : undefined}
        >
          {t("whatToPlay.result.drawAnother")}
        </Button>
        <Button
          variant={"default"}
          leftSection={<IconZzz size={16} aria-hidden />}
          onClick={handleSnooze}
          loading={snoozeMutation.isPending}
          disabled={resultGameId == null}
          className={onMobile ? "flex-1" : undefined}
        >
          {t("whatToPlay.result.notNow")}
        </Button>
      </div>
      {!onMobile && resultMainAction}
    </div>
  );

  const resultFooter = onMobile ? (
    <>
      {resultActions}
      <div
        className={
          "flex w-full flex-wrap items-center gap-1 text-[12px] leading-[1.4] text-dimmed-2"
        }
      >
        {filterSummary != null && <span>{filterSummary}</span>}
        {filterSummary != null && <span aria-hidden={true}>·</span>}
        <button
          type={"button"}
          onClick={() => setStep("filters")}
          className={
            "border-0 bg-transparent p-0 text-[12px] text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          }
        >
          {t("whatToPlay.result.adjustFilters")}
        </button>
      </div>
    </>
  ) : (
    <>
      {backToFilters}
      <div className={"flex flex-wrap items-center gap-2"}>{resultActions}</div>
    </>
  );

  const duelPair = duelStatus?.kind === "playing" ? duelStatus.pair : null;

  const duelMeta = (item: PickerItemDto) => {
    const game = duelGamesById.get(item.gameId);
    const hours = formatTtbHours(item.ttbMainSeconds);

    return joinPickerMeta([
      getGameYear(game),
      getGameGenre(game),
      item.platformAbbreviations.join(", "),
      hours != null ? t("whatToPlay.meta.hours", { hours }) : null,
    ]);
  };

  const duelBody = (
    <>
      <PickerDuelProgress
        round={duelRound}
        total={duelTotal}
        label={t("whatToPlay.aria.progress", {
          round: duelRound,
          total: duelTotal,
        })}
      />
      <div className={cn("flex gap-4", onMobile ? "flex-col" : "flex-row")}>
        {(duelPair ?? []).map((item, index) => (
          <PickerDuelCard
            key={item.gameId}
            cover={
              <PickerCover
                variant={"duel"}
                game={duelGamesById.get(item.gameId)}
              />
            }
            title={duelGamesById.get(item.gameId)?.name ?? ""}
            meta={duelMeta(item)}
            onClick={() => applyDuelChoice(index === 0 ? "left" : "right")}
          />
        ))}
      </div>
      <Text className={"text-[12px] leading-[1.33] text-dimmed-2"}>
        {t("whatToPlay.duel.hint")}
      </Text>
    </>
  );

  const panelProps = (() => {
    if (step === "duel") {
      return {
        title: t("whatToPlay.duel.title"),
        subtitle: t("whatToPlay.duel.subtitle", {
          round: duelRound,
          total: duelTotal,
        }),
        children: duelBody,
        footer: (
          <>
            <button
              type={"button"}
              onClick={() => setStep("filters")}
              className={
                "inline-flex items-center gap-1 border-0 bg-transparent text-[14px] leading-none text-dimmed transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              }
            >
              <IconChevronLeft size={16} aria-hidden />
              {t("whatToPlay.duel.back")}
            </button>
            <Button
              variant={"default"}
              leftSection={<IconRefresh size={16} aria-hidden />}
              onClick={() => applyDuelChoice("skip")}
              disabled={duelPair == null}
            >
              {t("whatToPlay.duel.neither")}
            </Button>
          </>
        ),
      };
    }

    if (step === "result") {
      return {
        title: t("whatToPlay.result.title"),
        subtitle: t("whatToPlay.result.subtitle"),
        children: resultBody,
        footer: resultFooter,
      };
    }

    return {
      title: t("whatToPlay.filters.title"),
      subtitle: t("whatToPlay.filters.subtitle"),
      children: filtersBody,
      footer: (
        <>
          {countFooter}
          {filtersActions}
        </>
      ),
    };
  })();

  return (
    <>
      <Modal
        opened={opened}
        onClose={onClose}
        centered={!onMobile}
        size={onMobile ? undefined : 680}
        padding={0}
        withCloseButton={false}
        breakpoints={onMobile ? [0.92] : undefined}
        initialBreakpoint={onMobile ? 0.92 : undefined}
        // The panel scrolls its own body: letting Ionic expand the sheet on
        // scroll would move the header and hide the pinned footer.
        expandToScroll={false}
        classNames={{
          content: "bg-transparent shadow-none",
          body: "p-0",
        }}
      >
        {opened && step === "duel" && duelStatus?.kind === "playing" && (
          <DuelKeyboardShortcuts onChoose={applyDuelChoice} />
        )}
        <PickerPanel
          title={panelProps.title}
          subtitle={panelProps.subtitle}
          closeLabel={t("whatToPlay.aria.close")}
          onClose={onClose}
          footer={panelProps.footer}
          footerClassName={
            onMobile && step === "result" ? "flex-col items-stretch" : undefined
          }
        >
          {panelProps.children}
        </PickerPanel>
      </Modal>
      {/* Adding an outside game leaves the picker open; saving the entry
          refetches the suggestion and the main action becomes "Start playing". */}
      {opened && addModalOpened && resultGameId != null && (
        <CollectionEntryEditModal
          opened={true}
          onClose={() => setAddModalOpened(false)}
          gameId={resultGameId}
        />
      )}
    </>
  );
};

export { WhatToPlayModal };
