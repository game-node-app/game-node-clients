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

const COVER_WIDTH = 304;
const COVER_HEIGHT = 420;
const COVER_GAP = 24;
const COVER_RADIUS = 28;
const COVERS_TOP = 900;
const CONTENT_LEFT = 60;
const CONTENT_WIDTH = 960;
const STATS_TOP = 1660;
const STATS_HEIGHT = 216;

/** The period's facts as one two-column table. */
function Facts({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div
      className={"grid grid-cols-2 overflow-hidden"}
      style={{
        ...at(CONTENT_LEFT, STATS_TOP, CONTENT_WIDTH, STATS_HEIGHT),
        boxSizing: "border-box",
        borderRadius: 28,
        background: `${RECAP_COLORS.panel}EB`,
        border: `2px solid ${RECAP_COLORS.cream}14`,
      }}
    >
      {items.map((item, index) => (
        <div
          key={item.label}
          className={"flex min-w-0 flex-col justify-center"}
          style={{
            padding: "0 36px",
            // An odd last fact takes the whole row.
            gridColumn:
              index === items.length - 1 && index % 2 === 0
                ? "span 2"
                : undefined,
            borderTop:
              index > 1 ? `2px solid ${RECAP_COLORS.cream}14` : undefined,
            borderLeft:
              index % 2 === 1 ? `2px solid ${RECAP_COLORS.cream}14` : undefined,
          }}
        >
          <div className={"truncate"} style={monoStyle(20)}>
            {item.label}
          </div>
          <div
            className={"truncate"}
            style={{
              ...displayStyle(40, RECAP_COLORS.cream),
              lineHeight: 1.2,
              marginTop: 4,
            }}
          >
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Dash (Story, 1080x1920): the hours figure over the blurred art of a top
 * game, the three most played games as covers, ranks 4 and 5 as rows and a
 * table of the period's facts.
 */
export function RecapDashCard({
  periodText,
  summary,
  figures,
  games,
  custom,
  media,
}: RecapCardProps) {
  const { t } = useTranslation();
  const ranked = getRankedGames(summary, games).slice(0, 5);
  const podium = ranked.slice(0, 3);
  const rows = ranked.slice(3, 5);
  const accent = getRecapAccent(custom);
  const backdropGame = pickBackdropGame(ranked, custom);
  const backdropImage = pickBackdropImage(backdropGame, custom);
  const backdropBlur = getBackdropBlur(RECAP_BACKDROP_BLUR.dash, custom);
  const extra = getRecapExtraStat(summary, custom);
  const change = custom?.showComparison ? figures.changePercent : null;

  const hoursText = getRecapHero(
    formatHours(figures.hours),
    figures.games,
    custom,
  );
  const hoursSize = Math.max(160, fitFontSize(hoursText, 960, 400));

  const tiles = [
    {
      value: `${figures.games}`,
      label: t("mobile.wrapped.card.gamesPlayed"),
    },
    {
      value: summary.topGenre?.name ?? "-",
      label: t("mobile.wrapped.card.topGenre"),
    },
    {
      value: getPlatformShortName(summary.topPlatform?.name) ?? "-",
      label: t("mobile.wrapped.card.topPlatform"),
    },
  ];
  // The hero already is the games count.
  if (custom?.hideHours) tiles.shift();
  if (Number(extra.value) > 0) {
    tiles.push({
      value: extra.value,
      label: t(extra.labelKey),
    });
  }

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : RECAP_COLORS.ground,
        color: RECAP_COLORS.cream,
      }}
    >
      {hasRecapMedia(media) ? (
        <RecapMediaLayer media={media} template={"dash"} />
      ) : (
        <>
          <div style={at(-120, -120, 1320, 1300)}>
            <RecapBackdrop
              game={backdropGame}
              imageUrl={backdropImage}
              style={{
                opacity: getBackdropOpacity(
                  RECAP_BACKDROP_OPACITY.dash,
                  custom,
                ),
                filter: `blur(${backdropBlur}px)`,
              }}
            />
          </div>
          <div
            style={{
              ...at(0, 0, 1080, 1250),
              background:
                "linear-gradient(to bottom, rgba(15,14,13,0.1) 0%, rgba(15,14,13,0.45) 50%, rgba(15,14,13,1) 100%)",
            }}
          />
        </>
      )}

      <div style={at(60, 110)}>
        <GameNodeLogo style={{ width: 150 }} />
      </div>
      <div
        className={"flex items-center"}
        style={{
          position: "absolute",
          top: 104,
          right: 60,
          boxSizing: "content-box",
          padding: "12px 22px",
          border: "2px solid rgba(244, 239, 232, 0.2)",
          borderRadius: 999,
          background: "rgba(15, 14, 13, 0.6)",
        }}
      >
        <span
          style={{
            ...monoStyle(26, RECAP_COLORS.cream),
            whiteSpace: "nowrap",
          }}
        >
          {periodText}
        </span>
      </div>

      <div
        style={{
          ...at(56, 214),
          ...displayStyle(88, "rgba(244, 239, 232, 0.7)"),
          letterSpacing: "-0.03em",
          whiteSpace: "nowrap",
        }}
      >
        {t("mobile.wrapped.card.youPlayed")}
      </div>
      <div
        style={{
          ...at(48, 298 + (400 - hoursSize) * 0.46),
          ...displayStyle(hoursSize, accent),
          letterSpacing: "-0.04em",
          whiteSpace: "nowrap",
        }}
      >
        {hoursText}
      </div>
      <div
        style={{
          ...at(56, 660),
          ...displayStyle(88, RECAP_COLORS.cream),
          whiteSpace: "nowrap",
        }}
      >
        {custom?.hideHours
          ? t("mobile.wrapped.card.gamesUnit", { count: figures.games })
          : t("mobile.wrapped.card.hoursUnit")}
      </div>
      {change != null && (
        <div
          className={"flex items-center"}
          style={at(310, 660, undefined, 81)}
        >
          <RecapChange percent={change} size={28} />
        </div>
      )}

      <div style={{ ...at(CONTENT_LEFT, 852), ...monoStyle(26) }}>
        {t("mobile.wrapped.card.topGames")}
      </div>
      {podium.map(({ game, seconds }, index) => {
        const x = CONTENT_LEFT + index * (COVER_WIDTH + COVER_GAP);

        return (
          <div key={game?.id ?? index}>
            <RecapCover
              game={game}
              width={COVER_WIDTH}
              height={COVER_HEIGHT}
              radius={COVER_RADIUS}
              style={{
                position: "absolute",
                left: x,
                top: COVERS_TOP,
                boxShadow: "0 24px 48px rgba(0, 0, 0, 0.6)",
              }}
            />
            <div
              style={{
                ...at(x, COVERS_TOP + 180, COVER_WIDTH, 240),
                borderRadius: COVER_RADIUS,
                background:
                  "linear-gradient(to bottom, rgba(11,10,9,0) 0%, rgba(11,10,9,0.78) 100%)",
              }}
            />
            <div
              style={{
                ...at(x + 10, 1186),
                ...displayStyle(150, RECAP_COLORS.cream),
                letterSpacing: "-0.04em",
                textShadow: "0 4px 16px rgba(0, 0, 0, 0.6)",
              }}
            >
              {index + 1}
            </div>
            <div
              className={"truncate"}
              style={{
                ...at(x, 1340, COVER_WIDTH),
                ...displayStyle(34, RECAP_COLORS.cream, 600),
                letterSpacing: "-0.01em",
                lineHeight: 1.1,
              }}
            >
              {game?.name ?? "-"}
            </div>
            <div style={{ ...at(x, 1386), ...monoStyle(24) }}>
              {formatRecapPlaytime(seconds, custom)}
            </div>
          </div>
        );
      })}

      {rows.map(({ game, seconds }, index) => (
        <div
          key={game?.id ?? index}
          className={"flex items-center"}
          style={{
            ...at(CONTENT_LEFT, 1462 + index * 94, CONTENT_WIDTH, 74),
            gap: 24,
          }}
        >
          <span
            className={"shrink-0"}
            style={{
              ...displayStyle(44, RECAP_COLORS.dim),
              width: 44,
            }}
          >
            {index + 4}
          </span>
          <RecapCover game={game} width={56} height={74} radius={10} />
          <div
            className={"min-w-0 flex-1 truncate"}
            style={{
              ...displayStyle(38, RECAP_COLORS.cream, 600),
              letterSpacing: "-0.01em",
              lineHeight: 1.1,
            }}
          >
            {game?.name ?? "-"}
          </div>
          <div
            className={"shrink-0"}
            style={{ ...monoStyle(26), whiteSpace: "nowrap" }}
          >
            {formatRecapPlaytime(seconds, custom)}
          </div>
        </div>
      ))}

      <Facts items={tiles} />
    </div>
  );
}
