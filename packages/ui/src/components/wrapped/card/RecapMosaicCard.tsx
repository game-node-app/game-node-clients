import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { RecapChange } from "#@/components/wrapped/card/RecapChange";
import {
  hasRecapMedia,
  RecapMediaLayer,
} from "#@/components/wrapped/card/RecapMediaLayer";
import {
  RecapBackdrop,
  RecapCover,
} from "#@/components/wrapped/card/RecapCover";
import { pickBackdropImage } from "#@/components/wrapped/card/recapBackdropImages";
import {
  at,
  displayStyle,
  formatHours,
  formatPlaytime,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import {
  getRankedGames,
  type RecapCardProps,
} from "#@/components/wrapped/card/recapCardTypes";
import {
  getBackdropBlur,
  getBackdropOpacity,
  getRecapAccent,
  pickBackdropGame,
  RECAP_BACKDROP_BLUR,
  RECAP_BACKDROP_OPACITY,
} from "#@/components/wrapped/card/recapCustomization";
import {
  getPlatformIconName,
  getPlatformShortName,
} from "#@/components/wrapped/util/recapPlatform";
import { getServerStoredIcon } from "#@/util";
import { useTranslation } from "@repo/locales";
import type { CSSProperties, ReactNode } from "react";

const TRUNCATE: CSSProperties = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

/** Mosaic grid: 8 x 4 tiles of 200 x 225 cover the 1600 x 900 card. */
const COLS = 8;
const ROWS = 4;
const TILE_W = 200;
const TILE_H = 225;

/** Right glass panel: a ranked ledger of the top 5, then a stat strip. */
const PANEL = { x: 700, y: 56, w: 844, h: 788, pad: 32 } as const;
const INNER_W = PANEL.w - 2 * PANEL.pad; // 780
const HERO_H = 156;
const ROW_H = 98;
const LINE_H = 2;
const STATS_H = 150;
const STATS_Y = PANEL.h - PANEL.pad - STATS_H; // 606
const STAT_W = Math.floor(INNER_W / 3); // 260
const STAT_PAD = 28;
const STAT_INNER = STAT_W - STAT_PAD - 12;
/** Right block of each row: the time and its bar against the top game. */
const RIGHT_X = 540;
const RIGHT_W = INNER_W - RIGHT_X;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Display font size that keeps `text` whole in `width`: on one line when it
 * fits at a decent size, otherwise on up to two lines (the longest word must
 * still fit a line). Never needs an ellipsis above the minimum size.
 */
function fitWrapSize(
  text: string,
  width: number,
  max: number,
  min: number,
): number {
  const em = 0.58;
  const length = Math.max(text.length, 1);
  const longest = Math.max(...text.split(/\s+/).map((word) => word.length), 1);
  const single = width / (em * length);
  const multi = Math.min((width * 1.8) / (em * length), width / (em * longest));
  return Math.floor(clamp(Math.max(single, multi), min, max));
}

function Stat({
  index,
  label,
  children,
}: {
  index: number;
  label: string;
  children: ReactNode;
}) {
  const left = index * STAT_W;
  return (
    <div style={at(PANEL.pad + left, STATS_Y, STAT_W, STATS_H)}>
      {index > 0 && (
        <div
          style={{
            ...at(0, 16, LINE_H, STATS_H - 16),
            background: RECAP_COLORS.hairline,
          }}
        />
      )}
      <div
        style={{
          ...at(index > 0 ? STAT_PAD : 0, 26, STAT_INNER),
          ...monoStyle(16, RECAP_COLORS.muted),
          ...TRUNCATE,
        }}
      >
        {label}
      </div>
      <div
        style={{
          ...at(index > 0 ? STAT_PAD : 0, 62, STAT_INNER, 80),
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        {children}
      </div>
    </div>
  );
}

function ChipValue({
  text,
  width,
  color = RECAP_COLORS.cream,
}: {
  text: string;
  width: number;
  color?: string;
}) {
  return (
    <span
      style={{
        ...displayStyle(fitWrapSize(text, width, 56, 24), color),
        lineHeight: 1.05,
        minWidth: 0,
        maxWidth: width,
        overflow: "hidden",
        display: "-webkit-box",
        WebkitBoxOrient: "vertical",
        WebkitLineClamp: 2,
        overflowWrap: "normal",
      }}
    >
      {text}
    </span>
  );
}

/**
 * Feed "Mosaico" (1600x900): a dimmed wall of cover art behind the hours on
 * the left and a glass panel with the top 3 games and three stat chips.
 */
export function RecapMosaicCard({
  username,
  periodText,
  summary,
  figures,
  games,
  custom,
  media,
}: RecapCardProps) {
  const { t } = useTranslation();
  const ranked = getRankedGames(summary, games);
  const accent = getRecapAccent(custom);
  const change = custom?.showComparison ? figures.changePercent : null;

  const hoursText = `${formatHours(figures.hours)}h`;
  const hoursSize = Math.min(
    270,
    Math.floor(540 / (0.52 * Math.max(hoursText.length, 1))),
  );

  const name = (username ?? "").trim().toUpperCase();
  const wrapped = t("mobile.wrapped.card.wrapped").toUpperCase();
  const nameLabel = name ? `${name} · ${wrapped}` : wrapped;
  const nameLabelSize = Math.floor(
    Math.min(22, 564 / (0.66 * Math.max(nameLabel.length, 1))),
  );
  const periodSize = Math.floor(
    Math.min(22, 192 / (0.66 * Math.max(periodText.length, 1))),
  );

  const caption = t("mobile.wrapped.card.playedAcross", {
    count: figures.games,
  });

  const platformName = getPlatformShortName(summary.topPlatform?.name) ?? "-";
  const platformIcon = getPlatformIconName(summary.topPlatform?.name);
  const genreName = summary.topGenre?.name ?? "-";

  // The caption hugs the hours, and the whole block is centred between the
  // logo and the footer so a short block leaves no hole above the footer.
  const captionY = 196 + Math.round(hoursSize * 0.92) + 28;
  const changeY = captionY + 70;
  const blockBottom = change != null ? changeY + 32 : captionY + 52;
  const dy = Math.max(0, Math.round(483 - (blockBottom - 152) / 2 - 152));

  const top5 = ranked.slice(0, 5);
  const topSeconds = Math.max(top5[0]?.seconds ?? 0, 1);

  // The cover wall is the default; a game or image picked by the user is
  // drawn as the blurred backdrop instead, like in the other templates.
  const customBackdrop =
    custom?.backdropGameId != null || custom?.backdropImageUrl != null;
  const backdropGame = pickBackdropGame(ranked, custom);
  const backdropImage = pickBackdropImage(backdropGame, custom);
  const backdropBlur = getBackdropBlur(RECAP_BACKDROP_BLUR.mosaic, custom);

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : RECAP_COLORS.ground,
        color: RECAP_COLORS.cream,
      }}
    >
      {hasRecapMedia(media) ? (
        <RecapMediaLayer media={media} template={"mosaic"} />
      ) : (
        <>
          <div
            style={{
              ...at(0, 0, COLS * TILE_W, ROWS * TILE_H),
              filter: `blur(${backdropBlur}px)`,
              opacity: getBackdropOpacity(
                RECAP_BACKDROP_OPACITY.mosaic,
                custom,
              ),
            }}
          >
            {customBackdrop ? (
              <RecapBackdrop game={backdropGame} imageUrl={backdropImage} />
            ) : null}
            {customBackdrop
              ? null
              : Array.from({ length: COLS * ROWS }, (_, index) => {
                  const col = index % COLS;
                  const row = Math.floor(index / COLS);
                  const entry =
                    ranked.length > 0
                      ? ranked[(col + row * 3) % ranked.length]
                      : undefined;
                  return (
                    <div key={index} style={at(col * TILE_W, row * TILE_H)}>
                      <RecapCover
                        game={entry?.game}
                        width={TILE_W}
                        height={TILE_H}
                        radius={0}
                      />
                    </div>
                  );
                })}
          </div>
          <div
            className={"absolute inset-0"}
            style={{ background: RECAP_COLORS.ground, opacity: 0.6 }}
          />
          <div
            className={"absolute inset-0"}
            style={{
              background: `linear-gradient(to right, ${accent}, transparent 70%)`,
              opacity: 0.3,
            }}
          />
          <div
            className={"absolute inset-0"}
            style={{
              background: `linear-gradient(to right, ${RECAP_COLORS.ground}, transparent 45%)`,
              opacity: 0.7,
            }}
          />
        </>
      )}

      <div style={at(56, 60)}>
        <GameNodeLogo style={{ width: 201 }} />
      </div>
      <div
        style={{
          ...at(314, 54, undefined, 52),
          boxSizing: "border-box",
          maxWidth: 232,
          display: "flex",
          alignItems: "center",
          padding: "0 20px",
          borderRadius: 999,
          background: RECAP_COLORS.ink,
          border: `2px solid ${RECAP_COLORS.hairline}`,
          ...monoStyle(periodSize, RECAP_COLORS.cream),
          whiteSpace: "nowrap",
        }}
      >
        {periodText}
      </div>

      <div
        style={{
          ...at(56, 152 + dy, 564),
          ...monoStyle(nameLabelSize, RECAP_COLORS.cream),
          ...TRUNCATE,
        }}
      >
        {nameLabel}
      </div>

      <div
        style={{
          ...at(48, 196 + dy, 580),
          ...displayStyle(hoursSize, accent),
          letterSpacing: "-0.04em",
          whiteSpace: "nowrap",
        }}
      >
        {hoursText}
      </div>
      <div
        style={{
          ...at(56, captionY + dy, 520),
          ...displayStyle(46, RECAP_COLORS.cream, 600),
          letterSpacing: "-0.02em",
          lineHeight: 1.05,
          textWrap: "balance",
        }}
      >
        {caption}
      </div>
      {change != null && (
        <RecapChange
          percent={change}
          size={22}
          style={{ ...at(56, changeY + dy), width: "fit-content" }}
        />
      )}

      <div style={{ ...at(56, 826), ...monoStyle(18, RECAP_COLORS.dim) }}>
        {t("mobile.wrapped.card.madeOn")}
      </div>

      <div
        style={{
          ...at(PANEL.x, PANEL.y, PANEL.w, PANEL.h),
          boxSizing: "border-box",
          borderRadius: 36,
          border: `2px solid ${RECAP_COLORS.hairline}`,
          overflow: "hidden",
        }}
      >
        <div
          className={"absolute inset-0"}
          style={{ background: RECAP_COLORS.panel, opacity: 0.88 }}
        />
        {(() => {
          return top5.map(({ game, seconds }, index) => {
            const hero = index === 0;
            const h = hero ? HERO_H : ROW_H;
            const top =
              PANEL.pad + (index > 0 ? HERO_H + (index - 1) * ROW_H : 0);
            const coverH = h - 16;
            const coverW = Math.round(coverH * 0.78);
            const nameX = 64 + coverW + 22;
            const nameW = RIGHT_X - 20 - nameX;
            const gameName = game?.name ?? "-";
            const nameSize = fitWrapSize(gameName, nameW, hero ? 44 : 32, 22);
            const share = Math.max(seconds / topSeconds, 0.04);
            return (
              <div key={game?.id ?? index}>
                {index > 0 && (
                  <div
                    style={{
                      ...at(PANEL.pad, top, INNER_W, LINE_H),
                      background: RECAP_COLORS.hairline,
                    }}
                  />
                )}
                <div style={at(PANEL.pad, top, INNER_W, h)}>
                  <div
                    style={{
                      ...at(0, 0, 52, h),
                      display: "flex",
                      alignItems: "center",
                      ...displayStyle(
                        hero ? 64 : 44,
                        hero ? accent : RECAP_COLORS.muted,
                      ),
                      letterSpacing: 0,
                      lineHeight: 1,
                    }}
                  >
                    {index + 1}
                  </div>
                  <div style={at(64, 8)}>
                    <RecapCover
                      game={game}
                      width={coverW}
                      height={coverH}
                      radius={hero ? 14 : 10}
                    />
                  </div>
                  <div
                    style={{
                      ...at(nameX, 0, nameW, h),
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{
                        ...displayStyle(nameSize, RECAP_COLORS.cream, 600),
                        letterSpacing: "-0.01em",
                        lineHeight: 1.05,
                        overflow: "hidden",
                        display: "-webkit-box",
                        WebkitBoxOrient: "vertical",
                        WebkitLineClamp: 2,
                        overflowWrap: "normal",
                      }}
                    >
                      {gameName}
                    </div>
                  </div>
                  <div
                    style={{
                      ...at(RIGHT_X, 0, RIGHT_W, h),
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      alignItems: "flex-end",
                      gap: 14,
                    }}
                  >
                    {!custom?.hideGameHours && (
                      <div
                        style={{
                          ...monoStyle(hero ? 30 : 24, accent),
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatPlaytime(seconds)}
                      </div>
                    )}
                    <div
                      style={{
                        width: "100%",
                        height: 10,
                        borderRadius: 5,
                        background: RECAP_COLORS.hairline,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.round(share * 100)}%`,
                          height: "100%",
                          borderRadius: 5,
                          background: accent,
                          opacity: hero ? 1 : 0.7,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          });
        })()}

        <div
          style={{
            ...at(PANEL.pad, STATS_Y, INNER_W, LINE_H),
            background: RECAP_COLORS.hairline,
          }}
        />
        <Stat index={0} label={t("mobile.wrapped.card.gamesPlayed")}>
          <ChipValue text={String(figures.games)} width={STAT_INNER} />
        </Stat>
        <Stat index={1} label={t("mobile.wrapped.card.topGenre")}>
          <ChipValue text={genreName} width={STAT_INNER} />
        </Stat>
        <Stat index={2} label={t("mobile.wrapped.card.topPlatform")}>
          {platformIcon ? (
            <img
              src={getServerStoredIcon(platformIcon)}
              alt={platformName}
              className={"shrink-0 pointer-events-none"}
              style={{ height: 64, maxWidth: STAT_INNER, objectFit: "contain" }}
            />
          ) : (
            <ChipValue text={platformName} width={STAT_INNER} />
          )}
        </Stat>
      </div>
    </div>
  );
}
