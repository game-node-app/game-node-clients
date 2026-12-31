import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { RecapArt } from "#@/components/wrapped/card/RecapArt";
import { RecapChange } from "#@/components/wrapped/card/RecapChange";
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
  formatRecapPlaytime,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import type { RecapMediaTemplate } from "#@/components/wrapped/card/recapMedia";
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import { useTranslation } from "@repo/locales";
import type { ReactNode } from "react";

/*
 * The other Post (1200x1350) layouts. They share the frame: art, logo, period,
 * name and footer.
 */

const CREAM = RECAP_COLORS.cream;

function PostFrame({
  template,
  props,
  children,
}: {
  template: RecapMediaTemplate;
  props: RecapCardProps;
  children: ReactNode;
}) {
  const { periodText, username, media } = props;
  const { t } = useTranslation();
  const { art } = getRecapCardData(props, template);
  const ground = RECAP_COLORS.ground;
  const wrapped = t("mobile.wrapped.card.wrapped");

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : ground,
        color: CREAM,
      }}
    >
      <RecapArt
        template={template}
        media={media}
        art={art}
        scrim={`linear-gradient(to bottom, ${ground}99 0%, ${ground}D9 40%, ${ground}F2 100%)`}
      />
      <div style={at(56, 56)}>
        <GameNodeLogo style={{ width: 150 }} />
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(384, 70, 760),
          ...monoStyle(26, CREAM),
          textAlign: "right",
        }}
      >
        {periodText}
      </div>
      <div
        className={"truncate"}
        style={{ ...at(384, 108, 760), ...monoStyle(20), textAlign: "right" }}
      >
        {username ? `${username} · ${wrapped}` : wrapped}
      </div>
      {children}
      <div style={{ ...at(56, 1308), ...monoStyle(18, RECAP_COLORS.dim) }}>
        {t("mobile.wrapped.card.madeOn")}
      </div>
    </div>
  );
}

/** A numbered list of the five games, with the total at the bottom. */
export function RecapPostRankingCard(props: RecapCardProps) {
  const { figures, custom } = props;
  const { t } = useTranslation();
  const { ranked, accent, hours } = getRecapCardData(props, "postRanking");

  return (
    <PostFrame template={"postRanking"} props={props}>
      <div
        className={"truncate"}
        style={{ ...at(56, 172, 1088), ...displayStyle(80), lineHeight: 1.2 }}
      >
        {t("mobile.wrapped.card.topGames")}
      </div>
      {ranked.slice(0, 5).map(({ game, seconds }, index) => (
        <div
          key={game?.id ?? index}
          className={"flex items-center gap-8"}
          style={at(56, 300 + index * 182, 1088, 168)}
        >
          <RecapCover game={game} width={126} height={168} radius={16} />
          <div className={"min-w-0 flex-1"}>
            <div
              className={"truncate"}
              style={{ ...displayStyle(44, CREAM, 700), lineHeight: 1.25 }}
            >
              {game?.name ?? "-"}
            </div>
            <div style={{ ...monoStyle(28, accent), marginTop: 8 }}>
              {formatRecapPlaytime(seconds, custom)}
            </div>
          </div>
          <div style={displayStyle(88, index === 0 ? accent : CREAM)}>
            {index + 1}
          </div>
        </div>
      ))}
      <div
        className={"flex items-baseline justify-end gap-5"}
        style={at(384, 1228, 760)}
      >
        <span style={displayStyle(64, accent)}>{hours}</span>
        <span style={displayStyle(34, CREAM, 600)}>
          {t(getRecapPlayedKey(custom), { count: figures.games })}
        </span>
      </div>
    </PostFrame>
  );
}

/** The most played game alone, large and centred. */
export function RecapPostHeroCard(props: RecapCardProps) {
  const { figures, custom } = props;
  const { t } = useTranslation();
  const { top, accent, hours, genre, platform } = getRecapCardData(
    props,
    "postHero",
  );
  const facts = [
    {
      label: t(getRecapPlayedKey(custom), { count: figures.games }),
      value: hours,
    },
    { label: t("mobile.wrapped.card.topGenre"), value: genre },
    { label: t("mobile.wrapped.card.topPlatform"), value: platform },
  ];

  return (
    <PostFrame template={"postHero"} props={props}>
      <RecapCover
        game={top?.game}
        width={570}
        height={760}
        radius={32}
        style={{ ...at(315, 180), boxShadow: `0 24px 48px ${RECAP_COLORS.ink}80` }}
      />
      <div
        style={{
          ...at(56, 966, 1088),
          ...monoStyle(22),
          textAlign: "center",
        }}
      >
        {t("mobile.wrapped.card.topGame")}
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(56, 1000, 1088),
          ...displayStyle(56, CREAM, 700),
          lineHeight: 1.25,
          textAlign: "center",
        }}
      >
        {top?.game?.name ?? "-"}
      </div>
      <div
        style={{
          ...at(56, 1076, 1088),
          ...displayStyle(64, accent),
          lineHeight: 1.1,
          textAlign: "center",
        }}
      >
        {top ? formatRecapPlaytime(top.seconds, custom) : ""}
      </div>
      <div className={"flex gap-6"} style={at(56, 1184, 1088)}>
        {facts.map((fact) => (
          <div
            key={fact.label}
            className={"min-w-0 flex-1 text-center"}
            style={{ borderTop: `2px solid ${CREAM}26`, paddingTop: 14 }}
          >
            <div
              className={"truncate"}
              style={{ ...displayStyle(40, CREAM, 700), lineHeight: 1.2 }}
            >
              {fact.value}
            </div>
            <div className={"truncate"} style={monoStyle(18)}>
              {fact.label}
            </div>
          </div>
        ))}
      </div>
    </PostFrame>
  );
}

/** Where the three covers of the podium stand: second, first, third. */
const PODIUM = [
  { rank: 1, x: 394, y: 434, width: 412 },
  { rank: 2, x: 56, y: 571, width: 309 },
  { rank: 3, x: 835, y: 571, width: 309 },
];

/** The top three on a podium, with the fourth and fifth listed below. */
export function RecapPostPodiumCard(props: RecapCardProps) {
  const { figures, custom } = props;
  const { t } = useTranslation();
  const { ranked, accent, hours, change } = getRecapCardData(
    props,
    "postPodium",
  );

  return (
    <PostFrame template={"postPodium"} props={props}>
      <div
        style={{
          ...at(52, 160, 1092),
          ...displayStyle(fitFontSize(hours, 1088, 170), accent),
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {hours}
      </div>
      <div className={"flex items-center gap-6"} style={at(56, 342, 1088)}>
        <span style={{ ...displayStyle(40, CREAM, 600), lineHeight: 1.2 }}>
          {t(getRecapPlayedKey(custom), { count: figures.games })}
        </span>
        {change != null && <RecapChange percent={change} size={22} />}
      </div>

      {PODIUM.map(({ rank, x, y, width }) => {
        const entry = ranked[rank - 1];
        if (!entry) return null;
        const height = Math.round((width * 4) / 3);
        return (
          <div key={rank}>
            <RecapCover
              game={entry.game}
              width={width}
              height={height}
              radius={24}
              style={at(x, y)}
            />
            <div
              className={"truncate"}
              style={{
                ...at(x, y + height + 14, width),
                ...displayStyle(28, CREAM, 700),
                lineHeight: 1.25,
              }}
            >
              <span style={{ color: accent }}>{rank}</span>{" "}
              {entry.game?.name ?? "-"}
            </div>
            <div
              style={{ ...at(x, y + height + 52), ...monoStyle(20, accent) }}
            >
              {formatRecapPlaytime(entry.seconds, custom)}
            </div>
          </div>
        );
      })}

      {ranked.slice(3, 5).map(({ game, seconds }, index) => (
        <div
          key={game?.id ?? index}
          className={"flex items-center gap-6"}
          style={{
            ...at(56, 1100 + index * 92, 1088, 92),
            borderTop: `2px solid ${CREAM}26`,
          }}
        >
          <span style={displayStyle(40, accent)}>{index + 4}</span>
          <RecapCover game={game} width={54} height={72} radius={8} />
          <span
            className={"min-w-0 flex-1 truncate"}
            style={{ ...displayStyle(32, CREAM, 600), lineHeight: 1.25 }}
          >
            {game?.name ?? "-"}
          </span>
          <span style={monoStyle(24, CREAM)}>
            {formatRecapPlaytime(seconds, custom)}
          </span>
        </div>
      ))}
    </PostFrame>
  );
}

/** A strip of covers over the figures of the period. */
export function RecapPostStatsCard(props: RecapCardProps) {
  const { figures, custom } = props;
  const { t } = useTranslation();
  const { ranked, top, accent, extra, hours, genre, platform, change } =
    getRecapCardData(props, "postStats");
  const facts = [
    { label: t("mobile.wrapped.card.topGame"), value: top?.game?.name ?? "-" },
    { label: t("mobile.wrapped.card.topGenre"), value: genre },
    { label: t("mobile.wrapped.card.topPlatform"), value: platform },
    // With the hours hidden the hero already is the games count.
    ...(extra
      ? [{ label: t(extra.labelKey), value: extra.value }]
      : custom?.hideHours
        ? []
        : [
            {
              label: t("mobile.wrapped.card.gamesPlayed"),
              value: `${figures.games}`,
            },
          ]),
  ];

  return (
    <PostFrame template={"postStats"} props={props}>
      {ranked.slice(0, 5).map(({ game }, index) => (
        <RecapCover
          key={game?.id ?? index}
          game={game}
          width={208}
          height={277}
          radius={20}
          style={at(56 + index * 220, 180)}
        />
      ))}
      <div
        style={{
          ...at(48, 510, 1096),
          ...displayStyle(fitFontSize(hours, 1088, 300), accent),
          lineHeight: 1,
          letterSpacing: "-0.05em",
          whiteSpace: "nowrap",
        }}
      >
        {hours}
      </div>
      <div className={"flex items-center gap-6"} style={at(56, 822, 1088)}>
        <span style={{ ...displayStyle(52, CREAM, 700), lineHeight: 1.2 }}>
          {t(getRecapPlayedKey(custom), { count: figures.games })}
        </span>
        {change != null && <RecapChange percent={change} size={24} />}
      </div>
      <div
        className={"grid grid-cols-2 gap-x-6 gap-y-10"}
        style={at(56, 970, 1088)}
      >
        {facts.map((fact) => (
          <div
            key={fact.label}
            className={"min-w-0"}
            style={{ borderTop: `2px solid ${CREAM}26`, paddingTop: 18 }}
          >
            <div className={"truncate"} style={monoStyle(20)}>
              {fact.label}
            </div>
            <div
              className={"truncate"}
              style={{ ...displayStyle(46, CREAM, 700), lineHeight: 1.3 }}
            >
              {fact.value}
            </div>
          </div>
        ))}
      </div>
    </PostFrame>
  );
}
