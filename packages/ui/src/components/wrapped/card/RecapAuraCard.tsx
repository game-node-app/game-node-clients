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
import { getPlatformShortName } from "#@/components/wrapped/util/recapPlatform";
import {
  formatRecapPlaytime,
  getRecapHero,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import { useTranslation } from "@repo/locales";

const COVER_WIDTH = 230;
const COVER_PITCH = 240;

/**
 * Tilt and vertical offset per cover, so the row feels hand-placed. Each count
 * has its own set: the four-cover composition is the reference, fewer covers
 * keep the same stagger instead of leaving the row left-heavy.
 */
const COVER_LAYOUTS = [
  [],
  [{ tilt: -3, top: 262 }],
  [
    { tilt: -5, top: 270 },
    { tilt: 4, top: 244 },
  ],
  [
    { tilt: -6, top: 270 },
    { tilt: 3, top: 240 },
    { tilt: -3, top: 274 },
  ],
  [
    { tilt: -6, top: 270 },
    { tilt: 3, top: 240 },
    { tilt: -2, top: 280 },
    { tilt: 5, top: 250 },
  ],
] as const;

/**
 * Position of each cover in the row. The row is centred on the same axis as
 * the four-cover row (x = 60 for four), so 1 to 3 games stay balanced.
 */
export function getAuraCoverLayout(
  count: number,
): { left: number; top: number; tilt: number }[] {
  const size = Math.min(Math.max(count, 0), 4);
  const left = 60 + ((4 - size) * COVER_PITCH) / 2;
  return COVER_LAYOUTS[size]!.map(({ tilt, top }, index) => ({
    left: left + index * COVER_PITCH,
    top,
    tilt,
  }));
}

/** `#RRGGBB` plus an alpha, as a CSS color. Falls back to the input. */
function withAlpha(hex: string, alpha: number): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match) return hex;
  const value = parseInt(match[1]!, 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

/** A ranked game of the panel: its position, name and playtime. */
function GameRow({
  rank,
  label,
  name,
  time,
  accent,
}: {
  rank: number;
  label: string;
  name: string;
  time: string | undefined;
  accent: string;
}) {
  return (
    <div
      className={"flex items-center"}
      style={{
        height: 164,
        gap: 32,
        borderBottom: `2px solid ${RECAP_COLORS.cream}1F`,
      }}
    >
      <div style={{ ...displayStyle(96, accent), width: 70 }}>{rank}</div>
      <div className={"min-w-0 flex-1"}>
        <div className={"truncate"} style={monoStyle(22)}>
          {label}
        </div>
        <div
          className={"truncate"}
          style={{
            ...displayStyle(48, RECAP_COLORS.cream),
            lineHeight: 1.2,
            marginTop: 8,
          }}
        >
          {name}
        </div>
      </div>
      {time && (
        <div className={"shrink-0"} style={monoStyle(30, RECAP_COLORS.cream)}>
          {time}
        </div>
      )}
    </div>
  );
}

const HOURS_TOP = 710;

/**
 * Aura (Story, 1080x1920): a warm brand-colored glow on the dark ground behind
 * a tilted row of the top four covers, the hours as a huge accent figure and
 * a panel with the two top games,
 * the genre and one more fact.
 */
export function RecapAuraCard({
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
  const covers = ranked.slice(0, 4);
  const coverLayout = getAuraCoverLayout(covers.length);
  const accent = getRecapAccent(custom);
  const backdropGame = pickBackdropGame(ranked, custom);
  const backdropImage = pickBackdropImage(backdropGame, custom);
  const backdropBlur = getBackdropBlur(RECAP_BACKDROP_BLUR.aura, custom);
  const extra = getRecapExtraStat(summary, custom);
  const showChange = !!custom?.showComparison && figures.changePercent != null;
  const hoursText = getRecapHero(
    `${formatHours(figures.hours)}h`,
    figures.games,
    custom,
  );
  const hoursSize = fitFontSize(hoursText, 960, 380);
  // Follows the figure's size, so a long total (set smaller) does not leave a hole under it.
  const playedTop = HOURS_TOP + Math.round(hoursSize * 0.84) + 30;

  const facts = [
    {
      label: t("mobile.wrapped.card.topGenre"),
      value: summary.topGenre?.name || "-",
    },
    Number(extra.value) > 0
      ? { label: t(extra.labelKey), value: extra.value }
      : {
          label: t("mobile.wrapped.card.topPlatform"),
          value: getPlatformShortName(summary.topPlatform?.name) ?? "-",
        },
  ];

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : RECAP_COLORS.ground,
        color: RECAP_COLORS.cream,
      }}
    >
      {hasRecapMedia(media) ? (
        <RecapMediaLayer media={media} template={"aura"} />
      ) : (
        <>
          <div
            style={{
              ...at(-60, -60, 1200, 2040),
              filter: `blur(${backdropBlur}px)`,
              opacity: getBackdropOpacity(RECAP_BACKDROP_OPACITY.aura, custom),
            }}
          >
            <RecapBackdrop game={backdropGame} imageUrl={backdropImage} />
          </div>
          <div
            className={"absolute inset-0"}
            style={{
              background: [
                `radial-gradient(circle 820px at 100px 260px, ${withAlpha(accent, 0.75)}, ${withAlpha(accent, 0)} 72%)`,
                `radial-gradient(circle 700px at 1000px 1500px, ${withAlpha(accent, 0.3)}, ${withAlpha(accent, 0)} 72%)`,
                `linear-gradient(to bottom, ${withAlpha(RECAP_COLORS.ground, 0.6)}, ${withAlpha(RECAP_COLORS.ground, 0.82)})`,
              ].join(", "),
            }}
          />
        </>
      )}

      <div style={at(60, 100)}>
        <GameNodeLogo style={{ width: 200 }} />
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(560, 124, 460),
          ...monoStyle(30, RECAP_COLORS.cream),
          textAlign: "right",
        }}
      >
        {periodText}
      </div>

      {covers.map(({ game }, index) => (
        <div
          key={game?.id ?? index}
          style={{
            ...at(
              coverLayout[index]!.left,
              coverLayout[index]!.top,
              COVER_WIDTH,
              306,
            ),
            transform: `rotate(${coverLayout[index]!.tilt}deg)`,
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.5)",
            border: `3px solid ${RECAP_COLORS.cream}33`,
            borderRadius: 30,
          }}
        >
          <RecapCover
            game={game}
            width={COVER_WIDTH}
            height={306}
            radius={30}
          />
        </div>
      ))}

      <div
        style={{
          ...at(56, HOURS_TOP, 980),
          ...displayStyle(hoursSize, accent, 800),
          letterSpacing: "-0.045em",
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {hoursText}
      </div>
      <div
        style={{
          ...at(64, playedTop, 940),
          ...displayStyle(66, RECAP_COLORS.cream, 700),
          letterSpacing: "-0.02em",
          lineHeight: 1.1,
          textWrap: "balance",
        }}
      >
        {t(getRecapPlayedKey(custom), { count: figures.games })}
      </div>
      {showChange && (
        <RecapChange
          percent={figures.changePercent}
          size={24}
          style={{ ...at(64, playedTop + 170), width: "fit-content" }}
        />
      )}

      {/* One panel, so the two games and the two facts read as a table. */}
      <div
        style={{
          ...at(60, 1290, 960),
          boxSizing: "border-box",
          padding: "0 44px",
          borderRadius: 44,
          background: `${RECAP_COLORS.panel}E6`,
          border: `2px solid ${RECAP_COLORS.cream}1A`,
        }}
      >
        <GameRow
          rank={1}
          label={t("mobile.wrapped.card.topGame")}
          name={ranked[0]?.game?.name ?? "-"}
          time={
            ranked[0]
              ? formatRecapPlaytime(ranked[0].seconds, custom)
              : undefined
          }
          accent={accent}
        />
        <GameRow
          rank={2}
          label={t("mobile.wrapped.card.secondGame")}
          name={ranked[1]?.game?.name ?? "-"}
          time={
            ranked[1]
              ? formatRecapPlaytime(ranked[1].seconds, custom)
              : undefined
          }
          accent={accent}
        />
        <div className={"flex"} style={{ height: 160 }}>
          {facts.map((fact, index) => (
            <div
              key={fact.label}
              className={"flex min-w-0 flex-1 flex-col justify-center"}
              style={
                index > 0
                  ? {
                      paddingLeft: 40,
                      borderLeft: `2px solid ${RECAP_COLORS.cream}1F`,
                    }
                  : { paddingRight: 40 }
              }
            >
              <div className={"truncate"} style={monoStyle(22, accent)}>
                {fact.label}
              </div>
              <div
                className={"truncate"}
                style={{
                  ...displayStyle(46, RECAP_COLORS.cream),
                  lineHeight: 1.2,
                  marginTop: 8,
                }}
              >
                {fact.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        className={"truncate"}
        style={{
          ...at(60, 1836, 960),
          ...monoStyle(24, RECAP_COLORS.dim),
        }}
      >
        {username
          ? `${t("mobile.wrapped.card.madeOn")} · @${username}`
          : t("mobile.wrapped.card.madeOn")}
      </div>
    </div>
  );
}
