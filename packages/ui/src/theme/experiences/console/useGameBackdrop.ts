import { useEffect, useState } from "react";
import type { Game } from "@repo/wrapper/server";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { getGameBackdropCandidates } from "./gameArt";

const SAMPLE_WIDTH = 32;
const SAMPLE_HEIGHT = 18;
// a pixel counts as picture when it is opaque and at least this bright (0-255)
const LIT_LUMA = 40;
// a scene lights most of the frame; a logo over black lights a small part of it
const MIN_LIT_RATIO = 0.5;

const verdicts = new Map<string, Promise<boolean>>();

/** True when the image looks like a scene (not a logo on a mostly empty background). */
const isScene = (url: string) => {
  const cached = verdicts.get(url);
  if (cached) return cached;

  const verdict = new Promise<boolean>((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = SAMPLE_WIDTH;
        canvas.height = SAMPLE_HEIGHT;
        const context = canvas.getContext("2d");
        if (!context) return resolve(true);
        context.drawImage(image, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
        const { data } = context.getImageData(
          0,
          0,
          SAMPLE_WIDTH,
          SAMPLE_HEIGHT,
        );
        let lit = 0;
        for (let i = 0; i < data.length; i += 4) {
          const luma =
            0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          if (data[i + 3] > 128 && luma > LIT_LUMA) lit++;
        }
        resolve(lit / (SAMPLE_WIDTH * SAMPLE_HEIGHT) >= MIN_LIT_RATIO);
      } catch {
        // pixels not readable (CORS): trust the metadata filter
        resolve(true);
      }
    };
    image.onerror = () => resolve(false);
    image.src = url;
  });
  verdicts.set(url, verdict);
  return verdict;
};

/**
 * Hero backdrop of the focused game: the best promotional artwork that looks
 * like a scene, else its screenshot. Shows the screenshot right away and swaps
 * to the artwork once it passes the check.
 */
export const useGameBackdrop = (game: Game | undefined) => {
  const [chosen, setChosen] = useState<{ id: number; url: string }>();
  const candidates = game
    ? getGameBackdropCandidates(game, ImageSize.FULL_HD)
    : undefined;
  const artworksKey = candidates?.artworks.join("|");
  const gameId = game?.id;

  useEffect(() => {
    if (gameId == null || !artworksKey) return;
    let cancelled = false;
    (async () => {
      for (const url of artworksKey.split("|")) {
        if (await isScene(url)) {
          if (!cancelled) setChosen({ id: gameId, url });
          return;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gameId, artworksKey]);

  if (!game || !candidates) return undefined;
  return chosen?.id === game.id ? chosen.url : candidates.fallback;
};
