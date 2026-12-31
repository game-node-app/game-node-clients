import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { RecapArt } from "#@/components/wrapped/card/RecapArt";
import { RecapCover } from "#@/components/wrapped/card/RecapCover";
import { RecapCoverTile } from "#@/components/wrapped/card/RecapCoverWall";
import {
  at,
  displayStyle,
  fitFontSize,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import type { RecapMediaTemplate } from "#@/components/wrapped/card/recapMedia";
import { getRecapFoil } from "#@/components/wrapped/card/RecapTradingCard";
import {
  formatRecapTrend,
  getRecapCardData,
} from "#@/components/wrapped/card/useRecapCardData";
import {
  formatRecapPlaytime,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import { useTranslation } from "@repo/locales";
import type { CSSProperties, ReactNode } from "react";

/**
 * The Feed (1600x900) templates. Each one fills the whole card with the media
 * area and lays its figures over it.
 */

const cream = RECAP_COLORS.cream;
const ink = RECAP_COLORS.ink;

type CardData = ReturnType<typeof getRecapCardData>;

function WideFrame({
  template,
  props,
  data,
  scrim,
  ground = RECAP_COLORS.ground,
  children,
}: {
  template: RecapMediaTemplate;
  props: RecapCardProps;
  data: CardData;
  scrim: string;
  ground?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: props.media?.video ? "transparent" : ground,
        color: cream,
      }}
    >
      <RecapArt
        template={template}
        media={props.media}
        art={data.art}
        scrim={scrim}
      />
      {children}
    </div>
  );
}

/** Genre, platform and the optional figure, side by side. */
function WideStats({ data, style }: { data: CardData; style: CSSProperties }) {
  const { t } = useTranslation();
  const stats = [
    { label: t("mobile.wrapped.card.topGenre"), value: data.genre },
    { label: t("mobile.wrapped.card.topPlatform"), value: data.platform },
    ...(data.extra
      ? [{ label: t(data.extra.labelKey), value: data.extra.value }]
      : []),
  ];

  return (
    <div className={"flex"} style={{ ...style, gap: 32 }}>
      {stats.map((stat) => (
        <div key={stat.label} className={"min-w-0 flex-1"}>
          <div className={"truncate"} style={monoStyle(18, cream, false)}>
            {stat.label}
          </div>
          <div
            className={"truncate"}
            style={{ ...displayStyle(38, cream), lineHeight: 1.25 }}
          >
            {stat.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function usePlayedLine(props: RecapCardProps, data: CardData) {
  const { t } = useTranslation();
  const played = t(getRecapPlayedKey(props.custom), {
    count: props.figures.games,
  });
  return data.change == null
    ? played
    : `${played} · ${formatRecapTrend(data.change)}`;
}

function useSignature(props: RecapCardProps) {
  const { t } = useTranslation();
  const madeOn = t("mobile.wrapped.card.madeOn");
  return props.username ? `${madeOn} · @${props.username}` : madeOn;
}

/** Podium: the hours on the left, the top three as a numbered podium. */
export function RecapPodiumWideCard(props: RecapCardProps) {
  const data = getRecapCardData(props, "podiumWide");
  const played = usePlayedLine(props, data);
  const signature = useSignature(props);
  const { ranked, accent, hours } = data;

  return (
    <WideFrame
      template={"podiumWide"}
      props={props}
      data={data}
      scrim={`linear-gradient(to right, ${ink}F2, ${ink}B3)`}
    >
      <div style={at(64, 40)}>
        <GameNodeLogo style={{ width: 130 }} />
      </div>
      <div
        className={"truncate"}
        style={{ ...at(220, 66, 384), ...monoStyle(26, cream) }}
      >
        {props.periodText}
      </div>
      <div
        style={{
          ...at(56, 190, 560),
          ...displayStyle(fitFontSize(hours, 540, 260), accent),
          whiteSpace: "nowrap",
        }}
      >
        {hours}
      </div>
      <div
        style={{
          ...at(64, 470, 520),
          ...displayStyle(46, cream, 700),
          lineHeight: 1.15,
        }}
      >
        {played}
      </div>
      <WideStats data={data} style={at(64, 690, 540)} />
      <div
        className={"truncate"}
        style={{ ...at(64, 836, 540), ...monoStyle(20) }}
      >
        {signature}
      </div>

      {ranked.slice(0, 3).map(({ game, seconds }, index) => {
        const x = 660 + index * 300;
        const y = 120 + index * 50;
        return (
          <div key={game?.id ?? index}>
            <RecapCover
              game={game}
              width={272}
              height={362}
              radius={22}
              style={{
                ...at(x, y),
                boxShadow: `0 28px 56px ${ink}99`,
              }}
            />
            <div style={{ ...at(x, y + 390), ...displayStyle(170, accent) }}>
              {index + 1}
            </div>
            <div
              className={"truncate"}
              style={{
                ...at(x, y + 570, 272),
                ...displayStyle(32, cream, 700),
                lineHeight: 1.2,
              }}
            >
              {game?.name ?? "-"}
            </div>
            <div style={{ ...at(x, y + 620), ...monoStyle(24) }}>
              {formatRecapPlaytime(seconds, props.custom)}
            </div>
          </div>
        );
      })}
    </WideFrame>
  );
}

/** Magazine: a landscape cover with a masthead over the art. */
export function RecapMagazineWideCard(props: RecapCardProps) {
  const { t } = useTranslation();
  const data = getRecapCardData(props, "magazineWide");
  const played = usePlayedLine(props, data);
  const signature = useSignature(props);
  const { ranked, top, accent, hours } = data;
  const masthead = t("mobile.wrapped.card.wrapped").toUpperCase();
  const shadow = `0 4px 24px ${ink}CC`;

  return (
    <WideFrame
      template={"magazineWide"}
      props={props}
      data={data}
      scrim={`linear-gradient(to right, ${ink}E6 0%, ${ink}33 50%, ${ink}CC 100%)`}
    >
      <div
        style={{
          ...at(50, 34, 1500),
          ...displayStyle(fitFontSize(masthead, 1500, 220), cream),
          textAlign: "center",
          whiteSpace: "nowrap",
          textShadow: shadow,
        }}
      >
        {masthead}
      </div>
      <div style={at(64, 254)}>
        <GameNodeLogo style={{ width: 150 }} />
      </div>
      <div
        className={"flex items-center justify-end"}
        style={{
          ...at(60, 260, 1480),
          ...monoStyle(24, cream),
          gap: 24,
          textShadow: shadow,
        }}
      >
        <span className={"truncate"} style={{ fontSize: 40 }}>
          {props.periodText}
        </span>
      </div>

      <div
        style={{
          ...at(56, 350, 700),
          ...displayStyle(fitFontSize(hours, 650, 220), accent),
          whiteSpace: "nowrap",
          textShadow: shadow,
        }}
      >
        {hours}
      </div>
      <div
        style={{
          ...at(60, 570, 700),
          ...monoStyle(26, cream),
          textShadow: shadow,
        }}
      >
        {played}
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(60, 630, 800),
          ...displayStyle(64, cream),
          lineHeight: 1.2,
          textShadow: shadow,
        }}
      >
        {top?.game?.name ?? "-"}
      </div>
      <WideStats data={data} style={at(60, 740, 800)} />

      <div
        className={"flex flex-col items-end"}
        style={{ ...at(940, 350, 600), gap: 20 }}
      >
        {ranked.slice(1, 5).map(({ game, seconds }, index) => (
          <div
            key={game?.id ?? index}
            className={"flex items-center justify-end"}
            style={{ gap: 20, textShadow: shadow }}
          >
            <div className={"min-w-0"} style={{ textAlign: "right" }}>
              <div className={"truncate"} style={displayStyle(32, cream, 700)}>
                {game?.name ?? "-"}
              </div>
              <div style={{ ...monoStyle(20, accent), marginTop: 8 }}>
                {formatRecapPlaytime(seconds, props.custom)}
              </div>
            </div>
            <RecapCover game={game} width={72} height={96} radius={10} />
          </div>
        ))}
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(1000, 846, 540),
          ...monoStyle(18, cream, false),
          textAlign: "right",
        }}
      >
        {signature}
      </div>
    </WideFrame>
  );
}

/** Collectible: the foil card on the left, the ranking beside it. */
export function RecapTradingWideCard(props: RecapCardProps) {
  const data = getRecapCardData(props, "tradingWide");
  const played = usePlayedLine(props, data);
  const signature = useSignature(props);
  const { ranked, top, accent, hours } = data;

  return (
    <WideFrame
      template={"tradingWide"}
      props={props}
      data={data}
      scrim={`${RECAP_COLORS.ground}C4`}
    >
      <div
        style={{
          ...at(64, 50, 580, 800),
          borderRadius: 40,
          padding: 16,
          boxSizing: "border-box",
          background: getRecapFoil(accent),
          boxShadow: `0 40px 80px ${ink}B3`,
        }}
      >
        <div
          className={"relative w-full h-full overflow-hidden"}
          style={{ borderRadius: 26, background: RECAP_COLORS.panel }}
        >
          <RecapCover
            game={top?.game}
            width={500}
            height={600}
            radius={18}
            style={at(24, 24)}
          />
          <div
            className={"truncate"}
            style={{
              ...at(24, 644, 500),
              ...displayStyle(40, cream),
              lineHeight: 1.2,
            }}
          >
            {top?.game?.name ?? "-"}
          </div>
          <div style={{ ...at(24, 708), ...monoStyle(26, accent) }}>
            {formatRecapPlaytime(top?.seconds ?? 0, props.custom)}
          </div>
        </div>
      </div>

      <div style={at(1400, 56)}>
        <GameNodeLogo style={{ width: 140 }} />
      </div>
      <div
        className={"truncate"}
        style={{ ...at(720, 76, 640), ...monoStyle(26, cream) }}
      >
        {props.periodText}
      </div>
      <div
        style={{
          ...at(712, 110, 820),
          ...displayStyle(fitFontSize(hours, 800, 200), accent),
          whiteSpace: "nowrap",
        }}
      >
        {hours}
      </div>
      <div
        className={"truncate"}
        style={{ ...at(720, 310, 820), ...monoStyle(26, cream) }}
      >
        {played}
      </div>
      {ranked.slice(1, 5).map(({ game, seconds }, index) => (
        <div
          key={game?.id ?? index}
          className={"flex items-center justify-between"}
          style={{
            ...at(720, 380 + index * 90, 820, 90),
            borderTop: `2px solid ${cream}33`,
            gap: 24,
          }}
        >
          <span
            className={"truncate min-w-0"}
            style={{ ...displayStyle(36, cream, 700), lineHeight: 1.2 }}
          >
            {index + 2}. {game?.name ?? "-"}
          </span>
          <span className={"shrink-0"} style={monoStyle(26, cream)}>
            {formatRecapPlaytime(seconds, props.custom)}
          </span>
        </div>
      ))}
      <WideStats data={data} style={at(720, 756, 820)} />
      <div
        className={"truncate"}
        style={{ ...at(720, 858, 820), ...monoStyle(18) }}
      >
        {signature}
      </div>
    </WideFrame>
  );
}

/**
 * Mosaic: the figures on top and the five games as an even wall of covers
 * across the card.
 */
export function RecapMosaicWideCard(props: RecapCardProps) {
  const { t } = useTranslation();
  const data = getRecapCardData(props, "mosaicWide");
  const played = usePlayedLine(props, data);
  const signature = useSignature(props);
  const { ranked, accent, hours, genre, platform, extra } = data;
  const ground = RECAP_COLORS.ground;

  const facts = [
    { label: t("mobile.wrapped.card.topGenre"), value: genre },
    { label: t("mobile.wrapped.card.topPlatform"), value: platform },
    ...(extra ? [{ label: t(extra.labelKey), value: extra.value }] : []),
  ];

  return (
    <WideFrame
      template={"mosaicWide"}
      props={props}
      data={data}
      scrim={`linear-gradient(to bottom, ${ground}B3 0%, ${ground}F2 55%, ${ground} 100%)`}
    >
      <div style={at(48, 40)}>
        <GameNodeLogo style={{ width: 120 }} />
      </div>
      <div
        className={"truncate"}
        style={{ ...at(200, 58, 760), ...monoStyle(24, cream) }}
      >
        {t("mobile.wrapped.card.wrapped")} · {props.periodText}
      </div>

      <div
        style={{
          ...at(40, 96, 560),
          ...displayStyle(fitFontSize(hours, 540, 180), accent),
          lineHeight: 1,
          letterSpacing: "-0.05em",
          whiteSpace: "nowrap",
        }}
      >
        {hours}
      </div>
      <div
        style={{
          ...at(48, 246, 900),
          ...displayStyle(44, cream, 700),
          lineHeight: 1.15,
          whiteSpace: "nowrap",
        }}
      >
        {played}
      </div>

      <div style={at(1060, 62, 492)}>
        {facts.map((fact) => (
          <div
            key={fact.label}
            className={"flex items-center justify-between"}
            style={{
              height: 80,
              gap: 24,
              borderTop: `2px solid ${cream}26`,
            }}
          >
            <span className={"shrink-0"} style={monoStyle(18)}>
              {fact.label}
            </span>
            <span
              className={"truncate min-w-0"}
              style={{ ...displayStyle(34, cream, 700), lineHeight: 1.25 }}
            >
              {fact.value}
            </span>
          </div>
        ))}
      </div>

      {ranked.slice(0, 5).map((entry, index) => (
        <RecapCoverTile
          key={entry.game?.id ?? index}
          ranked={entry}
          accent={accent}
          custom={props.custom}
          x={48 + index * 304}
          y={362}
          width={288}
        />
      ))}

      <div
        className={"truncate"}
        style={{ ...at(48, 854, 1504), ...monoStyle(18), textAlign: "right" }}
      >
        {signature}
      </div>
    </WideFrame>
  );
}
