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
  formatRecapPlaytime,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import {
  formatRecapTrend,
  getRecapCardData,
} from "#@/components/wrapped/card/useRecapCardData";
import { useTranslation } from "@repo/locales";

const cream = RECAP_COLORS.cream;
const ground = RECAP_COLORS.ground;

type CardData = ReturnType<typeof getRecapCardData>;

interface ListProps {
  data: CardData;
  custom: RecapCardProps["custom"];
  x: number;
  y: number;
  width: number;
  rowHeight: number;
  coverHeight: number;
}

/** The five games as open rows: cover, name and playtime, position at the end. */
function List({
  data,
  custom,
  x,
  y,
  width,
  rowHeight,
  coverHeight,
}: ListProps) {
  return (
    <div style={at(x, y, width)}>
      {data.ranked.slice(0, 5).map(({ game, seconds }, index) => {
        const time = formatRecapPlaytime(seconds, custom);

        return (
          <div
            key={game?.id ?? index}
            className={"flex items-center"}
            style={{ height: rowHeight, gap: 36 }}
          >
            <RecapCover
              game={game}
              width={Math.round(coverHeight * 0.75)}
              height={coverHeight}
              radius={14}
            />
            <div className={"min-w-0 flex-1"}>
              <div
                className={"line-clamp-2"}
                style={{
                  ...displayStyle(Math.round(coverHeight * 0.23), cream, 700),
                  lineHeight: 1.2,
                }}
              >
                {game?.name ?? "-"}
              </div>
              {time && (
                <div
                  style={{
                    ...monoStyle(Math.round(coverHeight * 0.14)),
                    marginTop: 12,
                    textTransform: "none",
                  }}
                >
                  {time}
                </div>
              )}
            </div>
            <div
              className={"shrink-0"}
              style={{
                ...displayStyle(
                  Math.round(coverHeight * 0.55),
                  index === 0 ? data.accent : cream,
                ),
                width: Math.round(coverHeight * 0.45),
                textAlign: "right",
              }}
            >
              {index + 1}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The period's total, genre, platform and optional figure, two per row. */
function Summary({
  data,
  custom,
  x,
  y,
  width,
}: {
  data: CardData;
  custom: RecapCardProps["custom"];
  x: number;
  y: number;
  width: number;
}) {
  const { t } = useTranslation();
  const facts = [
    // With the hours hidden the line under the title already counts the games.
    ...(custom?.hideHours
      ? []
      : [{ label: t("mobile.wrapped.card.hoursPlayed"), value: data.hours }]),
    { label: t("mobile.wrapped.card.topGenre"), value: data.genre },
    { label: t("mobile.wrapped.card.topPlatform"), value: data.platform },
    ...(data.extra
      ? [{ label: t(data.extra.labelKey), value: data.extra.value }]
      : []),
  ];

  return (
    <div
      className={"grid grid-cols-2"}
      style={{
        ...at(x, y, width),
        columnGap: 32,
        rowGap: 28,
        paddingTop: 32,
        borderTop: `2px solid ${cream}33`,
      }}
    >
      {facts.map((fact) => (
        <div key={fact.label} className={"min-w-0"}>
          <div className={"truncate"} style={monoStyle(20)}>
            {fact.label}
          </div>
          <div
            className={"truncate"}
            style={{ ...displayStyle(48, cream), lineHeight: 1.25 }}
          >
            {fact.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function useCopy(
  { figures, username, custom }: RecapCardProps,
  data: CardData,
) {
  const { t } = useTranslation();
  const played = t(getRecapPlayedKey(custom), { count: figures.games });
  const madeOn = t("mobile.wrapped.card.madeOn");

  return {
    played:
      data.change == null
        ? played
        : `${played} · ${formatRecapTrend(data.change)}`,
    signature: username ? `${madeOn} · @${username}` : madeOn,
    heading: t("mobile.wrapped.card.topGames"),
  };
}

/** The art behind the list, with the accent glowing from the top. */
function scrim(accent: string) {
  return [
    `radial-gradient(circle at 50% 0%, ${accent}59, ${accent}00 55%)`,
    `linear-gradient(to bottom, ${ground}CC 0%, ${ground}F2 45%, ${ground} 100%)`,
  ].join(", ");
}

/** Leaderboard (Story): the period's chart over its summary. */
export function RecapLeaderboardCard(props: RecapCardProps) {
  const data = getRecapCardData(props, "leaderboard");
  const { played, signature, heading } = useCopy(props, data);
  const headingSize = fitFontSize(heading, 930, 128);

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: props.media?.video ? "transparent" : ground,
        color: cream,
      }}
    >
      <RecapArt
        template={"leaderboard"}
        media={props.media}
        art={data.art}
        scrim={scrim(data.accent)}
      />

      <div style={at(72, 80)}>
        <GameNodeLogo style={{ width: 150 }} />
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(260, 104, 748),
          ...monoStyle(28, cream),
          textAlign: "right",
        }}
      >
        {props.periodText}
      </div>

      <div
        style={{
          // Sits on the "played" line whatever size the heading is set in.
          ...at(68, 306 - Math.round(headingSize * 0.84), 944),
          ...displayStyle(headingSize, cream),
          lineHeight: 1,
          letterSpacing: "-0.04em",
          whiteSpace: "nowrap",
        }}
      >
        {heading}
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(72, 328, 936),
          ...displayStyle(44, data.accent, 700),
          lineHeight: 1.25,
        }}
      >
        {played}
      </div>

      <List
        data={data}
        custom={props.custom}
        x={72}
        y={460}
        width={936}
        rowHeight={212}
        coverHeight={184}
      />
      <Summary data={data} custom={props.custom} x={72} y={1560} width={936} />

      <div
        className={"truncate"}
        style={{ ...at(72, 1860, 936), ...monoStyle(20, RECAP_COLORS.muted) }}
      >
        {signature}
      </div>
    </div>
  );
}

/** Leaderboard (Feed): the title and summary beside the chart. */
export function RecapLeaderboardWideCard(props: RecapCardProps) {
  const data = getRecapCardData(props, "leaderboardWide");
  const { played, signature, heading } = useCopy(props, data);

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: props.media?.video ? "transparent" : ground,
        color: cream,
      }}
    >
      <RecapArt
        template={"leaderboardWide"}
        media={props.media}
        art={data.art}
        scrim={scrim(data.accent)}
      />

      <div style={at(72, 64)}>
        <GameNodeLogo style={{ width: 140 }} />
      </div>
      <div
        className={"truncate"}
        style={{ ...at(72, 180, 600), ...monoStyle(24, cream) }}
      >
        {props.periodText}
      </div>
      <div
        style={{
          ...at(68, 224, 620),
          ...displayStyle(fitFontSize(heading, 600, 108), cream),
          letterSpacing: "-0.04em",
          whiteSpace: "nowrap",
        }}
      >
        {heading}
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(72, 356, 600),
          ...displayStyle(36, data.accent, 700),
          lineHeight: 1.25,
        }}
      >
        {played}
      </div>
      <Summary data={data} custom={props.custom} x={72} y={480} width={580} />
      <div
        className={"truncate"}
        style={{ ...at(72, 840, 600), ...monoStyle(18) }}
      >
        {signature}
      </div>

      <List
        data={data}
        custom={props.custom}
        x={780}
        y={50}
        width={748}
        rowHeight={160}
        coverHeight={136}
      />
    </div>
  );
}
