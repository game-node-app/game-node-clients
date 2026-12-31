import { cn } from "#@/util/cn";

export type MedalPosition = 1 | 2 | 3;

export const isMedalPosition = (
  position: number,
  points: number,
): position is MedalPosition =>
  points > 0 && (position === 1 || position === 2 || position === 3);

/** Gold, silver and bronze: the three flat tones of the mode cover art. */
// theme-exempt: gold/silver/bronze medal artwork
const MEDALS: Record<
  MedalPosition,
  { light: string; face: string; dark: string }
> = {
  1: { light: "#FFE38A", face: "#F5B92E", dark: "#8F5E0C" },
  2: { light: "#F4F7FA", face: "#BCC6D3", dark: "#566273" },
  3: { light: "#F2B98A", face: "#D07F45", dark: "#733A17" },
};

/**
 * One character per pixel. L/R: ribbon halves, d: rim and numeral,
 * f: face, h: highlight.
 */
const MEDAL_PIXELS = [
  ".LLL...RRR.",
  "..LLL.RRR..",
  "...LLRRR...",
  "...ddddd...",
  ".ddhhhffdd.",
  ".dhfffffdd.",
  "dhfffffffdd",
  "dhfffffffdd",
  "dhfffffffdd",
  "dfffffffffd",
  "dfffffffffd",
  ".dfffffffd.",
  ".ddfffffdd.",
  "...ddddd...",
];

/** 3x5 numerals, stamped in the middle of the disc. */
const NUMERALS: Record<MedalPosition, string[]> = {
  1: [".#.", "##.", ".#.", ".#.", "###"],
  2: ["###", "..#", "###", "#..", "###"],
  3: ["###", "..#", "###", "..#", "###"],
};

const NUMERAL_X = 4;
const NUMERAL_Y = 6;

/** A single path covering every pixel painted with `key`. */
const pixelPath = (rows: string[], key: string, dx = 0, dy = 0) =>
  rows
    .flatMap((row, y) =>
      [...row].map((pixel, x) =>
        pixel === key ? `M${x + dx} ${y + dy}h1v1h-1z` : "",
      ),
    )
    .join("");

/** A faint wash of the metal across a podium row. */
export const medalTint = (position: MedalPosition) =>
  `linear-gradient(90deg, color-mix(in srgb, ${MEDALS[position].face} 16%, transparent), transparent 60%)`;

interface Props {
  position: MedalPosition;
  label?: string;
  className?: string;
}

const DailyRankingMedal = ({ position, label, className }: Props) => {
  const { light, face, dark } = MEDALS[position];

  return (
    <span
      data-medal={position}
      role={"img"}
      aria-label={label ?? `#${position}`}
      className={cn(
        "inline-flex h-7 w-6 shrink-0 items-center justify-center",
        className,
      )}
    >
      <svg
        aria-hidden
        focusable={"false"}
        width={22}
        height={28}
        viewBox={"0 0 11 14"}
        shapeRendering={"crispEdges"}
        className={"block"}
      >
        <path
          d={pixelPath(MEDAL_PIXELS, "L")}
          fill={"var(--gn-brand)"}
          fillOpacity={0.65}
        />
        <path d={pixelPath(MEDAL_PIXELS, "R")} fill={"var(--gn-brand)"} />
        <path d={pixelPath(MEDAL_PIXELS, "d")} fill={dark} />
        <path d={pixelPath(MEDAL_PIXELS, "f")} fill={face} />
        <path d={pixelPath(MEDAL_PIXELS, "h")} fill={light} />
        <path
          d={pixelPath(NUMERALS[position], "#", NUMERAL_X, NUMERAL_Y)}
          fill={dark}
        />
      </svg>
    </span>
  );
};

export { DailyRankingMedal };
