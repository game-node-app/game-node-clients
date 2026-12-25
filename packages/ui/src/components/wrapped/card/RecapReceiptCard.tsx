import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { RecapArt } from "#@/components/wrapped/card/RecapArt";
import {
  at,
  displayStyle,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import {
  formatRecapPlaytime,
  getRecapPlayedKey,
} from "#@/components/wrapped/card/recapHours";
import { useTranslation } from "@repo/locales";

/** Bar widths of the decorative barcode, in pixels. */
const BARS = Array.from(
  { length: 64 },
  (_, index) => 3 + ((index * 7) % 4) * 2,
);

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div
      className={"flex items-baseline justify-between"}
      style={{ gap: 24, padding: "11px 0" }}
    >
      <span
        className={"truncate min-w-0"}
        style={monoStyle(30, RECAP_COLORS.ink, false)}
      >
        {label}
      </span>
      <span
        className={"shrink-0 truncate"}
        style={{ ...monoStyle(30, RECAP_COLORS.ink), maxWidth: 430 }}
      >
        {value}
      </span>
    </div>
  );
}

/**
 * Receipt (Story): the period printed as a till slip laid over the art, one
 * line per game and the hours as the total.
 */
export function RecapReceiptCard(props: RecapCardProps) {
  const { periodText, username, figures, media } = props;
  const { t } = useTranslation();
  const { ranked, accent, art, extra, hours, genre, platform, change } =
    getRecapCardData(props, "receipt");
  const ink = RECAP_COLORS.ink;
  const dashed = { borderTop: `4px dashed ${ink}55`, margin: "28px 0" };

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{
        background: media?.video ? "transparent" : RECAP_COLORS.ground,
        color: ink,
      }}
    >
      <RecapArt
        template={"receipt"}
        media={media}
        art={art}
        scrim={`${RECAP_COLORS.ground}66`}
      />

      <div
        className={"flex items-center justify-center"}
        style={at(0, 0, 1080, 1920)}
      >
        <div
          style={{
            width: 860,
            padding: "60px 56px 48px",
            background: RECAP_COLORS.cream,
            borderTop: `18px solid ${accent}`,
            boxShadow: `0 40px 90px ${RECAP_COLORS.ink}99`,
          }}
        >
          {/* Always the dark-lettered wordmark: the paper is light under every theme. */}
          <GameNodeLogo
            onLight
            className={""}
            style={{ display: "block", width: 260, margin: "0 auto 16px" }}
          />
          <div
            style={{
              ...monoStyle(26, ink, false),
              textAlign: "center",
              marginTop: 12,
            }}
          >
            {t("mobile.wrapped.card.wrapped")} · {periodText}
          </div>
          {username && (
            <div
              className={"truncate"}
              style={{
                ...monoStyle(26, ink),
                textAlign: "center",
                marginTop: 6,
              }}
            >
              @{username}
            </div>
          )}

          <div style={dashed} />
          {ranked.slice(0, 5).map(({ game, seconds }, index) => (
            <Row
              key={game?.id ?? index}
              label={`${index + 1}. ${game?.name ?? "-"}`}
              value={formatRecapPlaytime(seconds, props.custom)}
            />
          ))}

          <div style={dashed} />
          <Row
            label={t(getRecapPlayedKey(props.custom), {
              count: figures.games,
            })}
            value={`${figures.games}`}
          />
          <Row label={t("mobile.wrapped.card.topGenre")} value={genre} />
          <Row label={t("mobile.wrapped.card.topPlatform")} value={platform} />
          {extra && <Row label={t(extra.labelKey)} value={extra.value} />}
          {change != null && (
            <Row
              label={t("mobile.wrapped.custom.showComparison")}
              value={`${change > 0 ? "▲" : change < 0 ? "▼" : "–"} ${Math.abs(change)}%`}
            />
          )}

          <div style={dashed} />
          <div className={"flex items-baseline justify-between"}>
            <span style={monoStyle(44, ink)}>
              {props.custom?.hideHours
                ? t("mobile.wrapped.card.gamesPlayed")
                : t("mobile.wrapped.card.total")}
            </span>
            <span style={displayStyle(120, ink)}>{hours}</span>
          </div>

          <div
            className={"flex justify-center"}
            style={{ gap: 5, marginTop: 40, height: 90 }}
          >
            {BARS.map((width, index) => (
              <span key={index} style={{ width, background: ink }} />
            ))}
          </div>
          <div
            style={{
              ...monoStyle(22, ink, false),
              textAlign: "center",
              marginTop: 18,
            }}
          >
            {t("mobile.wrapped.card.madeOn")}
          </div>
        </div>
      </div>
    </div>
  );
}
