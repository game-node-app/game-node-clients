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
import { fitLine } from "#@/components/wrapped/card/recapInk";
import { getRecapMediaRect } from "#@/components/wrapped/card/recapMedia";
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import { formatRecapChange } from "#@/components/wrapped/util/recapFigures";
import { useTranslation } from "@repo/locales";
import type { CSSProperties, ReactNode } from "react";

// theme-exempt: recap export card artwork (a late-90s desktop, fixed palette)
export const DESKTOP = {
  wallpaper: "#0E7C7B",
  dither: "#FFFFFF14",
  face: "#C6C3BD",
  light: "#FFFFFF",
  shade: "#85827C",
  dark: "#141414",
  sheet: "#FFFFFF",
  idle: "#6F6C66",
  idleEnd: "#98948D",
  idleText: "#F3F1EC",
  time: "#5F5C57",
  folder: "#E8C15A",
  folderShade: "#B98F2E",
  alert: "#F7D648",
} as const;

const FONT = "'Recap Pixel', 'Recap Mono', monospace";
/** Every VT323 character is this wide, in em. */
const CHAR_WIDTH = 0.4;
const TITLE_HEIGHT = 62;
const MENU_HEIGHT = 46;
/** Bevel and padding around what a window holds. */
const EDGE = 12;

export const text = (size: number, color: string = DESKTOP.dark): CSSProperties => ({
  fontFamily: FONT,
  fontSize: size,
  lineHeight: 1.05,
  color,
});

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Layout {
  icons: { x: number; y: number; size: number }[];
  hero: Box & { max: number };
  ranking: Box;
  /** The front dialog; the others trail behind it by `step`. */
  alert: Box & { step: [number, number] };
  taskbar: { y: number; width: number; height: number; tasks: number };
  back: Box;
}

const LAYOUTS: Record<RecapCardProps["format"], Layout> = {
  story: {
    icons: [
      { x: 10, y: 40, size: 108 },
      { x: 10, y: 216, size: 108 },
      { x: 886, y: 640, size: 108 },
    ],
    hero: { x: 36, y: 548, width: 820, height: 472, max: 240 },
    ranking: { x: 92, y: 990, width: 952, height: 566 },
    alert: { x: 312, y: 1654, width: 660, height: 150, step: [32, 28] },
    taskbar: { y: 1820, width: 1080, height: 100, tasks: 1 },
    back: { x: 32, y: 32, width: 1016, height: 1758 },
  },
  feed: {
    icons: [
      { x: 8, y: 22, size: 88 },
      { x: 8, y: 176, size: 88 },
    ],
    hero: { x: 32, y: 366, width: 730, height: 424, max: 205 },
    ranking: { x: 786, y: 28, width: 784, height: 558 },
    alert: { x: 968, y: 654, width: 602, height: 138, step: [30, 24] },
    taskbar: { y: 808, width: 1600, height: 92, tasks: 3 },
    back: { x: 28, y: 24, width: 1544, height: 758 },
  },
  post: {
    icons: [
      { x: 10, y: 34, size: 100 },
      { x: 10, y: 204, size: 100 },
    ],
    hero: { x: 32, y: 412, width: 628, height: 420, max: 190 },
    ranking: { x: 118, y: 804, width: 1050, height: 436 },
    alert: { x: 678, y: 604, width: 502, height: 150, step: [14, 32] },
    taskbar: { y: 1252, width: 1200, height: 98, tasks: 2 },
    back: { x: 32, y: 28, width: 1136, height: 1196 },
  },
};

/** The two-tone bevel every raised (or sunken) surface is made of. */
export const bevel = (sunken: boolean = false): CSSProperties => {
  const [top, bottom] = sunken
    ? [DESKTOP.shade, DESKTOP.light]
    : [DESKTOP.light, DESKTOP.dark];

  return {
    borderStyle: "solid",
    borderWidth: 4,
    borderColor: `${top} ${bottom} ${bottom} ${top}`,
  };
};

/** A title bar button; the glyph is drawn, so it never depends on the font. */
function Control({ kind }: { kind: "min" | "max" | "close" }) {
  return (
    <div
      className={"relative shrink-0"}
      style={{ width: 44, height: 40, background: DESKTOP.face, ...bevel() }}
    >
      <svg
        viewBox={"0 0 18 16"}
        shapeRendering={"crispEdges"}
        fill={DESKTOP.dark}
      >
        {kind === "min" && <path d={"M4 11h8v2H4z"} />}
        {kind === "max" && (
          <path d={"M3 2h12v12H3zM4 5v8h10V5z"} fillRule={"evenodd"} />
        )}
        {kind === "close" && (
          <path
            d={
              "M4 3h2v1h1v1h1v1h2V5h1V4h1V3h2v1h-1v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h1v1h-2v-1h-1v-1h-1v-1H8v1H7v1H6v1H4v-1h1v-1h1v-1h1V9h1V7H7V6H6V5H5V4H4z"
            }
          />
        )}
      </svg>
    </div>
  );
}

export function Window({
  x,
  y,
  width,
  height,
  title,
  accent,
  menu,
  children,
}: Box & {
  title: string;
  /** Color of the title bar; without one the window is not the active one. */
  accent?: string;
  /** Words of the menu bar, separated by spaces. */
  menu?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={"flex flex-col"}
      style={{
        ...at(x, y, width, height),
        boxSizing: "border-box",
        background: DESKTOP.face,
        padding: 4,
        ...bevel(),
      }}
    >
      <div
        className={"flex shrink-0 items-center"}
        style={{
          height: TITLE_HEIGHT - 8,
          padding: "0 6px 0 16px",
          gap: 6,
          background: accent
            ? `linear-gradient(90deg, ${accent}, ${accent}A6)`
            : `linear-gradient(90deg, ${DESKTOP.idle}, ${DESKTOP.idleEnd})`,
        }}
      >
        <div
          className={"min-w-0 flex-1 truncate"}
          style={text(40, accent ? DESKTOP.dark : DESKTOP.idleText)}
        >
          {title}
        </div>
        <Control kind={"min"} />
        <Control kind={"max"} />
        <Control kind={"close"} />
      </div>
      {menu && (
        <div
          className={"flex shrink-0 items-center"}
          style={{ height: MENU_HEIGHT, padding: "0 14px", gap: 30 }}
        >
          {menu.split(" ").map((word) => (
            <span key={word} style={text(34)}>
              <span style={{ textDecoration: "underline" }}>{word[0]}</span>
              {word.slice(1)}
            </span>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}

/** Pixel drawings, so the icons stay sharp at the export size. */
function IconArt({ kind }: { kind: "games" | "trash" | "zip" }) {
  if (kind === "trash") {
    return (
      <svg viewBox={"0 0 24 20"} shapeRendering={"crispEdges"}>
        <path d={"M9 0h6v2h5v3H4V2h5z"} fill={DESKTOP.dark} />
        <path d={"M5 3h14v1H5z"} fill={DESKTOP.face} />
        <path d={"M5 6h14l-1 14H6z"} fill={DESKTOP.face} />
        <path
          d={"M8 8h2v10H8zM11 8h2v10h-2zM14 8h2v10h-2z"}
          fill={DESKTOP.shade}
        />
      </svg>
    );
  }

  return (
    <svg viewBox={"0 0 24 20"} shapeRendering={"crispEdges"}>
      <path d={"M1 2h8l2 3h12v14H1z"} fill={DESKTOP.folderShade} />
      <path d={"M2 6h20v12H2z"} fill={DESKTOP.folder} />
      {kind === "games" ? (
        <>
          <path d={"M7 10h10v5h-3v-2h-4v2H7z"} fill={DESKTOP.dark} />
          <path d={"M8 11h2v1H8zM14 11h2v1h-2z"} fill={DESKTOP.sheet} />
        </>
      ) : (
        <>
          <path
            d={
              "M11 5h1v1h-1zM12 6h1v1h-1zM11 7h1v1h-1zM12 8h1v1h-1zM11 9h1v1h-1zM12 10h1v1h-1z"
            }
            fill={DESKTOP.dark}
          />
          <path d={"M10 11h4v5h-4z"} fill={DESKTOP.dark} />
          <path d={"M11 12h2v2h-2z"} fill={DESKTOP.face} />
        </>
      )}
    </svg>
  );
}

const ICONS = [
  { kind: "games", label: "mobile.wrapped.card.desktop.myGames" },
  { kind: "trash", label: "mobile.wrapped.card.desktop.trash" },
  { kind: "zip", label: "mobile.wrapped.card.desktop.sleep" },
] as const;

/** Teal wallpaper with a dithered grain. */
export const wallpaper: CSSProperties = {
  backgroundColor: DESKTOP.wallpaper,
  backgroundImage: `radial-gradient(${DESKTOP.dither} 1.5px, transparent 2px)`,
  backgroundSize: "10px 10px",
};

export function Icons({ icons }: { icons: Layout["icons"] }) {
  const { t } = useTranslation();

  return icons.map(({ x, y, size }, index) => {
    const icon = ICONS[index]!;
    return (
      <div
        key={icon.kind}
        className={"flex flex-col items-center"}
        style={{ ...at(x, y, 160), gap: 4 }}
      >
        <div style={{ width: size }}>
          <IconArt kind={icon.kind} />
        </div>
        <div className={"whitespace-nowrap"} style={text(34, DESKTOP.sheet)}>
          {t(icon.label)}
        </div>
      </div>
    );
  });
}

/** `phoenix_wright.bmp`, from the game's name. */
export function toFileName(name: string): string {
  const file = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28)
    .replace(/_+$/, "");
  return `${file || "wrapped"}.bmp`;
}

export function Taskbar({
  taskbar,
  tasks,
  tray,
}: {
  taskbar: Layout["taskbar"];
  tasks: string[];
  tray: string;
}) {
  const { y, width, height } = taskbar;

  return (
    <div
      className={"flex items-stretch"}
      style={{
        ...at(0, y, width, height),
        boxSizing: "border-box",
        background: DESKTOP.face,
        borderTop: `4px solid ${DESKTOP.light}`,
        padding: 8,
        gap: 10,
      }}
    >
      <div
        className={"flex shrink-0 items-center"}
        style={{ ...bevel(), padding: "0 16px" }}
      >
        <GameNodeLogo onLight style={{ height: height - 40, width: "auto" }} />
      </div>
      {tasks.slice(0, taskbar.tasks).map((task, index) => (
        <div
          key={task}
          className={"flex min-w-0 flex-1 items-center"}
          style={{ ...bevel(index === 0), padding: "0 14px" }}
        >
          <span className={"truncate"} style={text(34)}>
            {task}
          </span>
        </div>
      ))}
      <div
        className={"flex shrink-0 items-center"}
        style={{ ...bevel(true), padding: "0 16px", maxWidth: width * 0.56 }}
      >
        <span className={"truncate"} style={text(34)}>
          {tray}
        </span>
      </div>
    </div>
  );
}

/** The hours, with the top game's share as the progress of a file copy. */
function Hero({
  box,
  title,
  accent,
  hours,
  played,
  topName,
  share,
}: {
  box: Layout["hero"];
  title: string;
  accent: string;
  hours: string;
  played: string;
  topName: string;
  share: number | null;
}) {
  const { t } = useTranslation();
  const inner = box.width - 100;

  return (
    <Window {...box} title={title} accent={accent}>
      <div
        className={"flex flex-1 flex-col items-center justify-center"}
        style={{ gap: 4 }}
      >
        <div
          style={{
            ...text(fitLine(hours, inner, box.max, CHAR_WIDTH)),
            lineHeight: 0.8,
            whiteSpace: "nowrap",
          }}
        >
          {hours}
        </div>
        <div
          className={"whitespace-nowrap"}
          style={text(fitLine(played, inner, 48, CHAR_WIDTH))}
        >
          {played}
        </div>
      </div>
      {share != null && (
        <div style={{ padding: "0 32px 36px" }}>
          <div
            className={"flex justify-between"}
            style={{ ...text(38), gap: 24 }}
          >
            <span className={"min-w-0 truncate"}>{topName}</span>
            <span className={"shrink-0"}>
              {t("mobile.wrapped.card.topGameShare", { percent: share })}
            </span>
          </div>
          <div
            style={{
              ...bevel(true),
              marginTop: 8,
              padding: 4,
              background: DESKTOP.sheet,
            }}
          >
            <div
              style={{
                width: `${share}%`,
                height: 34,
                backgroundImage: `repeating-linear-gradient(90deg, ${accent} 0 20px, transparent 20px 25px)`,
              }}
            />
          </div>
        </div>
      )}
    </Window>
  );
}

/** The ranking as a file list, the top game selected. */
function Ranking({
  box,
  accent,
  rows,
  facts,
  hideHours,
}: {
  box: Box;
  accent: string;
  rows: {
    key: number;
    game: RecapCardProps["games"][number] | undefined;
    time: string;
  }[];
  facts: string[];
  hideHours: boolean;
}) {
  const { t } = useTranslation();
  const header = 48;
  const status = 58;
  // Five rows fill the list, whatever the height of the window.
  const row = Math.floor(
    (box.height - TITLE_HEIGHT - header - status - 22) / 5,
  );
  const cell = { ...bevel(), padding: "0 14px", ...text(34) };

  return (
    <Window {...box} title={"C:\\ranking"}>
      <div className={"flex shrink-0"} style={{ height: header }}>
        <div className={"flex-1"} style={cell}>
          {t("mobile.wrapped.card.desktop.name")}
        </div>
        {!hideHours && (
          <div style={{ ...cell, width: 210 }}>
            {t("mobile.wrapped.card.desktop.time")}
          </div>
        )}
      </div>
      <div
        className={"flex-1 overflow-hidden"}
        style={{ background: DESKTOP.sheet, ...bevel(true) }}
      >
        {rows.map(({ key, game, time }, index) => (
          <div
            key={key}
            className={"flex items-center"}
            style={{
              height: row,
              gap: 18,
              padding: "0 12px",
              background: index === 0 ? accent : undefined,
            }}
          >
            <RecapCover
              game={game}
              width={Math.round((row - 10) * 0.75)}
              height={row - 10}
              radius={0}
            />
            <div className={"min-w-0 flex-1 truncate"} style={text(44)}>
              {game?.name ?? "-"}
            </div>
            <div style={{ ...text(42), width: hideHours ? 0 : 184 }}>
              {time}
            </div>
          </div>
        ))}
      </div>
      <div
        className={"flex shrink-0"}
        style={{ height: status, gap: 6, paddingTop: 6 }}
      >
        {facts.map((fact) => (
          <div
            key={fact}
            className={"flex min-w-0 flex-1 items-center"}
            style={{ ...bevel(true), padding: "0 12px" }}
          >
            <span className={"truncate"} style={text(34)}>
              {fact}
            </span>
          </div>
        ))}
      </div>
    </Window>
  );
}

const TRAIL = 3;

/** An alert that keeps coming back, and the pointer about to dismiss it. */
function Alerts({ box, accent }: { box: Layout["alert"]; accent: string }) {
  const { t } = useTranslation();
  const { step, ...front } = box;
  const message = t("mobile.wrapped.card.desktop.grass");
  const size = fitLine(message, box.width - 246, 44, CHAR_WIDTH);

  return (
    <>
      {Array.from({ length: TRAIL + 1 }, (_, index) => {
        const behind = TRAIL - index;
        return (
          <Window
            key={index}
            {...front}
            x={front.x - step[0] * behind}
            y={front.y - step[1] * behind}
            title={t("mobile.wrapped.card.desktop.warning")}
            accent={behind ? undefined : accent}
          >
            <div
              className={"flex flex-1 items-center"}
              style={{ padding: "0 18px", gap: 18 }}
            >
              <svg
                viewBox={"0 0 24 21"}
                shapeRendering={"crispEdges"}
                className={"shrink-0"}
                style={{ width: 58 }}
              >
                <path
                  d={
                    "M11 0h2v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2h1v3H2v-3h1v-2h1v-2h1v-2h1v-2h1V8h1V6h1V4h1V2h1z"
                  }
                  fill={DESKTOP.dark}
                />
                <path
                  d={
                    "M11 3h2v2h1v2h1v2h1v2h1v2h1v2h1v2h1v2H4v-2h1v-2h1v-2h1v-2h1V9h1V7h1V5h1z"
                  }
                  fill={DESKTOP.alert}
                />
                <path d={"M11 7h2v6h-2zM11 15h2v2h-2z"} fill={DESKTOP.dark} />
              </svg>
              <div className={"min-w-0 flex-1 truncate"} style={text(size)}>
                {message}
              </div>
              <div
                className={"flex shrink-0 items-center justify-center"}
                style={{ width: 100, height: 58, ...bevel(), ...text(38) }}
              >
                OK
              </div>
            </div>
          </Window>
        );
      })}
      <svg
        viewBox={"0 0 12 19"}
        shapeRendering={"crispEdges"}
        style={at(box.x + box.width - 58, box.y + box.height - 40, 42)}
      >
        <path
          d={
            "M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H7v2h1v2h1v2H7v-2H6v-2H5v-1H4v1H3v1H2v1H1v1H0z"
          }
          fill={DESKTOP.dark}
        />
        <path
          d={
            "M1 2h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H6v3h1v2h1v1H7v-2H6v-2H5v-1H4v1H3v1H2v1H1z"
          }
          fill={DESKTOP.sheet}
        />
      </svg>
    </>
  );
}

/**
 * Desktop 2000: the period as a late-90s desktop left in a mess, with the art
 * in an image viewer, the hours in a program and the games as a file list.
 */
export function RecapDesktopCard(props: RecapCardProps) {
  const { format, username, periodText, figures, custom } = props;
  const { t } = useTranslation();
  const { ranked, top, accent, art, extra, hours, genre, platform, change } =
    getRecapCardData(props, "desktop");
  const layout = LAYOUTS[format];
  const rect = getRecapMediaRect("desktop", format);
  const hideHours = !!custom?.hideHours;

  const artFile = toFileName(art.game?.name ?? "");
  const program = t(
    hideHours
      ? "mobile.wrapped.card.desktop.gamesFile"
      : "mobile.wrapped.card.desktop.hoursFile",
  );
  const played = t(getRecapPlayedKey(custom), { count: figures.games });
  const facts = [
    genre,
    platform,
    extra ? `${t(extra.labelKey)}: ${extra.value}` : "-",
  ].filter((fact) => fact !== "-");

  return (
    <RecapStage
      card={props}
      template={"desktop"}
      color={DESKTOP.wallpaper}
      ground={
        <div className={"absolute inset-0"} style={wallpaper}>
          <Icons icons={layout.icons} />
          <Window
            x={rect.x - EDGE}
            y={rect.y - TITLE_HEIGHT - MENU_HEIGHT - EDGE}
            width={rect.width + EDGE * 2}
            height={rect.height + TITLE_HEIGHT + MENU_HEIGHT + EDGE * 2}
            title={artFile}
            menu={t("mobile.wrapped.card.desktop.menu")}
          >
            <div
              className={"flex-1"}
              style={{ ...bevel(true), marginTop: 0 }}
            />
          </Window>
        </div>
      }
    >
      <Hero
        box={layout.hero}
        title={program}
        accent={accent}
        hours={hours}
        played={
          change == null ? played : `${played} (${formatRecapChange(change)})`
        }
        topName={top?.game?.name ?? "-"}
        share={figures.games > 1 ? figures.topGameSharePercent : null}
      />
      <Ranking
        box={layout.ranking}
        accent={accent}
        hideHours={hideHours}
        rows={ranked.slice(0, 5).map(({ game, seconds }, index) => ({
          key: game?.id ?? index,
          game,
          time: formatRecapPlaytime(seconds, custom),
        }))}
        facts={facts}
      />
      <Alerts box={layout.alert} accent={accent} />
      <Taskbar
        taskbar={layout.taskbar}
        tasks={[program, "C:\\ranking", artFile]}
        tray={username ? `@${username} · ${periodText}` : periodText}
      />
    </RecapStage>
  );
}

/** Columns and rows that fill the folder with however many games there are. */
function getFolderGrid(count: number, format: RecapCardProps["format"]) {
  const columns = {
    story: count <= 1 ? 1 : count <= 6 ? 2 : 3,
    feed: count <= 6 ? Math.max(count, 1) : Math.ceil(count / 2),
    post: count <= 1 ? 1 : count <= 4 ? 2 : count <= 9 ? 3 : 4,
  }[format];
  return { columns, rows: Math.max(Math.ceil(count / columns), 1) };
}

/** Back side: the games the front leaves out, as the files of a folder. */
export function RecapDesktopBackCard(props: RecapBackProps) {
  const { format, username, periodText, figures, custom } = props;
  const { t } = useTranslation();
  const { accent } = getRecapCardData(props, "desktop");
  const { back, taskbar } = LAYOUTS[format];
  const entries = getRecapBackEntries(props);
  const { columns, rows } = getFolderGrid(entries.length, format);
  const folder = `C:\\${t("mobile.wrapped.card.desktop.myGames")}`;

  const gap = 16;
  const status = 58;
  const labelHeight = entries.some(({ time }) => time) ? 92 : 50;
  const sheet = {
    width: back.width - 48,
    height: back.height - TITLE_HEIGHT - MENU_HEIGHT - status - 52,
  };
  const cell = Math.floor((sheet.width - gap * (columns - 1)) / columns);
  const cover = Math.floor(
    Math.min(
      cell - 20,
      ((sheet.height - gap * (rows - 1)) / rows - labelHeight) * 0.75,
      560,
    ),
  );

  return (
    <div className={"relative w-full h-full overflow-hidden"} style={wallpaper}>
      <Window
        {...back}
        title={folder}
        accent={accent}
        menu={t("mobile.wrapped.card.desktop.menu")}
      >
        <div
          className={
            "grid flex-1 content-evenly justify-center overflow-hidden"
          }
          style={{
            background: DESKTOP.sheet,
            columnGap: gap,
            gridTemplateColumns: `repeat(${columns}, ${cell}px)`,
            ...bevel(true),
          }}
        >
          {entries.map(({ gameId, game, time }) => (
            <div key={gameId} className={"flex min-w-0 flex-col items-center"}>
              <RecapCover
                game={game}
                width={cover}
                height={Math.round(cover / 0.75)}
                radius={0}
              />
              <div
                className={"w-full truncate text-center"}
                style={{ ...text(36), marginTop: 8 }}
              >
                {game?.name}
              </div>
              {time && <div style={text(36, DESKTOP.time)}>{time}</div>}
            </div>
          ))}
        </div>
        <div
          className={"flex shrink-0"}
          style={{ height: status, gap: 6, paddingTop: 6 }}
        >
          {[
            t("mobile.wrapped.card.backTitle"),
            t(getRecapPlayedKey(custom), { count: figures.games }),
          ].map((label, index) => (
            <div
              key={label}
              className={`flex items-center ${index ? "shrink-0" : "flex-1"}`}
              style={{ ...bevel(true), ...text(36), padding: "0 16px" }}
            >
              {label}
            </div>
          ))}
        </div>
      </Window>
      <Taskbar
        taskbar={taskbar}
        tasks={[folder]}
        tray={username ? `@${username} · ${periodText}` : periodText}
      />
    </div>
  );
}
