import { useReducedMotion } from "@mantine/hooks";
import { cn } from "#@/util/cn";

// theme-exempt: burning streak flame artwork
const FLAME_COLORS = { r: "#E63B11", o: "#FF7A2F", y: "#FFD654" } as const;

/**
 * Pixel art animation frames, one character per pixel (r: outer flame,
 * o: middle, y: core). The first frame is the resting shape.
 */
const FRAMES = [
  [
    "...r...",
    "...rr..",
    "..rrr..",
    ".rrorr.",
    ".rooorr",
    "rrooorr",
    "rooyoor",
    "rroyyrr",
    ".rrrrr.",
  ],
  [
    "....r..",
    "...rr..",
    "..rrr..",
    "r.rorr.",
    "rrooor.",
    "rrooorr",
    "rooyoor",
    "rroyyrr",
    ".rrrrr.",
  ],
  [
    "..r....",
    "..rr...",
    "..rrr.r",
    ".rroorr",
    ".roooor",
    "rroooor",
    "rooyoor",
    "rroyyrr",
    ".rrrrr.",
  ],
  [
    ".....r.",
    "...r...",
    "...rr..",
    "..rorr.",
    ".rooorr",
    "rrooyor",
    "rooyyor",
    "rroyyrr",
    ".rrrrr.",
  ],
  [
    "...r...",
    "..rr...",
    "r.rrr..",
    "rrroor.",
    ".roooor",
    "rroooor",
    "royyoor",
    "rroyyrr",
    ".rrrrr.",
  ],
  [
    ".......",
    "...rr..",
    "..rrr.r",
    ".rrorr.",
    "rrooorr",
    "roooorr",
    "rooyyor",
    "rroyyrr",
    ".rrrrr.",
  ],
];

/** One path per tone and frame, covering every pixel painted with that tone. */
const framePaths = (tones: string) =>
  FRAMES.map((rows) =>
    rows
      .flatMap((row, y) =>
        [...row].map((pixel, x) =>
          tones.includes(pixel) ? `M${x} ${y}h1v1h-1z` : "",
        ),
      )
      .join(""),
  );

/** Lower tones are painted over the whole silhouette to avoid pixel seams. */
const LAYERS = [
  { tone: "r", paths: framePaths("roy") },
  { tone: "o", paths: framePaths("oy") },
  { tone: "y", paths: framePaths("y") },
] as const;

const FRAME_SECONDS = 0.12;

interface Props {
  /** Streak count; 0 or missing renders a static, muted flame. */
  streak: number | null | undefined;
  /** Offsets the flicker phase so neighboring rows don't pulse in lockstep. */
  phase?: number;
  className?: string;
}

const DailyRankingFlame = ({ streak, phase = 0, className }: Props) => {
  const burning = (streak ?? 0) > 0;
  // SMIL ignores the reduced-motion media query, so the frames are left out.
  const reducedMotion = useReducedMotion();
  const animated = burning && !reducedMotion;
  const offset = (phase % FRAMES.length) * FRAME_SECONDS;

  return (
    <svg
      aria-hidden
      focusable={"false"}
      data-flame={burning ? "burning" : "muted"}
      width={14}
      height={18}
      viewBox={"0 0 7 9"}
      shapeRendering={"crispEdges"}
      className={cn("shrink-0", !burning && "text-faint", className)}
    >
      {LAYERS.map(({ tone, paths }) => (
        <path
          key={tone}
          d={paths[0]}
          fill={burning ? FLAME_COLORS[tone] : "currentColor"}
          fillOpacity={burning ? undefined : 0.35}
        >
          {animated && (
            <animate
              attributeName={"d"}
              values={paths.join(";")}
              dur={`${(FRAMES.length * FRAME_SECONDS).toFixed(2)}s`}
              begin={`-${offset.toFixed(2)}s`}
              calcMode={"discrete"}
              repeatCount={"indefinite"}
            />
          )}
        </path>
      ))}
    </svg>
  );
};

export { DailyRankingFlame };
