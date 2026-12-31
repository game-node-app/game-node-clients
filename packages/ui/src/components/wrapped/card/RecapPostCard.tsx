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
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import { useTranslation } from "@repo/locales";

const NEXT_WIDTH = 257;

/**
 * Post (1200x1350), the shape social timelines show whole even two side by
 * side: the hours, the top game and the next four.
 */
export function RecapPostCard(props: RecapCardProps) {
  const { periodText, username, figures, custom, media } = props;
  const { t } = useTranslation();
  const { ranked, top, accent, art, extra, hours, genre, platform, change } =
    getRecapCardData(props, "post");
  const cream = RECAP_COLORS.cream;
  const ground = RECAP_COLORS.ground;
  const wrapped = t("mobile.wrapped.card.wrapped");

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
        template={"post"}
        media={media}
        art={art}
        scrim={`linear-gradient(to bottom, ${ground}80 0%, ${ground}D1 40%, ${ground}EB 100%)`}
      />

      <div style={at(56, 56)}>
        <GameNodeLogo style={{ width: 150 }} />
      </div>
      <div
        className={"truncate"}
        style={{
          ...at(384, 80, 760),
          ...monoStyle(26, cream),
          textAlign: "right",
        }}
      >
        {periodText}
      </div>

      <div
        className={"truncate"}
        style={{ ...at(56, 156, 1088), ...monoStyle(22, cream) }}
      >
        {username ? `${username} · ${wrapped}` : wrapped}
      </div>
      <div
        style={{
          ...at(48, 196, 1096),
          ...displayStyle(fitFontSize(hours, 1088, 210), accent),
          lineHeight: 0.92,
          letterSpacing: "-0.04em",
          whiteSpace: "nowrap",
        }}
      >
        {hours}
      </div>
      <div className={"flex items-center gap-6"} style={at(56, 404, 1088, 56)}>
        <span style={{ ...displayStyle(44, cream, 600), lineHeight: 1.2 }}>
          {t(getRecapPlayedKey(custom), { count: figures.games })}
        </span>
        {change != null && <RecapChange percent={change} size={22} />}
      </div>

      <RecapCover
        game={top?.game}
        width={330}
        height={440}
        radius={24}
        style={at(56, 488)}
      />
      <div
        className={"flex flex-col justify-between"}
        style={at(426, 488, 718, 440)}
      >
        <div>
          <div style={monoStyle(20)}>{t("mobile.wrapped.card.topGame")}</div>
          <div
            className={"line-clamp-3"}
            style={{
              ...displayStyle(56, cream, 700),
              lineHeight: 1.05,
              marginTop: 12,
            }}
          >
            {top?.game?.name ?? "-"}
          </div>
          <div
            style={{
              ...displayStyle(72, accent),
              lineHeight: 1.1,
              marginTop: 16,
            }}
          >
            {top ? formatRecapPlaytime(top.seconds, custom) : "-"}
          </div>
        </div>
        <div className={"flex gap-6"}>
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
      </div>

      {ranked.slice(1, 5).map(({ game, seconds }, index) => {
        const x = 56 + index * (NEXT_WIDTH + 20);
        return (
          <div key={game?.id ?? index}>
            <RecapCover
              game={game}
              width={NEXT_WIDTH}
              height={272}
              radius={20}
              style={at(x, 964)}
            />
            <div
              className={"truncate"}
              style={{
                ...at(x, 1246, NEXT_WIDTH),
                ...displayStyle(24, cream, 600),
                lineHeight: 1.25,
              }}
            >
              <span style={{ color: accent }}>{index + 2}</span>{" "}
              {game?.name ?? "-"}
            </div>
            <div style={{ ...at(x, 1278), ...monoStyle(18, accent) }}>
              {formatRecapPlaytime(seconds, custom)}
            </div>
          </div>
        );
      })}

      <div style={{ ...at(56, 1314), ...monoStyle(18, RECAP_COLORS.dim) }}>
        {t("mobile.wrapped.card.madeOn")}
      </div>
    </div>
  );
}
