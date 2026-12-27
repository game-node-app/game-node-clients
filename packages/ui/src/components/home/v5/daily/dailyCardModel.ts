import type { DailyMode } from "#@/components/daily/util/dailyModes";

/** Visual order of the daily modes: Capa, Artwork, Palavras, Specs, Caça-palavras. */
export const DAILY_CARD_MODE_ORDER: readonly DailyMode[] = [
  "cover",
  "artwork",
  "keywords",
  "specs",
  "word-search",
];

/** "Sequência em risco" starts three hours before the next reset. */
export const DAILY_CARD_STREAK_RISK_MS = 3 * 60 * 60 * 1000;

export type DailyCardState =
  | "aJogar"
  | "emAndamento"
  | "sequenciaEmRisco"
  | "concluido"
  | "visitanteJogou";

export interface DailyCardResultLike {
  status: string;
  attempts: number;
}

export interface DailyCardEntryLike {
  mode: string;
  maxAttempts: number;
  result?: DailyCardResultLike | null;
}

export interface DailyCardInput {
  signedIn: boolean;
  entries: readonly DailyCardEntryLike[];
  /** Days in a row with at least one finished mode; 0 when unknown. */
  streak: number;
  /** Milliseconds until `nextResetAt`; undefined when unknown. */
  remainingMs?: number;
}

export type DailyCardTilePresentation =
  | "solved"
  | "failed"
  | "current"
  | "available";

export type DailyCardTileStatus =
  | { kind: "attempts"; attempts: number; maxAttempts: number }
  | { kind: "now" }
  | { kind: "toPlay" }
  | { kind: "lives"; maxAttempts: number };

export type DailyCardResultStatus = "won" | "lost" | "in_progress";

export interface DailyCardModeTile {
  mode: DailyMode;
  maxAttempts: number;
  presentation: DailyCardTilePresentation;
  status: DailyCardTileStatus;
  result?: { status: DailyCardResultStatus; attempts: number };
}

export interface DailyCardModel {
  state: DailyCardState;
  streak: number;
  finishedCount: number;
  totalCount: number;
  missingCount: number;
  currentMode: DailyMode | null;
  nextUnfinishedMode: DailyMode | null;
  lastFinished: { mode: DailyMode; won: boolean } | null;
  modes: DailyCardModeTile[];
}

interface NormalizedEntry {
  mode: DailyMode;
  maxAttempts: number;
  result?: { status: DailyCardResultStatus; attempts: number };
}

const isFinishedStatus = (
  status: DailyCardResultStatus | undefined,
): status is "won" | "lost" => status === "won" || status === "lost";

const normalizeResult = (
  result: DailyCardResultLike | null | undefined,
  mode: string,
): { status: DailyCardResultStatus; attempts: number } | undefined => {
  if (!result) return undefined;
  // Opening a puzzle without guessing saves an in-progress play with no attempts;
  // it does not count as started. A word search only saves once its clock runs.
  if (
    mode !== "word-search" &&
    result.status === "in_progress" &&
    result.attempts === 0
  )
    return undefined;
  if (
    result.status !== "won" &&
    result.status !== "lost" &&
    result.status !== "in_progress"
  ) {
    return undefined;
  }
  return { status: result.status, attempts: result.attempts };
};

const normalizeEntries = (
  entries: readonly DailyCardEntryLike[],
): NormalizedEntry[] => {
  const byMode = new Map<string, DailyCardEntryLike>();
  for (const entry of entries) byMode.set(entry.mode, entry);

  return DAILY_CARD_MODE_ORDER.flatMap((mode) => {
    const entry = byMode.get(mode);
    if (!entry) return [];
    const normalized: NormalizedEntry = {
      mode,
      maxAttempts: entry.maxAttempts,
    };
    const result = normalizeResult(entry.result, mode);
    if (result) normalized.result = result;
    return [normalized];
  });
};

/**
 * Priority, the first true: Concluído, Sequência em risco, Em andamento, A jogar.
 * Guests with a finished puzzle today get the "Visitante jogou" compact state.
 */
export function selectDailyCardState(
  input: Pick<
    DailyCardInput,
    "signedIn" | "entries" | "streak" | "remainingMs"
  >,
): DailyCardState | null {
  const entries = normalizeEntries(input.entries);
  if (entries.length === 0) return null;

  const finishedCount = entries.filter((entry) =>
    isFinishedStatus(entry.result?.status),
  ).length;
  const started = entries.some((entry) => entry.result != undefined);

  if (!input.signedIn) {
    if (finishedCount > 0) return "visitanteJogou";
    return started ? "emAndamento" : "aJogar";
  }

  if (finishedCount === entries.length) return "concluido";

  if (
    input.streak >= 1 &&
    finishedCount === 0 &&
    input.remainingMs != undefined &&
    input.remainingMs <= DAILY_CARD_STREAK_RISK_MS
  ) {
    return "sequenciaEmRisco";
  }

  return started ? "emAndamento" : "aJogar";
}

const currentTileStatus = (
  state: DailyCardState,
  maxAttempts: number,
): DailyCardTileStatus => {
  switch (state) {
    case "emAndamento":
    case "sequenciaEmRisco":
      return { kind: "now" };
    case "aJogar":
      return { kind: "lives", maxAttempts };
    default:
      return { kind: "toPlay" };
  }
};

const availableTileStatus = (
  state: DailyCardState,
  maxAttempts: number,
): DailyCardTileStatus =>
  state === "aJogar" ? { kind: "lives", maxAttempts } : { kind: "toPlay" };

export function buildDailyCardModel(
  input: DailyCardInput,
): DailyCardModel | null {
  const state = selectDailyCardState(input);
  if (!state) return null;

  const entries = normalizeEntries(input.entries);
  const finishedEntries = entries.filter((entry) =>
    isFinishedStatus(entry.result?.status),
  );
  const finishedCount = finishedEntries.length;
  const currentMode =
    DAILY_CARD_MODE_ORDER.find((mode) => {
      const entry = entries.find((item) => item.mode === mode);
      return entry != undefined && !isFinishedStatus(entry.result?.status);
    }) ?? null;
  const lastFinishedEntry = [...entries]
    .reverse()
    .find((entry) => isFinishedStatus(entry.result?.status));
  const lastFinished = lastFinishedEntry
    ? {
        mode: lastFinishedEntry.mode,
        won: lastFinishedEntry.result?.status === "won",
      }
    : null;

  const modes: DailyCardModeTile[] = entries.map((entry) => {
    const result = entry.result;
    if (result && isFinishedStatus(result.status)) {
      return {
        mode: entry.mode,
        maxAttempts: entry.maxAttempts,
        presentation: result.status === "won" ? "solved" : "failed",
        status: {
          kind: "attempts",
          attempts: result.attempts,
          maxAttempts: entry.maxAttempts,
        },
        result,
      };
    }

    if (entry.mode === currentMode) {
      return {
        mode: entry.mode,
        maxAttempts: entry.maxAttempts,
        presentation: "current",
        status: currentTileStatus(state, entry.maxAttempts),
        result,
      };
    }

    return {
      mode: entry.mode,
      maxAttempts: entry.maxAttempts,
      presentation: "available",
      status: availableTileStatus(state, entry.maxAttempts),
      result,
    };
  });

  return {
    state,
    streak: input.streak,
    finishedCount,
    totalCount: entries.length,
    missingCount: entries.length - finishedCount,
    currentMode,
    nextUnfinishedMode: currentMode,
    lastFinished,
    modes,
  };
}

/** Figma writes the minutes as "min" ("5h 12min"); the shared formatter uses "m". */
export function formatDailyCardRemaining(time: string | undefined) {
  if (!time) return undefined;
  return time.replace(/(\d+)m\b/g, "$1min");
}

export type { DailyMode };
