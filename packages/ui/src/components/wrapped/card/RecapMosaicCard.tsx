import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { RecapArt } from "#@/components/wrapped/card/RecapArt";
import { RecapChange } from "#@/components/wrapped/card/RecapChange";
import { RecapCoverTile } from "#@/components/wrapped/card/RecapCoverWall";
import {
  at,
  displayStyle,
  fitFontSize,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import { getRecapPlayedKey } from "#@/components/wrapped/card/recapHours";
import { useTranslation } from "@repo/locales";

/** Two large covers over a row of three, edge to edge with the text. */
const GRID = [
  { x: 60, y: 540, width: 468 },
  { x: 552, y: 540, width: 468 },
  { x: 60, y: 1270, width: 304 },
  { x: 388, y: 1270, width: 304 },
  { x: 716, y: 1270, width: 304 },
];

/** Mosaic (Story): the hours on top of an even grid of the five games. */
export function RecapMosaicCard(props: RecapCardProps) {
  const { periodText, username, figures, media } = props;
  const { t } = useTranslation();
  const { ranked, accent, art, extra, hours, genre, platform, change } =
    getRecapCardData(props, "mosaic");
  const cream = RECAP_COLORS.cream;
  const ground = RECAP_COLORS.ground;
  const hoursSize = fitFontSize(hours, 960, 240);

  const facts = [
    { label: t("mobile.wrapped.card.topGenre"), value: genre },
    { label: t("mobile.wrapped.card.topPlatform"), value: platform },
    ...(extra ? [{ label: t(extra.labelKey), value: extra.value }] : []),
  ];

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : ground,
        color: cream,
      }}
    >
      <RecapArt
        template={"mosaic"}
        media={media}
        art={art}
        scrim={`linear-gradient(to bottom, ${ground}B3 0%, ${ground}F2 55%, ${ground} 100%)`}
      />

      <div style={at(60, 80)}>
        <GameNodeLogo style={{ width: 150 }} />
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(260, 104, 760),
          ...monoStyle(26, cream),
          textAlign: "right",
        }}
      >
        {t("mobile.wrapped.card.wrapped")} · {periodText}
      </div>

      <div
        style={{
          // Sits on the "played" line whatever size the total is set in.
          ...at(52, 416 - Math.round(hoursSize * 0.84), 970),
          ...displayStyle(hoursSize, accent),
          lineHeight: 1,
          letterSpacing: "-0.05em",
          whiteSpace: "nowrap",
        }}
      >
        {hours}
      </div>
      <div
        className={"flex items-center"}
        style={{ ...at(60, 446, 960), gap: 24 }}
      >
        <span style={{ ...displayStyle(46, cream, 700), lineHeight: 1.2 }}>
          {t(getRecapPlayedKey(props.custom), { count: figures.games })}
        </span>
        {change != null && <RecapChange percent={change} size={24} />}
      </div>

      {ranked.slice(0, GRID.length).map((entry, index) => (
        <RecapCoverTile
          key={entry.game?.id ?? index}
          ranked={entry}
          position={index + 1}
          accent={accent}
          custom={props.custom}
          {...GRID[index]!}
        />
      ))}

      <div className={"flex"} style={{ ...at(60, 1766, 960), gap: 24 }}>
        {facts.map((fact) => (
          <div
            key={fact.label}
            className={"min-w-0 flex-1"}
            style={{ borderTop: `2px solid ${cream}26`, paddingTop: 12 }}
          >
            <div className={"truncate"} style={monoStyle(18)}>
              {fact.label}
            </div>
            <div
              className={"truncate"}
              style={{ ...displayStyle(32, cream, 700), lineHeight: 1.25 }}
            >
              {fact.value}
            </div>
          </div>
        ))}
      </div>

      <div
        className={"truncate"}
        style={{ ...at(60, 1868, 960), ...monoStyle(20) }}
      >
        {username
          ? `${t("mobile.wrapped.card.madeOn")} · @${username}`
          : t("mobile.wrapped.card.madeOn")}
      </div>
    </div>
  );
}
