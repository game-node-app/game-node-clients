import { RecapArt } from "#@/components/wrapped/card/RecapArt";
import {
  RECAP_CARD_FORMATS,
  type RecapCardFormat,
} from "#@/components/wrapped/card/recapCardFormats";
import type { RecapCardProps } from "#@/components/wrapped/card/recapCardTypes";
import {
  getRecapMediaRect,
  type RecapMediaTemplate,
} from "#@/components/wrapped/card/recapMedia";
import { getRecapCardData } from "#@/components/wrapped/card/useRecapCardData";
import type { ReactNode } from "react";

/** The card's outline minus its media area, as a `clip-path`. */
function getHole(template: RecapMediaTemplate, format: RecapCardFormat) {
  const card = RECAP_CARD_FORMATS[format];
  const {
    x,
    y,
    width,
    height,
    radius: r,
  } = getRecapMediaRect(template, format);
  const turn = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  const hole = [
    `M${x + r} ${y}`,
    `h${width - 2 * r}`,
    turn(r, r),
    `v${height - 2 * r}`,
    turn(-r, r),
    `h${2 * r - width}`,
    turn(-r, -r),
    `v${2 * r - height}`,
    turn(r, -r),
    "z",
  ].join("");

  return `path(evenodd, "M0 0H${card.width}V${card.height}H0z${hole}")`;
}

interface Props {
  card: RecapCardProps;
  template: RecapMediaTemplate;
  /** Color behind the ground, seen only if a pixel of it is missed. */
  color: string;
  /**
   * What surrounds the picture: it is cut out around the media area, which a
   * video export has to leave transparent.
   */
  ground?: ReactNode;
  /** Drawn over the game art (not over a photo or clip). */
  scrim?: string;
  children: ReactNode;
}

/** Frame of a card whose picture is one part of a larger drawn object. */
export function RecapStage({
  card,
  template,
  color,
  ground,
  scrim,
  children,
}: Props) {
  const { art } = getRecapCardData(card, template);

  return (
    <div
      className={"relative w-full h-full overflow-hidden"}
      style={{ background: card.media?.video ? "transparent" : color }}
    >
      <RecapArt
        template={template}
        format={card.format}
        media={card.media}
        art={art}
        scrim={scrim}
      />
      {ground && (
        <div
          className={"absolute inset-0"}
          style={{ clipPath: getHole(template, card.format) }}
        >
          {ground}
        </div>
      )}
      {children}
    </div>
  );
}
