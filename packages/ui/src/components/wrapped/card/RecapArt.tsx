import { RecapBackdrop } from "#@/components/wrapped/card/RecapCover";
import {
  hasRecapMedia,
  RecapMediaLayer,
} from "#@/components/wrapped/card/RecapMediaLayer";
import { at, RECAP_COLORS } from "#@/components/wrapped/card/recapCardTheme";
import type { RecapCardFormat } from "#@/components/wrapped/card/recapCardFormats";
import type { RecapCardMedia } from "#@/components/wrapped/card/recapCardTypes";
import {
  getRecapMediaRect,
  type RecapMediaTemplate,
} from "#@/components/wrapped/card/recapMedia";
import type { Game } from "@repo/wrapper/server";

interface Props {
  template: RecapMediaTemplate;
  format?: RecapCardFormat;
  media?: RecapCardMedia;
  art: {
    game: Game | undefined;
    imageUrl: string | undefined;
    opacity: number;
    blur: number;
  };
  /** Drawn over the game art (not over a photo or clip) to keep text readable. */
  scrim?: string;
  /**
   * Color of the card around a media area that does not fill it. In a video
   * export the card root is transparent, so this is what paints the rest.
   */
  surround?: string;
}

/** The media area of a template: the user's photo or clip, or the game art. */
export function RecapArt({
  template,
  format,
  media,
  art,
  scrim,
  surround,
}: Props) {
  const rect = getRecapMediaRect(template, format);
  const frame = {
    ...at(rect.x, rect.y, rect.width, rect.height),
    borderRadius: rect.radius,
  };
  // The blur fades the edges of the image, so it is drawn past the frame.
  const bleed = art.blur * 2;

  return (
    <>
      {surround && media?.video && (
        <div
          className={"pointer-events-none"}
          style={{ ...frame, boxShadow: `0 0 0 3000px ${surround}` }}
        />
      )}
      {hasRecapMedia(media) ? (
        <RecapMediaLayer media={media} template={template} format={format} />
      ) : (
        <div
          className={"overflow-hidden"}
          style={{ ...frame, background: RECAP_COLORS.panel }}
        >
          <div style={{ position: "absolute", inset: -bleed }}>
            <RecapBackdrop
              game={art.game}
              imageUrl={art.imageUrl}
              style={{ opacity: art.opacity, filter: `blur(${art.blur}px)` }}
            />
          </div>
          {scrim && (
            <div className={"absolute inset-0"} style={{ background: scrim }} />
          )}
        </div>
      )}
    </>
  );
}
