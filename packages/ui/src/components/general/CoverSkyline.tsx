import { useEffect, useState } from "react";
import { StatisticsRankingsRequestDto } from "@repo/wrapper/server";
import { useGames } from "#@/components/game/hooks/useGames";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useTrendingGames } from "#@/components/statistics/hooks/useTrendingGames";
import { cn } from "#@/util/cn";

const ROW_SIZE = 24;
const SLOT_COUNT = ROW_SIZE * 2;
/** Width of a cover plus its gap, to tell which slots are on screen. */
const SLOT_WIDTH = 124;
const SWAP_INTERVAL_MS = 1500;
const SWAPS_PER_TICK = 4;

const REQUEST = {
  offset: 0,
  // Twice the slots, so there are covers waiting to come in.
  limit: SLOT_COUNT * 2,
  criteria: {},
  period: StatisticsRankingsRequestDto.period.MONTH,
};

/** Uneven heights per column; both rows share it, so the gap between them holds. */
const OFFSETS = ["translate-y-2", "translate-y-10", "translate-y-0", "translate-y-6"];

const pickRandom = <T,>(items: T[]) =>
  items[Math.floor(Math.random() * items.length)];

/** A random slot among the ones the viewport is wide enough to show. */
const pickVisibleSlot = () => {
  const visible = Math.min(
    ROW_SIZE,
    Math.ceil(window.innerWidth / SLOT_WIDTH),
  );
  const row = Math.floor(Math.random() * 2);
  const column =
    Math.floor((ROW_SIZE - visible) / 2) + Math.floor(Math.random() * visible);
  return row * ROW_SIZE + column;
};

/** Fades the old cover out before fading the new one in. */
const CoverTile = ({ src, className }: { src: string; className: string }) => {
  const [shown, setShown] = useState(src);
  const leaving = src !== shown;

  return (
    <img
      src={shown}
      alt={""}
      onTransitionEnd={() => setShown(src)}
      className={cn(
        "aspect-[3/4] w-20 shrink-0 rounded-md object-cover transition-opacity duration-500 md:w-28",
        leaving ? "opacity-0" : "opacity-100",
        className,
      )}
    />
  );
};

/** Which covers are on the board, swapping a few of them every moment. */
function useRotatingCovers(covers: string[]) {
  const [swaps, setSwaps] = useState<Record<number, string>>({});
  // With fewer covers than slots, they repeat.
  const board =
    covers.length > 0
      ? Array.from(
          { length: SLOT_COUNT },
          (_, slot) => swaps[slot] ?? covers[slot % covers.length]!,
        )
      : [];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden || board.length === 0) return;
      const slots = new Set(
        Array.from({ length: SWAPS_PER_TICK }, pickVisibleSlot),
      );
      const taken = new Set(board);
      for (const slot of slots) {
        const waiting = covers.filter((url) => !taken.has(url));
        const next = pickRandom(
          waiting.length > 0
            ? waiting
            : covers.filter((url) => url !== board[slot]),
        );
        if (!next) continue;
        taken.add(next);
        // Swap only once it has loaded, so it does not fade in half drawn.
        const image = new Image();
        image.onload = () =>
          setSwaps((current) => ({ ...current, [slot]: next }));
        image.src = next;
      }
    }, SWAP_INTERVAL_MS);
    return () => window.clearInterval(timer);
  });

  return board;
}

/**
 * Two decorative rows of trending game covers rising from the bottom of the
 * parent, faded towards the top, with a few covers giving way to others every
 * moment. The parent positions it behind the page content.
 */
const CoverSkyline = () => {
  const ids = (useTrendingGames(REQUEST).data?.items ?? []).flatMap((item) =>
    typeof item.sourceId === "number" ? [item.sourceId] : [],
  );
  const games = useGames({
    gameIds: ids.length > 0 ? ids : undefined,
    relations: { cover: true },
  }).data;
  const board = useRotatingCovers(
    (games ?? []).flatMap((game) =>
      game.cover?.url
        ? [getSizedImageUrl(game.cover.url, ImageSize.COVER_BIG)!]
        : [],
    ),
  );

  return (
    <div
      aria-hidden
      className={
        "absolute inset-x-0 bottom-6 flex flex-col gap-3 overflow-hidden pt-4 [mask-image:linear-gradient(to_top,var(--gn-brand)_40%,transparent)] opacity-[0.07]"
      }
    >
      {[0, 1].map((row) => (
        <div key={row} className={"flex items-end justify-center gap-3"}>
          {board
            .slice(row * ROW_SIZE, (row + 1) * ROW_SIZE)
            .map((src, column) => (
              <CoverTile
                key={column}
                src={src}
                className={cn(OFFSETS[column % OFFSETS.length]!, "blur-[3px]")}
              />
            ))}
        </div>
      ))}
    </div>
  );
};

export { CoverSkyline };
