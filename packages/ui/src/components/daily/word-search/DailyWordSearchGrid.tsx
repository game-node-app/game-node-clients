import {
  type PointerEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util/cn";
import { wordSearchLine } from "#@/components/daily/word-search/wordSearchLine";
import { shuffleOrigins } from "#@/components/daily/word-search/wordSearchShuffle";

interface Props {
  rows: string[];
  /** The cells of each found word, in the order they were picked. */
  paths: number[][];
  onSelect: (cells: number[]) => void;
  /** Drawn over the letters, as the duel's fog is. */
  overlay?: ReactNode;
  /** Cells to light up, as the duel's compass does. */
  marks?: number[];
  /** Upside down, as the duel's spin turns it. */
  flipped?: boolean;
  /** When the letters change, each one flies from its old place to the new. */
  animateShuffle?: boolean;
}

/** Each letter crosses the board on a small tile of its own. */
const flyLetters = (buttons: HTMLElement[], origins: number[]) => {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  origins.forEach((from, to) => {
    const button = buttons[to];
    if (from === to || !button.animate) return;
    const x = buttons[from].offsetLeft - button.offsetLeft;
    const y = buttons[from].offsetTop - button.offsetTop;
    const tile = { backgroundColor: "var(--gn-paper-5)", zIndex: 1 };
    button.animate(
      [
        { ...tile, transform: `translate(${x}px, ${y}px)` },
        {
          ...tile,
          // Half the letters pass above the others, half below.
          transform: `translate(${x / 2}px, ${y / 2}px) scale(${to % 2 ? 1.3 : 0.75})`,
        },
        { ...tile, transform: "none" },
      ],
      {
        duration: 900,
        delay: (to % 8) * 40,
        easing: "ease-in-out",
        fill: "backwards",
      },
    );
  });
};

const cellAt = (event: PointerEvent) => {
  const cell = document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest<HTMLElement>("[data-cell]")?.dataset.cell;
  return cell === undefined ? undefined : Number(cell);
};

/**
 * Drag from the first letter to the last, or tap one and then the other.
 */
/** A straight run of cells drawn as one rounded stroke over the board. */
const Capsule = ({
  cells,
  size,
  className,
}: {
  cells: number[];
  size: number;
  className: string;
}) => {
  const [first, last] = [cells[0], cells[cells.length - 1]];
  return (
    <line
      x1={(first % size) + 0.5}
      y1={Math.floor(first / size) + 0.5}
      x2={(last % size) + 0.5}
      y2={Math.floor(last / size) + 0.5}
      strokeWidth={0.78}
      strokeLinecap={"round"}
      className={className}
    />
  );
};

const DailyWordSearchGrid = ({
  rows,
  paths,
  onSelect,
  overlay,
  marks = [],
  flipped,
  animateShuffle,
}: Props) => {
  const { t } = useTranslation();
  const size = rows.length;
  const [anchor, setAnchor] = useState<number>();
  const [end, setEnd] = useState<number>();
  const [dragging, setDragging] = useState(false);
  const selection =
    anchor === undefined
      ? []
      : (wordSearchLine(anchor, end ?? anchor, size) ?? [anchor]);
  const selected = new Set(selection);
  const found = new Set(paths.flat());

  const clear = () => {
    setAnchor(undefined);
    setEnd(undefined);
    setDragging(false);
  };

  /** The second end of a selection, from a tap, a drag or the keyboard. */
  const finish = (from: number, to: number) => {
    const line = wordSearchLine(from, to, size);
    if (line) onSelect(line);
    clear();
  };

  const pick = (cell: number) => {
    if (anchor === undefined) setAnchor(cell);
    else if (anchor === cell) clear();
    else finish(anchor, cell);
  };

  const letters = rows.join("");
  const board = useRef<HTMLDivElement>(null);
  const previous = useRef(letters);

  // New letters drop a half made selection.
  const [shown, setShown] = useState(letters);
  if (shown !== letters) {
    setShown(letters);
    clear();
  }

  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = letters;
    if (!animateShuffle || before === letters) return;
    if (before.length !== letters.length || !board.current) return;
    flyLetters(
      [...board.current.querySelectorAll<HTMLElement>("[data-cell]")],
      shuffleOrigins(before, letters, new Set(paths.flat())),
    );
    // `paths` is new on every render; only new letters get past the check.
  }, [letters, animateShuffle, paths]);

  return (
    <div className={"flex w-full flex-col gap-2"}>
      {/* The word being traced, so a finger on the board doesn't hide it. */}
      <div className={"flex min-h-7 items-center justify-center text-center"}>
        {selection.length > 0 ? (
          <span
            aria-hidden
            className={"text-lg font-bold tracking-[0.2em] text-foreground"}
          >
            {selection.map((cell) => letters[cell]).join("")}
          </span>
        ) : (
          <span className={"text-xs text-muted"}>
            {t("daily.wordSearch.instructions")}
          </span>
        )}
      </div>
      <div
        className={cn(
          "relative rounded-xl bg-paper-8 p-2 motion-safe:transition-transform motion-safe:duration-500",
          flipped && "rotate-180",
        )}
      >
        <svg
          aria-hidden
          viewBox={`0 0 ${size} ${size}`}
          className={"pointer-events-none absolute inset-2 overflow-visible"}
        >
          {[...letters].map((_, cell) => (
            <rect
              key={cell}
              x={(cell % size) + 0.06}
              y={Math.floor(cell / size) + 0.06}
              width={0.88}
              height={0.88}
              rx={0.2}
              className={"fill-paper-7"}
            />
          ))}
          {paths.map((cells) => (
            <Capsule
              key={cells.join()}
              cells={cells}
              size={size}
              className={"stroke-brand-5 opacity-40"}
            />
          ))}
          {marks.map((cell) => (
            <circle
              key={cell}
              cx={(cell % size) + 0.5}
              cy={Math.floor(cell / size) + 0.5}
              r={0.4}
              strokeWidth={0.1}
              className={"fill-none stroke-brand-5 motion-safe:animate-pulse"}
            />
          ))}
          {selection.length > 0 && (
            <Capsule
              cells={selection}
              size={size}
              className={"stroke-brand-5"}
            />
          )}
        </svg>
        <div
          ref={board}
          // Without `touch-none` a drag over the letters scrolls the page.
          className={"relative grid w-full touch-none select-none"}
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
          onPointerDown={(event) => {
            const cell = cellAt(event);
            if (cell === undefined) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            if (anchor !== undefined) return pick(cell);
            setAnchor(cell);
            setDragging(true);
          }}
          onPointerMove={(event) => {
            if (!dragging || anchor === undefined) return;
            const cell = cellAt(event);
            if (cell !== undefined && wordSearchLine(anchor, cell, size))
              setEnd(cell);
          }}
          onPointerUp={() => {
            if (!dragging || anchor === undefined) return;
            // Released on the first letter: keep it and wait for a tap on the last one.
            if (end === undefined || end === anchor) setDragging(false);
            else finish(anchor, end);
          }}
          onPointerCancel={clear}
        >
          {rows.flatMap((line, row) =>
            [...line].map((letter, column) => {
              const cell = row * size + column;
              const active = selected.has(cell);
              return (
                <button
                  key={cell}
                  type={"button"}
                  data-cell={cell}
                  data-found={found.has(cell) || undefined}
                  aria-pressed={active}
                  aria-label={t("daily.wordSearch.cell", {
                    letter,
                    row: row + 1,
                    column: column + 1,
                  })}
                  // Pointers are handled by the grid; this is the keyboard's click.
                  onClick={(event) => {
                    if (event.detail === 0) pick(cell);
                  }}
                  className={
                    "relative flex aspect-square cursor-pointer items-center justify-center rounded-[22%] border-0 bg-transparent p-0 text-base font-bold text-foreground after:absolute after:inset-[6%] after:rounded-[22%] hover:after:ring-2 hover:after:ring-inset hover:after:ring-line focus-visible:outline-2 focus-visible:outline-focus sm:text-xl"
                  }
                  style={
                    active
                      ? {
                          background: "transparent",
                          color: "var(--gn-brand-filled-text)",
                        }
                      : undefined
                  }
                >
                  {letter}
                </button>
              );
            }),
          )}
        </div>
        {overlay}
      </div>
    </div>
  );
};

export { DailyWordSearchGrid };
