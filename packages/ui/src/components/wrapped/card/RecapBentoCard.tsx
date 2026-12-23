import { getPlatformShortName } from "#@/components/wrapped/util/recapPlatform";
import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { RecapChange } from "#@/components/wrapped/card/RecapChange";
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
  fitFontSize,
  formatHours,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import {
  getRankedGames,
  type RecapCardProps,
} from "#@/components/wrapped/card/recapCardTypes";
import {
  getBackdropBlur,
  getBackdropOpacity,
  RECAP_BACKDROP_BLUR,
  RECAP_BACKDROP_OPACITY,
  getRecapAccent,
  getRecapExtraStat,
  pickBackdropGame,
} from "#@/components/wrapped/card/recapCustomization";
import { pickBackdropImage } from "#@/components/wrapped/card/recapBackdropImages";
import {
  formatRecapPlaytime,
  getRecapHero,
} from "#@/components/wrapped/card/recapHours";
import { useTranslation } from "@repo/locales";
import type { CSSProperties, PropsWithChildren } from "react";

/** Default art opacity of the top game tile (the Figma blurred layer). */
/** Gap between the tiles of the bento grid. */
const GRID_X = 48;
const GRID_WIDTH = 984;

function Tile({
  x,
  y,
  w,
  h,
  children,
  style,
}: PropsWithChildren<{
  x: number;
  y: number;
  w: number;
  h: number;
  style?: CSSProperties;
}>) {
  return (
    <div
      className={"overflow-hidden"}
      style={{
        ...at(x, y, w, h),
        borderRadius: 40,
        background: RECAP_COLORS.panel,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** One half of the headline tile: label on top, big figure under it. */
function Headline({
  x,
  label,
  value,
  color,
  caption,
}: {
  x: number;
  label: string;
  value: string;
  color: string;
  caption?: string;
}) {
  return (
    <>
      <div style={{ ...at(x, 34), ...monoStyle(24) }}>{label}</div>
      <div
        style={{
          ...at(x - 4, 82, 420),
          ...displayStyle(fitFontSize(value, 420, 140), color),
          letterSpacing: "-0.04em",
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </div>
      {caption && (
        <div
          className={"truncate"}
          style={{ ...at(x, 218, 420), ...monoStyle(18) }}
        >
          {caption}
        </div>
      )}
    </>
  );
}

/**
 * Bento (Story, 1080x1920): the top game on a tile over its blurred art,
 * the hours and games figures, the next four games and genre/platform.
 */
export function RecapBentoCard({
  username,
  periodText,
  summary,
  figures,
  games,
  custom,
  media,
}: RecapCardProps) {
  const { t } = useTranslation();
  const ranked = getRankedGames(summary, games);
  const [top] = ranked;
  const nextUp = ranked.slice(1, 5);
  const accent = getRecapAccent(custom);
  const backdropGame = pickBackdropGame(ranked, custom);
  const backdropImage = pickBackdropImage(backdropGame, custom);
  const backdropBlur = getBackdropBlur(RECAP_BACKDROP_BLUR.bento, custom);
  const extra = getRecapExtraStat(summary, custom);
  const showChange = !!custom?.showComparison && figures.changePercent != null;
  const topName = top?.game?.name ?? "-";
  const hoursText = getRecapHero(
    `${formatHours(figures.hours)}h`,
    figures.games,
    custom,
  );
  const gamesText = `${figures.games}`;

  const facts = [
    {
      key: "genre",
      label: t("mobile.wrapped.card.topGenre"),
      value: summary.topGenre?.name || "-",
    },
    {
      key: "platform",
      label: t("mobile.wrapped.card.topPlatform"),
      value: getPlatformShortName(summary.topPlatform?.name) ?? "-",
    },
    ...(Number(extra.value) > 0
      ? [{ key: "extra", label: t(extra.labelKey), value: extra.value }]
      : []),
  ];
  // The facts share what is left above the signature.
  const factHeight = 225 / facts.length;

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : RECAP_COLORS.ground,
        color: RECAP_COLORS.cream,
      }}
    >
      <div style={at(GRID_X, 64)}>
        <GameNodeLogo style={{ width: 140 }} />
      </div>
      <div
        className={"flex items-center"}
        style={{
          position: "absolute",
          right: GRID_X,
          top: 63,
          height: 61,
          boxSizing: "border-box",
          padding: "0 22px",
          borderRadius: 999,
          background: `${RECAP_COLORS.panel}E6`,
          border: `2px solid ${RECAP_COLORS.cream}33`,
        }}
      >
        <span
          style={{ ...monoStyle(26, RECAP_COLORS.cream), whiteSpace: "nowrap" }}
        >
          {periodText}
        </span>
      </div>

      <Tile
        x={48}
        y={155}
        w={984}
        h={620}
        style={media?.video ? { background: "transparent" } : undefined}
      >
        {hasRecapMedia(media) ? (
          <RecapMediaLayer media={media} template={"bento"} fill />
        ) : (
          <>
            <RecapBackdrop
              game={backdropGame}
              imageUrl={backdropImage}
              style={{
                inset: -60,
                width: 1104,
                height: 740,
                opacity: getBackdropOpacity(
                  RECAP_BACKDROP_OPACITY.bento,
                  custom,
                ),
                filter: `blur(${backdropBlur}px)`,
              }}
            />
            <div
              className={"absolute inset-0"}
              style={{
                background: `linear-gradient(to right, ${RECAP_COLORS.ground}D1 0%, ${RECAP_COLORS.ground}73 60%, ${RECAP_COLORS.ground}40 100%)`,
              }}
            />
          </>
        )}
        <div style={{ ...at(44, 44), ...monoStyle(26, RECAP_COLORS.cream) }}>
          {t("mobile.wrapped.card.topGame")}
        </div>
        <div
          className={"flex flex-col justify-end"}
          style={{ ...at(40, 262, 500, 228) }}
        >
          <div
            className={"line-clamp-2"}
            style={{
              ...displayStyle(
                Math.min(
                  124,
                  Math.max(60, Math.round(1500 / Math.max(topName.length, 1))),
                ),
                RECAP_COLORS.cream,
              ),
              letterSpacing: "-0.03em",
              overflowWrap: "anywhere",
            }}
          >
            {topName}
          </div>
        </div>
        <div
          className={"truncate"}
          style={{
            ...at(44, 520, 500),
            ...displayStyle(64, accent),
            letterSpacing: "-0.02em",
          }}
        >
          {top ? formatRecapPlaytime(top.seconds, custom) : "-"}
        </div>
        <div style={at(580, 56, 340, 454)}>
          <RecapCover
            game={top?.game}
            width={340}
            height={454}
            radius={26}
            style={{ boxShadow: "0 24px 48px rgba(0, 0, 0, 0.6)" }}
          />
        </div>
        <div
          className={"absolute inset-0 pointer-events-none"}
          style={{
            borderRadius: 40,
            border: `2px solid ${RECAP_COLORS.cream}1A`,
          }}
        />
      </Tile>

      {/* Same surface and label position as the other tiles of the grid. */}
      <Tile x={GRID_X} y={799} w={GRID_WIDTH} h={250}>
        {!custom?.hideHours && (
          <>
            <Headline
              x={36}
              label={t("mobile.wrapped.card.hoursPlayed")}
              value={hoursText}
              color={accent}
            />
            {showChange && (
              <div style={{ position: "absolute", right: 520, top: 26 }}>
                <RecapChange percent={figures.changePercent} size={22} />
              </div>
            )}
            <div
              style={{
                ...at(GRID_WIDTH / 2, 36, 2, 178),
                background: `${RECAP_COLORS.cream}1F`,
              }}
            />
          </>
        )}
        <Headline
          x={custom?.hideHours ? 36 : GRID_WIDTH / 2 + 40}
          label={t("mobile.wrapped.card.gamesPlayed")}
          value={gamesText}
          color={RECAP_COLORS.cream}
          caption={username}
        />
      </Tile>

      {nextUp.length > 0 && (
        <Tile x={48} y={1073} w={984} h={480}>
          <div style={{ ...at(36, 34), ...monoStyle(24) }}>
            {t("mobile.wrapped.card.nextUp")}
          </div>
          {nextUp.map(({ game, seconds }, index) => {
            const x = 36 + index * 233;

            return (
              <div key={game?.id ?? index}>
                <div style={at(x, 84, 213, 284)}>
                  <RecapCover
                    game={game}
                    width={213}
                    height={284}
                    radius={20}
                    style={{ boxShadow: "0 12px 24px rgba(0, 0, 0, 0.45)" }}
                  />
                </div>
                <div
                  style={{
                    ...at(x, 384),
                    ...displayStyle(28, accent),
                    letterSpacing: "-0.02em",
                    lineHeight: 1.1,
                  }}
                >
                  {index + 2}
                </div>
                <div
                  className={"truncate"}
                  style={{
                    ...at(x + 32, 384, 181),
                    ...displayStyle(28, RECAP_COLORS.cream, 600),
                    letterSpacing: "-0.01em",
                    lineHeight: 1.1,
                  }}
                >
                  {game?.name ?? "-"}
                </div>
                <div style={{ ...at(x + 32, 424, 181), ...monoStyle(20) }}>
                  {formatRecapPlaytime(seconds, custom)}
                </div>
              </div>
            );
          })}
        </Tile>
      )}

      {/* One list, so no value is squeezed into a narrow tile. */}
      <Tile x={GRID_X} y={1577} w={GRID_WIDTH} h={225}>
        {facts.map(({ key, label, value }, index) => (
          <div
            key={key}
            className={"flex items-center justify-between"}
            style={{
              height: factHeight,
              margin: "0 36px",
              gap: 32,
              borderTop:
                index > 0 ? `2px solid ${RECAP_COLORS.cream}1A` : undefined,
            }}
          >
            <span className={"shrink-0"} style={monoStyle(24)}>
              {label}
            </span>
            <span
              className={"truncate min-w-0"}
              style={{
                ...displayStyle(42, RECAP_COLORS.cream),
                lineHeight: 1.2,
              }}
            >
              {value}
            </span>
          </div>
        ))}
      </Tile>

      <div style={{ ...at(48, 1830), ...monoStyle(22, RECAP_COLORS.dim) }}>
        {t("mobile.wrapped.card.madeOn")}
      </div>
    </div>
  );
}
