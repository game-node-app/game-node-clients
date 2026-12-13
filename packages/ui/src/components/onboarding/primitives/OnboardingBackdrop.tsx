import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { cn } from "#@/util";
import { ONBOARDING_BACKDROP_CROSSFADE_MS } from "../constants";
import classes from "./OnboardingBackdrop.module.css";

export interface OnboardingBackdropProps {
  /** Atmosphere image. Without one the component draws a brand-tinted gradient. */
  imageUrl?: string | null;
  /** Opacity of the image, 0..1. */
  intensity: number;
  className?: string;
}

interface BackdropLayer {
  url: string;
  key: number;
}

/**
 * Atmospheric backdrop of every onboarding step: a 620px image under a scrim
 * that fades into the canvas colour. Changing `imageUrl` cross-fades the two
 * last images (no fade with reduced motion). Decorative, so it is hidden from
 * assistive technology and never captures pointer events.
 */
export function OnboardingBackdrop({
  imageUrl,
  intensity,
  className,
}: OnboardingBackdropProps) {
  /*
   * Game art arrives as an IGDB thumbnail (`t_thumb`), which a full-width
   * backdrop blurs past legibility. The helper asks the image host for the
   * largest still, and any non-IGDB URL is used as it came.
   */
  const sourceUrl = imageUrl
    ? (getSafeSizedImageUrl(imageUrl, ImageSize.SCREENSHOT_HUGE) ?? imageUrl)
    : null;
  const [layers, setLayers] = useState<BackdropLayer[]>(
    sourceUrl ? [{ url: sourceUrl, key: 0 }] : [],
  );
  const layerKey = useRef(0);

  useEffect(() => {
    // Deferred so the outgoing layer can cross-fade instead of being replaced
    // in the same frame the prop changes.
    const timer = window.setTimeout(() => {
      setLayers((previous) => {
        if (!sourceUrl) return [];

        if (previous[previous.length - 1]?.url === sourceUrl) return previous;

        layerKey.current += 1;

        return [...previous, { url: sourceUrl, key: layerKey.current }].slice(
          -2,
        );
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [sourceUrl]);

  const style = {
    "--onboarding-backdrop-intensity": intensity,
    "--onboarding-backdrop-fade": `${ONBOARDING_BACKDROP_CROSSFADE_MS}ms`,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      className={cn(classes.backdrop, className)}
      style={style}
    >
      {layers.length === 0 ? (
        <div className={classes.gradient} />
      ) : (
        layers.map((layer, index) => (
          <div
            key={layer.key}
            className={cn(
              classes.layer,
              index === layers.length - 1
                ? classes.layerActive
                : classes.layerLeaving,
            )}
          >
            <img
              alt=""
              className={classes.image}
              src={layer.url}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </div>
        ))
      )}
      <div className={classes.scrim} />
    </div>
  );
}
