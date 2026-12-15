import { GuildContractDto } from "@repo/wrapper/server";

/** Below this shelf size the card invites the first visit instead of contracts. */
export const HOME_V5_GUILD_FIRST_VISIT_GAMES = 5;

/** Blocks of the parchment progress bar (design: 10-block bar). */
export const HOME_V5_GUILD_PROGRESS_BLOCKS = 10;

export const HOME_V5_GUILD_MAX_ORDERS = 2;

export type HomeV5GuildState =
  | "visitor"
  | "firstVisit"
  | "ready"
  | "active"
  | "none";

/** `hidden` covers guest cards when access is `supporters` and users without access. */
export type HomeV5GuildResolvedState = HomeV5GuildState | "hidden";

export interface HomeV5GuildContractLike {
  status: string;
}

export interface ResolveHomeV5GuildStateInput {
  signedIn: boolean;
  /** `useGuildAccess().data?.mode`, `undefined` while unavailable. */
  accessMode?: string | null;
  /** `useGuildAccess().data?.hasAccess`, `undefined` while unavailable. */
  hasAccess?: boolean | null;
  /** Total games on the shelf; `undefined`/`null` behaves as an empty shelf. */
  libraryTotal?: number | null;
  /** `useGuildOverview().activeContracts` (includes `ready_to_claim`). */
  activeContracts?: readonly HomeV5GuildContractLike[] | null;
}

/**
 * The five states of "Home v4 / Guilda", first matching rule wins:
 * guest (`mode === "public"`) → first visit (shelf < 5) → ready to claim →
 * active contracts → no contract. Guests on `supporters` and signed-in users
 * without Guild access see nothing.
 */
export function resolveHomeV5GuildState({
  signedIn,
  accessMode,
  hasAccess,
  libraryTotal,
  activeContracts,
}: ResolveHomeV5GuildStateInput): HomeV5GuildResolvedState {
  if (!signedIn) {
    return accessMode === "public" ? "visitor" : "hidden";
  }

  if (hasAccess !== true) return "hidden";

  const total = Math.max(0, libraryTotal ?? 0);
  if (total < HOME_V5_GUILD_FIRST_VISIT_GAMES) return "firstVisit";

  const contracts = activeContracts ?? [];
  if (contracts.some((contract) => contract.status === "ready_to_claim")) {
    return "ready";
  }
  if (contracts.some((contract) => contract.status === "active")) {
    return "active";
  }
  return "none";
}

/**
 * Progress of the 10-block bar: `round(current / target * 10)`, clamped to
 * 0..10. Invalid or non-positive targets show an empty bar.
 */
export function getHomeV5GuildProgressBlocks(
  current: number,
  target: number,
): number {
  if (!Number.isFinite(current) || !Number.isFinite(target) || target <= 0) {
    return 0;
  }

  const ratio = current / target;
  return Math.min(
    HOME_V5_GUILD_PROGRESS_BLOCKS,
    Math.max(0, Math.round(ratio * HOME_V5_GUILD_PROGRESS_BLOCKS)),
  );
}

/** Shelf games counted by the `first-shelf` achievement (0..5). */
export function getHomeV5GuildFirstShelfProgress(
  libraryTotal: number | null | undefined,
): number {
  const total = Math.trunc(libraryTotal ?? 0);
  if (!Number.isFinite(total)) return 0;

  return Math.min(HOME_V5_GUILD_FIRST_VISIT_GAMES, Math.max(0, total));
}

export interface HomeV5GuildContractProgress {
  blocks: number;
  current: string;
  target: string;
  unit: "hours" | "count";
}

/**
 * Formats a contract's progress for the parchment bar. The server counts
 * `log_playtime` in minutes, so the card shows hours ("2,8 / 4 h" in pt-BR).
 * Every other objective is a plain count ("0 / 1").
 */
export function formatHomeV5GuildContractProgress(
  contract: Pick<
    GuildContractDto,
    "objectiveType" | "progressCurrent" | "progressTarget"
  >,
  locale: string,
): HomeV5GuildContractProgress {
  const safeLocale = locale || "en";
  const blocks = getHomeV5GuildProgressBlocks(
    contract.progressCurrent,
    contract.progressTarget,
  );

  if (contract.objectiveType === GuildContractDto.objectiveType.LOG_PLAYTIME) {
    const formatHours = (minutes: number) => {
      const safeMinutes = Number.isFinite(minutes) ? Math.max(0, minutes) : 0;
      return new Intl.NumberFormat(safeLocale, {
        maximumFractionDigits: 1,
      }).format(safeMinutes / 60);
    };

    return {
      blocks,
      current: formatHours(contract.progressCurrent),
      target: formatHours(contract.progressTarget),
      unit: "hours",
    };
  }

  const formatCount = (value: number) => {
    const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0;
    return new Intl.NumberFormat(safeLocale).format(safeValue);
  };

  return {
    blocks,
    current: formatCount(contract.progressCurrent),
    target: formatCount(contract.progressTarget),
    unit: "count",
  };
}

/**
 * Contracts drawn in the two contract states: the ready one comes first and at
 * most one more follows; the active state lists up to two active contracts.
 * Ready contracts of the active state cannot happen (the state selector would
 * have picked `ready`), but filtering keeps the active list clean.
 */
export function pickHomeV5GuildContracts<T extends HomeV5GuildContractLike>(
  contracts: readonly T[] | null | undefined,
  state: "ready" | "active",
): T[] {
  const list = [...(contracts ?? [])];

  if (state === "ready") {
    const ready = list.filter(
      (contract) => contract.status === GuildContractDto.status.READY_TO_CLAIM,
    );
    const active = list.filter(
      (contract) => contract.status === GuildContractDto.status.ACTIVE,
    );
    return [...ready, ...active].slice(0, HOME_V5_GUILD_MAX_ORDERS);
  }

  return list
    .filter((contract) => contract.status === GuildContractDto.status.ACTIVE)
    .slice(0, HOME_V5_GUILD_MAX_ORDERS);
}

/**
 * Fixed example orders shown to guests (there is no public contract read on
 * the server yet). Copy and reward come from the Guild board translations.
 */
export const HOME_V5_GUILD_VISITOR_EXAMPLES = [
  { templateKey: "field_vigil", xpReward: 120 },
  { templateKey: "quick_take", xpReward: 80 },
] as const;
