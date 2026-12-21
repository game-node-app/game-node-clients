import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { RecapArt } from "#@/components/wrapped/card/RecapArt";
import { RecapCover } from "#@/components/wrapped/card/RecapCover";
import {
  at,
  displayStyle,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import { RECAP_ACCENTS } from "#@/components/wrapped/card/recapCustomization";
import {
  formatRecapTrend,
  getRecapCardData,
} from "#@/components/wrapped/card/useRecapCardData";
import {
  formatRecapPlaytime,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import { useTranslation } from "@repo/locales";

/** The holographic foil of the collectible frame. */
export const getRecapFoil = (accent: string) =>
  `linear-gradient(135deg, ${accent}, ${RECAP_ACCENTS.gold} 25%, ${RECAP_ACCENTS.teal} 50%, ${RECAP_ACCENTS.violet} 75%, ${accent})`;

/**
 * Collectible (Story): the period as a foil trading card, with the top game as
 * its picture and the next games' playtime as its attribute bars.
 */
export function RecapTradingCard(props: RecapCardProps) {
  const { periodText, username, figures, media } = props;
  const { t } = useTranslation();
  const { ranked, top, accent, art, extra, hours, genre, platform, change } =
    getRecapCardData(props, "trading");
  const cream = RECAP_COLORS.cream;
  const panel = RECAP_COLORS.panel;
  const best = Math.max(top?.seconds ?? 0, 1);

  const footer = [
    { label: t("mobile.wrapped.card.topGenre"), value: genre },
    {
      label: t("mobile.wrapped.card.topPlatform"),
      value: platform,
      wide: true,
    },
    ...(extra ? [{ label: t(extra.labelKey), value: extra.value }] : []),
  ];

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : RECAP_COLORS.ground,
        color: cream,
      }}
    >
      <RecapArt
        template={"trading"}
        media={media}
        art={art}
        scrim={`${RECAP_COLORS.ground}B3`}
      />

      <div
        style={{
          ...at(70, 130, 940, 1660),
          borderRadius: 56,
          padding: 20,
          boxSizing: "border-box",
          background: getRecapFoil(accent),
          boxShadow: `0 50px 110px ${RECAP_COLORS.ink}B3`,
        }}
      >
        <div
          className={"relative w-full h-full overflow-hidden"}
          style={{ borderRadius: 38, background: panel }}
        >
          <div style={at(40, 38)}>
            <GameNodeLogo style={{ width: 150 }} />
          </div>
          <div
            style={{
              ...at(520, 36, 340),
              ...displayStyle(76, accent),
              textAlign: "right",
              whiteSpace: "nowrap",
            }}
          >
            {hours}
          </div>
          <div
            className={"truncate"}
            style={{ ...at(40, 124, 820), ...monoStyle(24) }}
          >
            {periodText} ·{" "}
            {t(getRecapPlayedKey(props.custom), { count: figures.games })}
            {change != null && ` · ${formatRecapTrend(change)}`}
          </div>

          <RecapCover
            game={top?.game}
            width={820}
            height={780}
            radius={24}
            style={at(40, 180)}
          />
          <div
            className={"flex items-baseline justify-between"}
            style={{ ...at(40, 988, 820), gap: 24 }}
          >
            <div
              className={"truncate min-w-0"}
              style={{ ...displayStyle(52, cream), lineHeight: 1.2 }}
            >
              {top?.game?.name ?? "-"}
            </div>
            <div className={"shrink-0"} style={monoStyle(30, accent)}>
              {formatRecapPlaytime(top?.seconds ?? 0, props.custom)}
            </div>
          </div>

          {ranked.slice(1, 5).map(({ game, seconds }, index) => (
            <div key={game?.id ?? index} style={at(40, 1080 + index * 92, 820)}>
              <div className={"flex justify-between"} style={{ gap: 24 }}>
                <span
                  className={"truncate min-w-0"}
                  style={monoStyle(26, cream, false)}
                >
                  {game?.name ?? "-"}
                </span>
                <span className={"shrink-0"} style={monoStyle(26, cream)}>
                  {formatRecapPlaytime(seconds, props.custom)}
                </span>
              </div>
              <div
                style={{
                  marginTop: 12,
                  height: 14,
                  borderRadius: 7,
                  background: `${cream}1F`,
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, (seconds / best) * 100)}%`,
                    height: "100%",
                    borderRadius: 7,
                    background: accent,
                  }}
                />
              </div>
            </div>
          ))}

          <div
            className={"flex"}
            style={{
              ...at(40, 1470, 820),
              borderTop: `2px solid ${cream}33`,
              paddingTop: 24,
              gap: 24,
            }}
          >
            {footer.map((stat) => (
              <div
                key={stat.label}
                className={"min-w-0"}
                style={{ flex: stat.wide ? "2 1 0" : "1 1 0" }}
              >
                <div className={"truncate"} style={monoStyle(18)}>
                  {stat.label}
                </div>
                <div
                  className={"truncate"}
                  style={{
                    ...displayStyle(40, cream),
                    lineHeight: 1.25,
                    marginTop: 6,
                  }}
                >
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          ...at(60, 1846, 960),
          ...monoStyle(22, cream, false),
          textAlign: "center",
        }}
      >
        {t("mobile.wrapped.card.madeOn")}
        {username && ` · @${username}`}
      </div>
    </div>
  );
}
