import { useAwardsNominations } from "#@/components/awards/hooks/useAwardsNominations";
import { AwardsGameCover } from "#@/components/awards/shared/AwardsGameCover";
import { useGames } from "#@/components/game/hooks/useGames";
import { DEFAULT_SEARCH_TRENDING_GAMES_DTO } from "#@/components/game/trending/TrendingGamesList";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { cn } from "#@/util";
import { Text } from "@mantine/core";
import { IconAward, IconCheck } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { Game } from "@repo/wrapper/server";
import type { CSSProperties } from "react";
import type { EventCardLayout } from "./EventCard";

export type AwardsArtPhase = "nominations" | "voting" | "results";

/** x/y offset of a side cover's center from the art center, and its tilt. */
type SideSlot = readonly [dx: number, dy: number, rotate: number];

interface ArtGeometry {
  /** Size of the `arte` frame. */
  box: readonly [number, number];
  /** Center of the middle cover inside the frame. */
  center: readonly [number, number];
  cover: readonly [number, number];
  radius: number;
  sides: readonly SideSlot[];
  /** The tilted, brand-bordered cover of the results phase. */
  winner: readonly [number, number];
  winnerRadius: number;
  slotPlus: number;
  /** `null` drops the "Sua indicação" label (mobile slot is just the +). */
  slotLabel: number | null;
}

/**
 * Geometry of the `arte` frames of `Home/Event Card` (`5444:2410`), taken from
 * the Wide (`5444:1842`), Half (`5444:2036`) and Mobile (`5444:2221`) variants.
 * Covers are placed by their center so the tilted bounding boxes of the design
 * resolve to the same pixels.
 */
const GEOMETRY: Record<EventCardLayout, ArtGeometry> = {
  wide: {
    box: [440, 220],
    center: [220, 110],
    cover: [120, 160],
    radius: 8,
    sides: [
      [-152, 20, -14],
      [-76, 5, -7],
      [76, 5, 7],
      [152, 20, 14],
    ],
    winner: [150, 200],
    winnerRadius: 9,
    slotPlus: 44,
    slotLabel: 12,
  },
  half: {
    box: [196, 272],
    center: [98, 136],
    cover: [90, 120],
    radius: 6,
    sides: [
      [-54, 5, -7],
      [54, 5, 7],
    ],
    winner: [116, 155],
    winnerRadius: 7,
    slotPlus: 32,
    slotLabel: 10,
  },
  mobile: {
    box: [300, 176],
    center: [150, 88],
    cover: [68, 91],
    radius: 4,
    sides: [
      [-52, 5, -7],
      [52, 5, 7],
    ],
    winner: [84, 112],
    winnerRadius: 5,
    slotPlus: 26,
    slotLabel: null,
  },
};

/** Number of side covers each layout fans out around the middle one. */
export function getAwardsArtSideCount(layout: EventCardLayout): number {
  return GEOMETRY[layout].sides.length;
}

const COVER_SHADOW =
  "shadow-[0_14px_28px_color-mix(in_srgb,var(--gn-scrim)_55%,transparent)]";
const BADGE_SHADOW =
  "drop-shadow-[0_14px_14px_color-mix(in_srgb,var(--gn-scrim)_55%,transparent)]";
/** Filled brand disc (check mark and medal) with the brand's own ink. */
const BRAND_DISC_STYLE: CSSProperties = {
  backgroundColor: "var(--gn-brand)",
  color: "var(--gn-brand-filled-text)",
};

function boxStyle(
  center: readonly [number, number],
  size: readonly [number, number],
  rotate = 0,
  radius?: number,
): CSSProperties {
  return {
    left: center[0] - size[0] / 2,
    top: center[1] - size[1] / 2,
    width: size[0],
    height: size[1],
    borderRadius: radius,
    transform: rotate ? `rotate(${rotate}deg)` : undefined,
  };
}

function ArtCover({
  game,
  style,
  className,
}: {
  game: Game | undefined;
  style: CSSProperties;
  className?: string;
}) {
  return (
    <div
      data-slot={"awards-art-cover"}
      style={style}
      className={cn(
        "absolute overflow-hidden border border-line bg-paper-5",
        COVER_SHADOW,
        className,
      )}
    >
      {game && (
        <AwardsGameCover
          game={game}
          size={ImageSize.COVER_BIG}
          className={"h-full"}
          imageProps={{ radius: 0 }}
        />
      )}
    </div>
  );
}

export interface AwardsEventArtProps {
  layout: EventCardLayout;
  phase: AwardsArtPhase;
  /** Covers fanned around the middle one, outermost-left first. */
  sideGames: Array<Game | undefined>;
  /** The user's GOTY vote (voting) or the GOTY winner (results). */
  centerGame?: Game;
  /** Marks the middle cover as the user's own vote (`seu voto`). */
  voted?: boolean;
  className?: string;
}

/**
 * Art of the Awards Home cards (`Home/Event Card`, `5444:2410`): a fan of
 * tilted covers around a middle slot that tells the phase.
 * - Indicações: the dashed "Sua indicação" slot between the games;
 * - Votação: the user's GOTY vote in the middle with the brand check mark;
 * - Resultado: only the winner, tilted, brand-bordered, with the medal.
 *
 * It draws at the design's pixel size; the shell scales the Wide frame down
 * when the card is narrower than the design.
 */
export function AwardsEventArt({
  layout,
  phase,
  sideGames,
  centerGame,
  voted = false,
  className,
}: AwardsEventArtProps) {
  const { t } = useTranslation();
  const geometry = GEOMETRY[layout];
  const [cx, cy] = geometry.center;
  const [coverWidth, coverHeight] = geometry.cover;

  const frameStyle: CSSProperties = {
    width: geometry.box[0],
    height: geometry.box[1],
  };

  if (phase === "results") {
    const [winnerWidth, winnerHeight] = geometry.winner;

    return (
      <div
        aria-hidden={"true"}
        data-testid={"awards-event-art"}
        data-phase={phase}
        style={frameStyle}
        className={cn("relative", className)}
      >
        <ArtCover
          game={centerGame}
          style={boxStyle(
            geometry.center,
            geometry.winner,
            4,
            geometry.winnerRadius,
          )}
          className={"border-2 border-brand-5"}
        />
        <div
          data-slot={"awards-art-medal"}
          style={{
            ...BRAND_DISC_STYLE,
            left: cx + winnerWidth / 2 - 24,
            top: cy - winnerHeight / 2 - 14,
          }}
          className={cn(
            "absolute flex size-10 items-center justify-center rounded-full",
            BADGE_SHADOW,
          )}
        >
          <IconAward size={20} stroke={1.33} />
        </div>
      </div>
    );
  }

  const middleStyle = boxStyle(
    geometry.center,
    geometry.cover,
    0,
    geometry.radius,
  );

  return (
    <div
      aria-hidden={"true"}
      data-testid={"awards-event-art"}
      data-phase={phase}
      style={frameStyle}
      className={cn("relative", className)}
    >
      {geometry.sides.map(([dx, dy, rotate], index) => (
        <ArtCover
          key={index}
          game={sideGames[index]}
          style={boxStyle(
            [cx + dx, cy + dy],
            geometry.cover,
            rotate,
            geometry.radius,
          )}
        />
      ))}
      {phase === "nominations" ? (
        <div
          data-slot={"awards-art-slot"}
          style={middleStyle}
          className={cn(
            "absolute flex flex-col items-center justify-center border-[1.5px] border-dashed border-brand-5 bg-paper-5",
            BADGE_SHADOW,
          )}
        >
          <Text
            fz={geometry.slotPlus}
            lh={"normal"}
            className={"text-brand-5"}
            component={"span"}
          >
            +
          </Text>
          {geometry.slotLabel != null && (
            <Text
              fz={geometry.slotLabel}
              fw={600}
              lh={"normal"}
              className={"whitespace-nowrap text-brand-3"}
              component={"span"}
            >
              {t("events.card.awards.nominationSlot")}
            </Text>
          )}
        </div>
      ) : (
        <>
          <ArtCover game={centerGame} style={middleStyle} />
          {voted && (
            <div
              data-slot={"awards-art-vote"}
              style={{
                ...BRAND_DISC_STYLE,
                left: cx + coverWidth / 2 - 16,
                top: cy - coverHeight / 2 - 10,
              }}
              className={cn(
                "absolute flex size-[26px] items-center justify-center rounded-full",
                BADGE_SHADOW,
              )}
            >
              <IconCheck size={14} stroke={3} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Match `ConsoleTrendingRow`'s request so `/home` shares one trending query.
const TRENDING_REQUEST = {
  ...DEFAULT_SEARCH_TRENDING_GAMES_DTO,
  limit: 10,
};

function uniqueIds(ids: Array<number | null | undefined>): number[] {
  return Array.from(
    new Set(ids.filter((id): id is number => typeof id === "number")),
  );
}

export interface UseAwardsEventArtGamesArgs {
  phase: AwardsArtPhase;
  layout: EventCardLayout;
  eventId: number | undefined;
  /** The game in the middle: the user's GOTY vote or the GOTY winner. */
  centerGameId?: number | null;
  /**
   * Games for the side covers in priority order (GOTY nominees, suggestions,
   * other winners). Trending games fill whatever is left, so the art always
   * has its covers, visitors included.
   */
  candidateGameIds: Array<number | null | undefined>;
}

export interface AwardsEventArtGames {
  centerGame: Game | undefined;
  sideGames: Array<Game | undefined>;
}

/**
 * Resolves the covers of {@link AwardsEventArt}. Nominations prefer the games
 * the user already nominated. Every phase tops up with trending games when the
 * event data has too few, so the fan is never half empty.
 */
export function useAwardsEventArtGames({
  phase,
  layout,
  eventId,
  centerGameId,
  candidateGameIds,
}: UseAwardsEventArtGamesArgs): AwardsEventArtGames {
  const sideCount = phase === "results" ? 0 : getAwardsArtSideCount(layout);
  const nominationsQuery = useAwardsNominations(
    phase === "nominations" ? eventId : undefined,
  );
  const nominatedIds = (nominationsQuery.data ?? []).flatMap(
    (nomination) => nomination.gameIds,
  );

  const preferredIds = uniqueIds([
    ...(phase === "nominations" ? nominatedIds : []),
    ...candidateGameIds,
  ]).filter((id) => id !== centerGameId);

  const needsCenter = phase !== "nominations" && centerGameId == null;
  const missing =
    Math.max(sideCount - preferredIds.length, 0) + (needsCenter ? 1 : 0);
  const trendingQuery = useTrendingGames(TRENDING_REQUEST, {
    enabled: missing > 0,
  });
  const trendingIds =
    missing > 0
      ? (trendingQuery.data?.items ?? [])
          .map((item) => item.sourceId)
          .filter((id): id is number => typeof id === "number")
      : [];

  const pool = uniqueIds([...preferredIds, ...trendingIds]).filter(
    (id) => id !== centerGameId,
  );
  const resolvedCenterId = needsCenter ? pool.shift() : centerGameId;
  const sideIds = pool.slice(0, sideCount);
  const gameIds = uniqueIds([resolvedCenterId, ...sideIds]);

  const gamesQuery = useGames({
    gameIds: gameIds.length > 0 ? gameIds : undefined,
    relations: { cover: true },
  });
  const gamesById = new Map<number, Game>(
    (gamesQuery.data ?? []).map((game) => [game.id, game]),
  );

  return {
    centerGame:
      resolvedCenterId != null ? gamesById.get(resolvedCenterId) : undefined,
    sideGames: sideIds.map((id) => gamesById.get(id)),
  };
}
