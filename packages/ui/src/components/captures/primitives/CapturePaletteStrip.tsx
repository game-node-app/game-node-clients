import { cn } from "#@/util";

export interface CapturePaletteStripProps {
  /** Up to six `#RRGGBB` colors extracted from the capture. */
  colors: readonly string[];
  selectedColor?: string | null;
  /** Makes every swatch a button that applies/selects the color (W3). */
  onSelectColor?: (hexColor: string) => void;
  className?: string;
}

/**
 * Segmented strip of the colors extracted from a capture (W2 gallery card and
 * W3 viewer). Without `onSelectColor` it is a static preview; with it each
 * swatch becomes the "use color as profile accent" trigger.
 */
export function CapturePaletteStrip({
  colors,
  selectedColor,
  onSelectColor,
  className,
}: CapturePaletteStripProps) {
  if (colors.length === 0) return null;

  const normalizedSelection = selectedColor?.toLowerCase();

  return (
    <div
      className={cn(
        "bg-paper-3 border-line inline-flex h-3 w-full overflow-hidden rounded-full border",
        className,
      )}
      role={"group"}
    >
      {colors.map((color, index) => {
        const isSelected =
          normalizedSelection != undefined &&
          normalizedSelection === color.toLowerCase();

        const swatchClassName = cn(
          "relative h-full min-w-0 flex-1 transition-[filter,transform] duration-150",
          onSelectColor &&
            "cursor-pointer hover:brightness-110 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
          isSelected &&
            "outline-focus z-10 outline outline-2 -outline-offset-2",
        );

        if (!onSelectColor) {
          return (
            <span
              key={`${color}-${index}`}
              className={swatchClassName}
              style={{ backgroundColor: color }}
              title={color}
            />
          );
        }

        return (
          <button
            key={`${color}-${index}`}
            type={"button"}
            aria-label={color}
            aria-pressed={isSelected}
            title={color}
            onClick={() => onSelectColor(color)}
            className={swatchClassName}
            style={{ backgroundColor: color }}
          />
        );
      })}
    </div>
  );
}
