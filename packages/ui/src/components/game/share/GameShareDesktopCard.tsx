import {
  formatShareRating,
  type GameShareBlocks,
  type GameShareData,
} from "#@/components/game/share/gameShareModel";
import { useRecapArtFrameStyle } from "#@/components/wrapped/card/recapArtFrame";
import { RecapCardFonts } from "#@/components/wrapped/card/RecapCardFonts";
import { type ShareCardFormat } from "#@/components/wrapped/card/recapCardFormats";
import {
  RecapBackdrop,
  RecapCover,
} from "#@/components/wrapped/card/RecapCover";
import {
  bevel,
  DESKTOP,
  Icons,
  Taskbar,
  text,
  toFileName,
  wallpaper,
  Window,
} from "#@/components/wrapped/card/RecapDesktopCard";
import { fitLine } from "#@/components/wrapped/card/recapInk";
import { useTranslation } from "@repo/locales";

interface Props {
  data: GameShareData;
  visible: GameShareBlocks;
  format: ShareCardFormat;
  accent: string;
  imageUrl?: string;
  /** The person's own photo, shown instead of the game's art. */
  photoSrc?: string | null;
}

/** `viewer.tall` is its height when there are no hours to show below it. */
const LAYOUTS = {
  story: {
    icons: [
      { x: 10, y: 40, size: 108 },
      { x: 10, y: 216, size: 108 },
      { x: 886, y: 800, size: 108 },
    ],
    viewer: { x: 190, y: 40, width: 858, height: 720, tall: 1010 },
    hero: { x: 36, y: 700, width: 820, height: 420, max: 240 },
    info: { x: 92, y: 1090, width: 952, height: 690, cover: 300 },
    taskbar: { y: 1820, width: 1080, height: 100, tasks: 1 },
  },
  feed: {
    icons: [
      { x: 8, y: 22, size: 88 },
      { x: 8, y: 176, size: 88 },
    ],
    viewer: { x: 172, y: 24, width: 618, height: 440, tall: 764 },
    hero: { x: 32, y: 396, width: 730, height: 394, max: 205 },
    info: { x: 820, y: 28, width: 750, height: 758, cover: 260 },
    taskbar: { y: 808, width: 1600, height: 92, tasks: 3 },
  },
  post: {
    icons: [
      { x: 10, y: 34, size: 100 },
      { x: 10, y: 204, size: 100 },
    ],
    viewer: { x: 160, y: 28, width: 1008, height: 500, tall: 720 },
    hero: { x: 32, y: 470, width: 640, height: 320, max: 180 },
    info: { x: 130, y: 746, width: 1040, height: 494, cover: 220 },
    taskbar: { y: 1252, width: 1200, height: 98, tasks: 2 },
  },
};

/** Every VT323 character is this wide, in em. */
const CHAR_WIDTH = 0.4;

/**
 * The game as the Wrapped's late-90s desktop: its art in the image viewer, the
 * playtime in a program and everything else in the game's own window.
 */
export function GameShareDesktopCard({
  data,
  visible,
  format,
  accent,
  imageUrl,
  photoSrc,
}: Props) {
  const { t, i18n } = useTranslation();
  const frameStyle = useRecapArtFrameStyle();
  const layout = LAYOUTS[format];
  const artFile = toFileName(data.name);
  const program = t("mobile.wrapped.card.desktop.hoursFile");
  const hours = visible.playtime ? `${data.playtimeHours}h` : null;
  const folder = `C:\\${artFile.replace(/\.bmp$/, "")}`;
  const { tall, ...viewer } = layout.viewer;

  const facts = [
    visible.rating && data.rating != null
      ? [
          t("game.share.options.rating"),
          `${formatShareRating(data.rating, i18n?.language ?? "en")} / 5`,
        ]
      : null,
    visible.achievements && data.achievements
      ? [
          t("game.share.options.achievements"),
          `${data.achievements.obtained}/${data.achievements.total}`,
        ]
      : null,
  ].filter((fact): fact is string[] => !!fact);

  return (
    <div className={"relative w-full h-full overflow-hidden"} style={wallpaper}>
      <RecapCardFonts />
      <Icons icons={layout.icons} />
      <Window
        {...viewer}
        height={hours ? viewer.height : tall}
        title={artFile}
        menu={t("mobile.wrapped.card.desktop.menu")}
      >
        <div
          className={"relative flex-1 overflow-hidden"}
          style={{ background: DESKTOP.dark, ...bevel(true) }}
        >
          {photoSrc ? (
            <img
              src={photoSrc}
              alt={""}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                ...frameStyle,
              }}
            />
          ) : (
            <RecapBackdrop game={data.game} imageUrl={imageUrl} />
          )}
        </div>
      </Window>
      {hours && (
        <Window {...layout.hero} title={program} accent={accent}>
          <div className={"flex flex-1 flex-col items-center justify-center"}>
            <div
              style={{
                ...text(
                  fitLine(
                    hours,
                    layout.hero.width - 100,
                    layout.hero.max,
                    CHAR_WIDTH,
                  ),
                ),
                lineHeight: 0.8,
                whiteSpace: "nowrap",
              }}
            >
              {hours}
            </div>
            <div style={text(48)}>{t("game.share.card.hoursCaption")}</div>
          </div>
        </Window>
      )}
      <Window {...layout.info} title={folder}>
        <div
          className={"flex flex-1 overflow-hidden"}
          style={{
            padding: 28,
            gap: 32,
            background: DESKTOP.sheet,
            ...bevel(true),
          }}
        >
          <RecapCover
            game={data.game}
            width={layout.info.cover}
            height={Math.round(layout.info.cover / 0.75)}
            radius={0}
          />
          <div
            className={"flex min-w-0 flex-1 flex-col"}
            style={{ gap: 20, wordBreak: "break-word" }}
          >
            <div style={text(56)}>{data.name}</div>
            {data.credit && (
              <div style={text(34, DESKTOP.time)}>{data.credit}</div>
            )}
            <div
              className={"flex"}
              style={{
                flexDirection: format === "post" ? "row" : "column",
                gap: format === "post" ? 56 : 20,
              }}
            >
              {facts.map(([label, value]) => (
                <div key={label}>
                  <div style={text(34, DESKTOP.time)}>{label}</div>
                  <div style={text(56)}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {data.statusLabel && (
          <div
            className={"truncate"}
            style={{
              marginTop: 6,
              padding: "6px 16px",
              ...bevel(true),
              ...text(34),
            }}
          >
            {data.statusLabel}
          </div>
        )}
      </Window>
      <Taskbar
        taskbar={layout.taskbar}
        tasks={[program, folder, artFile]}
        tray={data.handle ?? "GameNode"}
      />
    </div>
  );
}
