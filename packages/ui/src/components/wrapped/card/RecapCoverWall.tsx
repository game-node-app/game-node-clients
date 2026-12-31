import { formatRecapPlaytime } from "#@/components/wrapped/card/recapHours";
import { RecapCover } from "#@/components/wrapped/card/RecapCover";
import {
  at,
  displayStyle,
  monoStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCustomization } from "#@/components/wrapped/card/recapCustomization";
import type { getRankedGames } from "#@/components/wrapped/card/recapCardTypes";

interface Props {
  ranked: ReturnType<typeof getRankedGames>[number];
  x: number;
  y: number;
  /** Covers are 3:4. */
  width: number;
  accent: string;
  custom?: RecapCustomization;
}

/** A cover of the Mosaic grid, with its name and playtime below. */
export function RecapCoverTile({
  ranked: { game, seconds },
  x,
  y,
  width,
  accent,
  custom,
}: Props) {
  const height = Math.round((width * 4) / 3);

  return (
    <>
      <RecapCover
        game={game}
        width={width}
        height={height}
        radius={20}
        style={at(x, y)}
      />
      <div
        className={"truncate"}
        style={{
          ...at(x, y + height + 16, width),
          ...displayStyle(30, RECAP_COLORS.cream, 700),
          lineHeight: 1.25,
        }}
      >
        {game?.name ?? "-"}
      </div>
      <div style={{ ...at(x, y + height + 60), ...monoStyle(22, accent) }}>
        {formatRecapPlaytime(seconds, custom)}
      </div>
    </>
  );
}
