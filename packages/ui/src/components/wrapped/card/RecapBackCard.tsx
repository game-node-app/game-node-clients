import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import {
  hasRecapMedia,
  RecapMediaLayer,
} from "#@/components/wrapped/card/RecapMediaLayer";
import {
  RecapBackdrop,
  RecapCover,
} from "#@/components/wrapped/card/RecapCover";
import {
  at,
  displayStyle,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import {
  formatRecapPlaytime,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import type { RecapMediaTemplate } from "#@/components/wrapped/card/recapMedia";
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import { useTranslation } from "@repo/locales";

/**
 * Grid of each format, all holding twelve covers: three per row on Story, four
 * on Post and six on the wider Feed. Story covers are cropped a little so the grid spans the
 * same margins as the header.
 */
const LAYOUTS = {
  story: {
    x: 60,
    y: 290,
    width: 304,
    height: 369,
    gap: 24,
    columns: 3,
    rows: 4,
  },
  feed: {
    x: 56,
    y: 212,
    width: 231,
    height: 308,
    gap: 20,
    columns: 6,
    rows: 2,
  },
  post: {
    x: 56,
    y: 236,
    width: 257,
    height: 336,
    gap: 20,
    columns: 4,
    rows: 3,
  },
} as const;

/** Where the header and footer of each back side sit. */
const HEADERS = {
  story: {
    width: 960,
    logoY: 80,
    periodY: 104,
    titleY: 196,
    titleSize: 56,
    countSize: 40,
    footerY: 1868,
  },
  feed: {
    width: 1488,
    logoY: 48,
    periodY: 72,
    titleY: 130,
    titleSize: 44,
    countSize: 34,
    footerY: 862,
  },
  post: {
    width: 1088,
    logoY: 56,
    periodY: 80,
    titleY: 148,
    titleSize: 52,
    countSize: 38,
    footerY: 1314,
  },
} as const;

/** Most played games the front of `template` shows. */
function getFrontCount(template: RecapMediaTemplate): number {
  if (template === "podiumWide") return 3;
  if (template === "aura") return 4;
  return 5;
}

/**
 * The games of the back side: those played in the period that the front leaves
 * out, keeping the order of `playedIds`.
 */
export function getRecapBackGameIds(
  playedIds: number[],
  summary: RecapCardProps["summary"],
  template: RecapMediaTemplate,
  format: RecapCardProps["format"],
): number[] {
  const front = new Set(
    summary.topGames.slice(0, getFrontCount(template)).map((top) => top.gameId),
  );
  return playedIds
    .filter((id) => !front.has(id))
    .slice(0, LAYOUTS[format].columns * LAYOUTS[format].rows);
}

/**
 * Back side of the card: the covers of the period's games that are not on the
 * front.
 */
export function RecapBackCard({
  template,
  gameIds,
  ...props
}: RecapCardProps & { template: RecapMediaTemplate; gameIds: number[] }) {
  const { format, summary, figures, games, periodText, custom, media } = props;
  const { t } = useTranslation();
  const { art, accent } = getRecapCardData(props, template);
  const layout = LAYOUTS[format];
  const header = HEADERS[format];

  const cell = (index: number) =>
    at(
      layout.x + (index % layout.columns) * (layout.width + layout.gap),
      layout.y +
        Math.floor(index / layout.columns) * (layout.height + layout.gap),
      layout.width,
      layout.height,
    );

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{ background: RECAP_COLORS.ground, color: RECAP_COLORS.cream }}
    >
      {hasRecapMedia(media) && media?.photoSrc ? (
        <RecapMediaLayer media={media} template={template} />
      ) : (
        <div
          className={"absolute inset-0"}
          style={{ opacity: art.opacity, filter: `blur(${art.blur}px)` }}
        >
          <RecapBackdrop game={art.game} imageUrl={art.imageUrl} />
        </div>
      )}
      <div
        className={"absolute inset-0"}
        style={{
          background: `linear-gradient(to bottom, ${RECAP_COLORS.ground}B3 0%, ${RECAP_COLORS.ground}E6 40%, ${RECAP_COLORS.ground}F2 100%)`,
        }}
      />

      <div style={at(layout.x, header.logoY)}>
        <GameNodeLogo style={{ width: 150 }} />
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(layout.x + header.width - 760, header.periodY, 760),
          ...monoStyle(26, RECAP_COLORS.cream),
          textAlign: "right",
        }}
      >
        {periodText}
      </div>
      <div
        className={"flex items-baseline justify-between gap-6"}
        style={at(layout.x, header.titleY, header.width)}
      >
        <span
          style={{
            ...displayStyle(header.titleSize, RECAP_COLORS.cream),
            lineHeight: 1.1,
          }}
        >
          {t("mobile.wrapped.card.backTitle")}
        </span>
        <span
          style={{
            ...displayStyle(header.countSize, accent, 700),
            lineHeight: 1.1,
          }}
        >
          {t(getRecapPlayedKey(custom), { count: figures.games })}
        </span>
      </div>
      <div
        style={{
          ...at(layout.x, header.footerY),
          ...monoStyle(18, RECAP_COLORS.dim),
        }}
      >
        {t("mobile.wrapped.card.madeOn")}
      </div>

      {gameIds.map((gameId, index) => {
        // Missing on older servers, whose covers then go without the time.
        const played = summary.playedGames?.find(
          (item) => item.gameId === gameId,
        );
        return (
          <div
            key={gameId}
            className={"overflow-hidden"}
            style={{ ...cell(index), borderRadius: 20 }}
          >
            <RecapCover
              game={games.find((game) => game.id === gameId)}
              width={layout.width}
              height={layout.height}
              radius={0}
            />
            {played && !custom?.hideHours && (
              <div
                style={{
                  ...monoStyle(22, RECAP_COLORS.cream),
                  position: "absolute",
                  left: 12,
                  bottom: 12,
                  padding: "4px 12px",
                  borderRadius: 10,
                  background: `${RECAP_COLORS.ground}D1`,
                }}
              >
                {formatRecapPlaytime(played.totalPlaytimeSeconds, custom)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
