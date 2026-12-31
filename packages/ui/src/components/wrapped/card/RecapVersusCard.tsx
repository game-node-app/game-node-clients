import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import {
  getRecapBackEntries,
  type RecapBackProps,
} from "#@/components/wrapped/card/recapBack";
import { RecapCover } from "#@/components/wrapped/card/RecapCover";
import { RecapStage } from "#@/components/wrapped/card/RecapStage";
import { at } from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import {
  formatRecapPlaytime,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import {
  fightType,
  fitLine,
  mixInk,
  outlineShadow,
} from "#@/components/wrapped/card/recapInk";
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import { formatRecapChange } from "#@/components/wrapped/util/recapFigures";
import { useTranslation } from "@repo/locales";

// theme-exempt: recap export card artwork (a fighting game HUD, fixed palette)
const HUD = {
  ink: "#0B0912",
  white: "#FFFFFF",
} as const;

interface Cell {
  x: number;
  y: number;
  width: number;
}

/**
 * `floor` is the slanted part of the screen the roster stands on. `text` is the
 * size of the time under a cover; the name is smaller.
 */
const LAYOUTS = {
  story: {
    size: { width: 1080, height: 1920 },
    logo: { y: 58, width: 188, period: 32 },
    hero: { x: 540, y: 300, width: 1010, size: 312, unit: 88 },
    floor: "-20,882 1100,758 1100,1940 -20,1940",
    fighters: [
      { x: 48, y: 852, width: 462 },
      { x: 546, y: 852, width: 232 },
      { x: 802, y: 852, width: 232 },
      { x: 546, y: 1268, width: 232 },
      { x: 802, y: 1268, width: 232 },
    ],
    text: [66, 42],
    stats: { x: 48, y: 1716, width: 984, size: 62 },
  },
  feed: {
    size: { width: 1600, height: 900 },
    logo: { y: 34, width: 176, period: 28 },
    hero: { x: 398, y: 290, width: 740, size: 262, unit: 72 },
    floor: "831,-20 1620,-20 1620,920 769,920",
    fighters: [
      { x: 828, y: 210, width: 326 },
      { x: 1182, y: 210, width: 178 },
      { x: 1384, y: 210, width: 178 },
      { x: 1182, y: 530, width: 178 },
      { x: 1384, y: 530, width: 178 },
    ],
    text: [58, 36],
    stats: { x: 48, y: 730, width: 680, size: 56 },
  },
  post: {
    size: { width: 1200, height: 1350 },
    logo: { y: 40, width: 184, period: 30 },
    hero: { x: 600, y: 236, width: 1090, size: 322, unit: 84 },
    floor: "-20,812 1220,698 1220,1370 -20,1370",
    fighters: [
      { x: 44, y: 672, width: 288 },
      { x: 356, y: 812, width: 183 },
      { x: 563, y: 812, width: 183 },
      { x: 770, y: 812, width: 183 },
      { x: 977, y: 812, width: 183 },
    ],
    text: [54, 36],
    stats: { x: 48, y: 1218, width: 1104, size: 54 },
  },
} as const;

const shadow = (size: number) => outlineShadow(size, HUD.ink);

/** The user's color, dark enough for white letters. */
const getFloor = (accent: string) => mixInk(accent, HUD.ink, 0.45);

/** The logo where the K.O. sign goes, over the period. */
function Hud({
  format,
  periodText,
}: Pick<RecapCardProps, "format" | "periodText">) {
  const { logo } = LAYOUTS[format];

  return (
    <div
      className={"flex flex-col items-center"}
      style={{ ...at(0, logo.y), right: 0 }}
    >
      <GameNodeLogo style={{ width: logo.width }} />
      <div
        style={{
          ...fightType(logo.period, HUD.white),
          marginTop: 14,
          textShadow: shadow(5),
        }}
      >
        {periodText}
      </div>
    </div>
  );
}

/** A portrait of the character select, with who it is under it. */
function Fighter({
  cell,
  game,
  time,
  text,
  accent,
  picked = false,
}: {
  cell: Cell;
  game: RecapCardProps["games"][number] | undefined;
  time: string;
  text: number;
  accent: string;
  picked?: boolean;
}) {
  const border = picked ? 10 : 5;
  const name = game?.name ?? "-";
  const size = Math.round(text * 0.64);

  return (
    <div style={at(cell.x, cell.y, cell.width)}>
      <RecapCover
        game={game}
        width={cell.width}
        height={Math.round((cell.width * 4) / 3)}
        radius={0}
        style={{
          border: `${border}px solid ${picked ? accent : HUD.white}`,
          outline: `5px solid ${HUD.ink}`,
        }}
      />
      <div
        className={"truncate"}
        style={{
          ...fightType(
            Math.max(size * 0.8, fitLine(name, cell.width, size, 0.52)),
            HUD.white,
          ),
          lineHeight: 1.2,
          marginTop: 12,
          textShadow: shadow(5),
        }}
      >
        {name}
      </div>
      {time && (
        <div style={{ ...fightType(text, HUD.white), textShadow: shadow(5) }}>
          {time}
        </div>
      )}
    </div>
  );
}

/**
 * Fighting game (every format): the user's roster, the hours
 * as the combo counter and the games as the character select.
 */
export function RecapVersusCard(props: RecapCardProps) {
  const { format, periodText, figures, custom } = props;
  const { t } = useTranslation();
  const { ranked, accent, extra, hours, genre, platform, change } =
    getRecapCardData(props, "versus");
  const { size, hero, floor, fighters, text, stats } = LAYOUTS[format];
  const heroSize = fitLine(hours, hero.width, hero.size, 0.55);
  const played = t(getRecapPlayedKey(custom), { count: figures.games });
  const records = [
    [t("mobile.wrapped.card.versus.style"), genre],
    [t("mobile.wrapped.card.versus.arena"), platform],
    ...(extra ? [[t(extra.labelKey), extra.value]] : []),
  ];
  const recordSize = fitLine(
    records.map(([, value]) => value).join("    "),
    stats.width,
    stats.size,
    0.56,
  );

  return (
    <RecapStage
      card={props}
      template={"versus"}
      color={HUD.ink}
      // In Feed the records sit on the picture instead of the floor.
      scrim={`linear-gradient(${HUD.ink}D9, ${HUD.ink}40 26%, ${format === "feed" ? `${HUD.ink}66 60%, ${HUD.ink}F2 84%` : `${HUD.ink}80`})`}
    >
      <svg aria-hidden width={size.width} height={size.height} style={at(0, 0)}>
        <polygon
          points={floor}
          fill={getFloor(accent)}
          stroke={HUD.ink}
          strokeWidth={14}
        />
      </svg>
      {/* The slash a finishing move leaves behind. */}
      <svg
        aria-hidden
        width={size.width}
        height={hero.size * 1.1}
        viewBox={"0 0 100 100"}
        preserveAspectRatio={"none"}
        style={at(0, hero.y - hero.size * 0.12)}
      >
        <polygon points={"0,72 100,8 100,54 0,100"} fill={HUD.ink} />
        <polygon points={"0,77 100,13 100,49 0,95"} fill={accent} />
      </svg>
      <Hud format={format} periodText={periodText} />

      <div
        className={"flex flex-col items-center"}
        style={{
          ...at(hero.x - hero.width / 2, hero.y, hero.width),
          transform: "rotate(-5deg)",
        }}
      >
        <span
          style={{
            ...fightType(heroSize, HUD.white),
            lineHeight: 0.76,
            letterSpacing: "-0.02em",
            textShadow: shadow(14),
          }}
        >
          {hours}
        </span>
        <span
          className={"self-end"}
          style={{
            ...fightType(
              fitLine(played, hero.width * 0.9, hero.unit, 0.52),
              HUD.white,
            ),
            marginTop: hero.unit * 0.34,
            marginRight: hero.width * 0.06,
            textShadow: shadow(9),
          }}
        >
          {played}
        </span>
        {change != null && (
          <span
            className={"self-end"}
            style={{
              ...fightType(hero.unit * 0.5, HUD.white),
              marginTop: hero.unit * 0.2,
              marginRight: hero.width * 0.06,
              textShadow: shadow(6),
            }}
          >
            {formatRecapChange(change)} {t("mobile.wrapped.card.comparison")}
          </span>
        )}
      </div>

      {fighters.map((cell, index) => {
        const entry = ranked[index];
        return entry ? (
          <Fighter
            key={cell.x + cell.y}
            cell={cell}
            game={entry.game}
            time={formatRecapPlaytime(entry.seconds, custom)}
            text={text[index === 0 ? 0 : 1]}
            accent={accent}
            picked={index === 0}
          />
        ) : (
          <div
            key={cell.x + cell.y}
            className={"flex items-center justify-center"}
            style={{
              ...at(cell.x, cell.y, cell.width, (cell.width * 4) / 3),
              ...fightType(cell.width * 0.5, HUD.white),
              background: HUD.ink,
              border: `5px solid ${HUD.white}66`,
            }}
          >
            ?
          </div>
        );
      })}

      <div
        className={"flex justify-between"}
        style={at(stats.x, stats.y, stats.width)}
      >
        {records.map(([label, value]) => (
          <div key={label} style={{ textShadow: shadow(5) }}>
            <div
              style={{
                ...fightType(stats.size * 0.52, HUD.white),
                lineHeight: 1.2,
              }}
            >
              {label}
            </div>
            <div
              style={{ ...fightType(recordSize, HUD.white), lineHeight: 1.1 }}
            >
              {value}
            </div>
          </div>
        ))}
      </div>
    </RecapStage>
  );
}

const BACK_LAYOUTS = {
  story: {
    title: { x: 48, y: 218, width: 984, size: 74 },
    grid: { x: 48, y: 346, columns: 3, width: 258, dx: 363, dy: 380, text: 58 },
  },
  feed: {
    title: { x: 40, y: 164, width: 1520, size: 58 },
    grid: { x: 48, y: 258, columns: 6, width: 204, dx: 260, dy: 312, text: 48 },
  },
  post: {
    title: { x: 44, y: 188, width: 1112, size: 66 },
    grid: { x: 48, y: 296, columns: 4, width: 226, dx: 293, dy: 342, text: 52 },
  },
} as const;

/** Versus back side: the rest of the roster. */
export function RecapVersusBackCard(props: RecapBackProps) {
  const { format, periodText, figures, custom } = props;
  const { t } = useTranslation();
  const { accent } = getRecapCardData(props, "versus");
  const { size } = LAYOUTS[format];
  const { title, grid } = BACK_LAYOUTS[format];
  const entries = getRecapBackEntries(props);

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{ background: getFloor(accent) }}
    >
      <svg
        aria-hidden
        width={size.width}
        height={size.height}
        viewBox={"0 0 100 100"}
        preserveAspectRatio={"none"}
        style={at(0, 0)}
      >
        <polygon
          points={"0,58 100,34 100,62 0,86"}
          fill={mixInk(accent, HUD.ink, 0.22)}
        />
      </svg>
      <Hud format={format} periodText={periodText} />
      <div
        className={"flex items-baseline justify-between"}
        style={{
          ...at(title.x, title.y, title.width),
          ...fightType(title.size, HUD.white),
          textShadow: shadow(8),
        }}
      >
        <span>{t("mobile.wrapped.card.backTitle")}</span>
        <span style={{ fontSize: title.size * 0.68 }}>
          {t(getRecapPlayedKey(custom), { count: figures.games })}
        </span>
      </div>
      {entries.map((entry, index) => (
        <div
          key={entry.gameId}
          style={at(
            grid.x + (index % grid.columns) * grid.dx,
            grid.y + Math.floor(index / grid.columns) * grid.dy,
            grid.width,
          )}
        >
          <RecapCover
            game={entry.game}
            width={grid.width}
            height={Math.round((grid.width * 4) / 3)}
            radius={0}
            style={{
              border: `6px solid ${index === 0 ? accent : HUD.white}`,
              outline: `5px solid ${HUD.ink}`,
            }}
          />
          {entry.time && (
            <div
              className={"text-right"}
              style={{
                ...fightType(grid.text, HUD.white),
                position: "absolute",
                right: -26,
                bottom: -14,
                textShadow: shadow(8),
              }}
            >
              {entry.time}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
