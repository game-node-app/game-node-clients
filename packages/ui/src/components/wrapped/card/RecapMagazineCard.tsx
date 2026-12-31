import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { RecapArt } from "#@/components/wrapped/card/RecapArt";
import { RecapCover } from "#@/components/wrapped/card/RecapCover";
import {
  at,
  displayStyle,
  fitFontSize,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import {
  formatRecapTrend,
  getRecapCardData,
} from "#@/components/wrapped/card/useRecapCardData";
import {
  formatRecapPlaytime,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import { useTranslation } from "@repo/locales";

/**
 * Magazine (Story): the art as a full-page cover under a giant masthead, with
 * the period's figures set as cover lines.
 */
export function RecapMagazineCard(props: RecapCardProps) {
  const { periodText, username, figures, media } = props;
  const { t } = useTranslation();
  const { ranked, top, accent, art, extra, hours, genre, change } =
    getRecapCardData(props, "magazine");
  const cream = RECAP_COLORS.cream;
  const ink = RECAP_COLORS.ink;
  const masthead = t("mobile.wrapped.card.wrapped").toUpperCase();
  const shadow = `0 4px 24px ${ink}CC`;

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : RECAP_COLORS.ground,
        color: cream,
      }}
    >
      <RecapArt
        template={"magazine"}
        media={media}
        art={art}
        scrim={`linear-gradient(to bottom, ${ink}99 0%, ${ink}00 30%, ${ink}00 45%, ${ink}F2 88%)`}
      />

      <div
        style={{
          ...at(40, 60, 1000),
          ...displayStyle(fitFontSize(masthead, 1000, 260), cream),
          textAlign: "center",
          whiteSpace: "nowrap",
          textShadow: shadow,
        }}
      >
        {masthead}
      </div>
      <div style={at(50, 310)}>
        <GameNodeLogo style={{ width: 170 }} />
      </div>
      <div
        className={"flex items-center justify-end"}
        style={{
          ...at(260, 320, 770),
          ...monoStyle(28, cream),
          gap: 24,
          textShadow: shadow,
        }}
      >
        <span className={"truncate"} style={{ fontSize: 46 }}>
          {periodText}
        </span>
      </div>

      <div
        className={"flex flex-col items-end"}
        style={{ ...at(420, 440, 610), gap: 20 }}
      >
        {ranked.slice(1, 5).map(({ game, seconds }, index) => (
          <div
            key={game?.id ?? index}
            className={"flex items-center justify-end"}
            style={{ gap: 20, textShadow: shadow }}
          >
            <div className={"min-w-0"} style={{ textAlign: "right" }}>
              <div className={"truncate"} style={displayStyle(34, cream, 700)}>
                {game?.name ?? "-"}
              </div>
              <div style={{ ...monoStyle(22, accent), marginTop: 8 }}>
                {formatRecapPlaytime(seconds, props.custom)}
              </div>
            </div>
            <RecapCover game={game} width={90} height={120} radius={12} />
          </div>
        ))}
      </div>

      {/* Stacked from the bottom, so a one-line game name leaves no hole above the facts. */}
      <div
        className={"flex flex-col"}
        style={{ position: "absolute", left: 60, bottom: 128, width: 960 }}
      >
        <div
          style={{
            ...displayStyle(fitFontSize(hours, 900, 300), accent),
            lineHeight: 1,
            marginLeft: -12,
            letterSpacing: "-0.05em",
            whiteSpace: "nowrap",
            textShadow: shadow,
          }}
        >
          {hours}
        </div>
        <div
          style={{
            ...monoStyle(32, cream),
            textShadow: shadow,
          }}
        >
          {t(getRecapPlayedKey(props.custom), { count: figures.games })}
          {change != null && ` · ${formatRecapTrend(change)}`}
        </div>

        <div
          style={{
            marginTop: 44,
            background: accent,
            color: ink,
            padding: "10px 20px",
            width: "fit-content",
            ...monoStyle(26, ink),
          }}
        >
          {t("mobile.wrapped.card.topGame")}
        </div>
        <div
          className={"line-clamp-2"}
          style={{
            marginTop: 28,
            // A block that keeps its own height inside the column.
            flexShrink: 0,
            ...displayStyle(96, cream),
            lineHeight: 1,
            textShadow: shadow,
          }}
        >
          {top?.game?.name ?? "-"}
        </div>

        <div
          className={"flex"}
          style={{ marginTop: 56, gap: 48, textShadow: shadow }}
        >
          <div className={"min-w-0"}>
            <div style={monoStyle(20, cream, false)}>
              {t("mobile.wrapped.card.topGenre")}
            </div>
            <div className={"truncate"} style={displayStyle(40, cream)}>
              {genre}
            </div>
          </div>
          {extra && (
            <div className={"shrink-0"}>
              <div style={monoStyle(20, cream, false)}>{t(extra.labelKey)}</div>
              <div style={displayStyle(40, cream)}>{extra.value}</div>
            </div>
          )}
        </div>
      </div>

      <div
        className={"truncate"}
        style={{ ...at(60, 1846, 960), ...monoStyle(22, cream, false) }}
      >
        {username
          ? `${t("mobile.wrapped.card.madeOn")} · @${username}`
          : t("mobile.wrapped.card.madeOn")}
      </div>
    </div>
  );
}
