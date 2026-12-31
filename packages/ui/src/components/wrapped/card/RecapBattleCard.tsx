import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import {
  getRecapBackEntries,
  RECAP_BACK_LIMIT,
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
  bitType,
  fitLine,
  outlineShadow,
} from "#@/components/wrapped/card/recapInk";
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import { formatRecapChange } from "#@/components/wrapped/util/recapFigures";
import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import type { CSSProperties, ReactNode } from "react";

// theme-exempt: recap export card artwork (a console RPG battle, fixed palette)
const RPG = {
  night: "#070A24",
  top: "#2C3BB8",
  bottom: "#0C1150",
  white: "#FFFFFF",
  label: "#A9B8FF",
  off: "#7C88D6",
} as const;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const LAYOUTS = {
  story: {
    message: { x: 48, y: 52, width: 984, height: 190, logo: 210, text: 62 },
    boss: { x: 381, y: 276, width: 318, height: 424 },
    damage: { y: 738, size: 340, unit: 76, center: 540, width: 960 },
    party: { x: 48, y: 1040, width: 984, height: 548, row: 100, text: 56 },
    menu: { x: 48, y: 1628, width: 470, height: 240, text: 54 },
    status: { x: 558, y: 1628, width: 474, height: 240, text: 54 },
  },
  feed: {
    message: { x: 40, y: 38, width: 1520, height: 116, logo: 158, text: 58 },
    boss: { x: 311, y: 184, width: 186, height: 248 },
    damage: { y: 468, size: 214, unit: 56, center: 404, width: 720 },
    party: { x: 836, y: 194, width: 724, height: 668, row: 122, text: 52 },
    menu: { x: 40, y: 676, width: 352, height: 186, text: 42 },
    status: { x: 432, y: 676, width: 364, height: 186, text: 42 },
  },
  post: {
    message: { x: 40, y: 38, width: 1120, height: 146, logo: 176, text: 58 },
    boss: { x: 136, y: 218, width: 294, height: 392 },
    damage: { y: 290, size: 350, unit: 78, center: 806, width: 680 },
    party: { x: 40, y: 640, width: 1120, height: 474, row: 86, text: 52 },
    menu: { x: 40, y: 1152, width: 540, height: 160, text: 44 },
    status: { x: 620, y: 1152, width: 540, height: 160, text: 44 },
  },
} as const;

/** The window border's pixel, and the four sides that leave the corners out. */
const DOT = 8;
const notch = (size: number, color: string) =>
  [
    `0 -${size}px 0 0 ${color}`,
    `0 ${size}px 0 0 ${color}`,
    `-${size}px 0 0 0 ${color}`,
    `${size}px 0 0 0 ${color}`,
  ].join(", ");

/** Menu window of an old console RPG. */
function Window({
  box,
  style,
  className,
  children,
}: {
  box: Box;
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={className}
      style={{
        ...at(
          box.x + DOT,
          box.y + DOT,
          box.width - DOT * 2,
          box.height - DOT * 2,
        ),
        background: `linear-gradient(${RPG.top}, ${RPG.bottom})`,
        boxShadow: `${notch(DOT, RPG.white)}, ${notch(DOT * 2, RPG.night)}`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** The pointing cursor, drawn on the pixel grid. */
function Cursor({ size, color }: { size: number; color: string }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox={"0 0 8 8"}
      shapeRendering={"crispEdges"}
      className={"shrink-0"}
    >
      <path d={"M1 0h1v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-1z"} fill={color} />
    </svg>
  );
}

/** Blocks filled up to `share` of the bar. */
function ExpBar({
  share,
  color,
  height,
}: {
  share: number;
  color: string;
  height: number;
}) {
  return (
    <div
      style={{
        height,
        background: RPG.night,
        boxShadow: notch(4, RPG.white),
      }}
    >
      <div
        style={{
          width: `${Math.max(3, share * 100)}%`,
          height: "100%",
          background: color,
          boxShadow: `inset 0 ${Math.round(height * 0.3)}px 0 ${RPG.white}66`,
        }}
      />
    </div>
  );
}

/**
 * Role-playing battle (every format): the hours are the damage dealt, the
 * games are the party and the menu offers the only choice anyone takes.
 */
export function RecapBattleCard(props: RecapCardProps) {
  const { format, username, periodText, figures, custom } = props;
  const { t } = useTranslation();
  const { ranked, top, accent, extra, hours, genre, platform, change } =
    getRecapCardData(props, "battle");
  const { message, boss, damage, party, menu, status } = LAYOUTS[format];
  const news = username
    ? t("mobile.wrapped.card.battle.message", { name: username })
    : t("mobile.wrapped.card.battle.messageYou");
  const room = message.width - message.logo - (format === "feed" ? 520 : 130);
  // A long name takes a second line before it gets too small to read.
  const oneLine = fitLine(news, room, message.text, 0.4);
  const most = top?.seconds || 1;
  const stats: [string, string][] = [
    [t("mobile.wrapped.card.battle.class"), genre],
    [t("mobile.wrapped.card.battle.gear"), platform],
  ];
  if (extra) stats.push([t(extra.labelKey), extra.value]);

  return (
    <RecapStage
      card={props}
      template={"battle"}
      color={RPG.night}
      ground={
        <div className={"absolute inset-0"} style={{ background: RPG.night }} />
      }
    >
      <Window
        box={message}
        className={"flex items-center"}
        style={{ padding: "0 36px", gap: 40 }}
      >
        <GameNodeLogo className={"shrink-0"} style={{ width: message.logo }} />
        <div
          className={cn(
            "min-w-0 flex-1",
            format === "feed" && "flex items-center justify-between gap-8",
          )}
        >
          <div
            className={"line-clamp-2"}
            style={{
              ...bitType(oneLine < 42 ? 50 : oneLine, RPG.white),
              lineHeight: 0.96,
              overflowWrap: "anywhere",
            }}
          >
            {news}
          </div>
          <div
            className={"shrink-0"}
            style={{
              ...bitType(message.text * 0.82, RPG.label),
              lineHeight: 1,
            }}
          >
            {periodText}
          </div>
        </div>
      </Window>

      {top && (
        <RecapCover
          game={top.game}
          width={boss.width}
          height={boss.height}
          radius={0}
          style={{
            ...at(boss.x, boss.y),
            boxShadow: `${notch(DOT, RPG.white)}, ${notch(DOT * 2, RPG.night)}`,
          }}
        />
      )}
      <div
        className={"flex flex-col items-center"}
        style={{
          ...at(
            damage.center - damage.width / 2,
            // The comparison is one more line above the menu.
            damage.y - (change == null ? 0 : damage.unit * 0.7),
            damage.width,
          ),
          whiteSpace: "nowrap",
        }}
      >
        <span
          style={{
            ...bitType(
              fitLine(hours, damage.width, damage.size, 0.4),
              RPG.white,
            ),
            lineHeight: 0.62,
            textShadow: `${outlineShadow(12, RPG.night)}, ${outlineShadow(12, accent, 0, 14)}`,
          }}
        >
          {hours}
        </span>
        <span
          style={{
            ...bitType(damage.unit, RPG.white),
            textShadow: outlineShadow(8, RPG.night),
          }}
        >
          {t(getRecapPlayedKey(custom), { count: figures.games })}
        </span>
        {change != null && (
          <span
            style={{
              ...bitType(damage.unit * 0.7, RPG.white),
              textShadow: outlineShadow(7, RPG.night),
            }}
          >
            {formatRecapChange(change)} {t("mobile.wrapped.card.comparison")}
          </span>
        )}
      </div>

      <Window
        box={party}
        className={"flex flex-col justify-between"}
        style={{ padding: "16px 28px 16px 20px" }}
      >
        {[0, 1, 2, 3, 4].map((index) => {
          const entry = ranked[index];
          const cover = party.row - 10;
          return (
            <div
              key={index}
              className={"flex items-center"}
              style={{ height: party.row, gap: 24 }}
            >
              {entry ? (
                <>
                  <RecapCover
                    game={entry.game}
                    width={Math.round(cover * 0.75)}
                    height={cover}
                    radius={0}
                  />
                  <div className={"min-w-0 flex-1"}>
                    <div
                      className={"flex items-baseline justify-between gap-6"}
                      style={bitType(party.text, RPG.white)}
                    >
                      <span className={"truncate"} style={{ lineHeight: 1 }}>
                        {entry.game?.name ?? "-"}
                      </span>
                      <span className={"shrink-0"}>
                        {formatRecapPlaytime(entry.seconds, custom)}
                      </span>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <ExpBar
                        share={entry.seconds / most}
                        color={accent}
                        height={18}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <span style={bitType(party.text, RPG.off)}>
                  {t("mobile.wrapped.card.battle.empty")}
                </span>
              )}
            </div>
          );
        })}
      </Window>

      <Window
        box={menu}
        className={"flex flex-col justify-evenly"}
        style={{ padding: "8px 24px" }}
      >
        {(["again", "sleep", "study"] as const).map((command, index) => (
          <div
            key={command}
            className={"flex items-center"}
            style={{
              ...bitType(menu.text, index === 0 ? RPG.white : RPG.off),
              gap: 16,
              whiteSpace: "nowrap",
            }}
          >
            <Cursor
              size={Math.round(menu.text * 0.62)}
              color={index === 0 ? accent : "transparent"}
            />
            {t(`mobile.wrapped.card.battle.${command}`)}
          </div>
        ))}
      </Window>

      <Window
        box={status}
        className={"flex flex-col justify-evenly"}
        style={{ padding: "8px 28px" }}
      >
        {stats.map(([label, value]) => (
          <div
            key={label}
            className={"flex justify-between gap-4"}
            style={bitType(status.text, RPG.label)}
          >
            <span className={"shrink-0"}>{label}</span>
            <span
              className={"truncate"}
              style={{
                fontSize: Math.max(
                  status.text * 0.75,
                  fitLine(
                    value,
                    status.width - 88 - label.length * status.text * 0.4,
                    status.text,
                    0.4,
                  ),
                ),
                color: RPG.white,
              }}
            >
              {value}
            </span>
          </div>
        ))}
      </Window>
    </RecapStage>
  );
}

const BACK_LAYOUTS = {
  story: {
    head: { x: 48, y: 52, width: 984, height: 170, logo: 196, text: 64 },
    bag: { x: 48, y: 262, width: 984, height: 1606 },
    grid: { columns: 2, cover: 180, text: 48 },
  },
  feed: {
    head: { x: 40, y: 38, width: 1520, height: 126, logo: 164, text: 60 },
    bag: { x: 40, y: 200, width: 1520, height: 662 },
    grid: { columns: 4, cover: 142, text: 40 },
  },
  post: {
    head: { x: 40, y: 38, width: 1120, height: 146, logo: 176, text: 64 },
    bag: { x: 40, y: 222, width: 1120, height: 1090 },
    grid: { columns: 3, cover: 166, text: 37 },
  },
} as const;

/** Battle back side: the rest of the games, listed as the party's items. */
export function RecapBattleBackCard(props: RecapBackProps) {
  const { format, figures, custom } = props;
  const { t } = useTranslation();
  const { accent } = getRecapCardData(props, "battle");
  const { head, bag, grid } = BACK_LAYOUTS[format];
  const entries = getRecapBackEntries(props);
  const rows = RECAP_BACK_LIMIT / grid.columns;

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{ background: RPG.night }}
    >
      <Window
        box={head}
        className={"flex items-center"}
        style={{ padding: "0 36px", gap: 40 }}
      >
        <GameNodeLogo className={"shrink-0"} style={{ width: head.logo }} />
        <div
          className={"flex flex-1 items-center justify-between"}
          style={bitType(head.text, RPG.white)}
        >
          <span>{t("mobile.wrapped.card.backTitle")}</span>
          <span style={{ fontSize: head.text * 0.8, color: RPG.label }}>
            {t(getRecapPlayedKey(custom), { count: figures.games })}
          </span>
        </div>
      </Window>
      <Window
        box={bag}
        className={"grid"}
        style={{
          padding: "14px 20px 14px 32px",
          columnGap: 28,
          gridTemplateColumns: `repeat(${grid.columns}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {entries.map((entry, index) => (
          <div
            key={entry.gameId}
            className={"relative flex items-center"}
            style={{ gap: 22 }}
          >
            {index === 0 && (
              <div style={{ position: "absolute", left: -24 }}>
                <Cursor size={32} color={accent} />
              </div>
            )}
            <RecapCover
              game={entry.game}
              width={grid.cover}
              height={Math.round((grid.cover * 4) / 3)}
              radius={0}
            />
            <div className={"min-w-0 flex-1"}>
              <div
                className={"line-clamp-3"}
                style={{ ...bitType(grid.text, RPG.white), lineHeight: 0.9 }}
              >
                {entry.game?.name ?? "-"}
              </div>
              {entry.time && (
                <div
                  style={{ ...bitType(grid.text, RPG.label), marginTop: 10 }}
                >
                  {entry.time}
                </div>
              )}
            </div>
          </div>
        ))}
      </Window>
    </div>
  );
}
