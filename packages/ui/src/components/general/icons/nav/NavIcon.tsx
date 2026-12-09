import { useId, type ReactNode, type SVGProps } from "react";

export interface NavIconProps
  extends Omit<SVGProps<SVGSVGElement>, "width" | "height"> {
  /** Square size in pixels. The Figma `Icons/Nav/*` glyphs are drawn at 20. */
  size?: number | string;
  /** Solid variant (active state): the glyph shapes are filled with `currentColor`. */
  filled?: boolean;
}

interface NavIconBaseProps extends NavIconProps {
  children: ReactNode;
}

/**
 * Shared frame of the `Icons/Nav/*` glyphs exported from Figma: 20 × 20
 * viewBox, no fill and a 1.33333 px round stroke that inherits the current
 * text color.
 */
export function NavIconBase({
  size = 20,
  filled = false,
  children,
  ...others
}: NavIconBaseProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.33333}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...others}
    >
      {children}
    </svg>
  );
}

interface NavSolidIconProps extends NavIconProps {
  /** Original outlined glyph, drawn when the icon is not `filled`. */
  outline: string;
  /** Closed shape(s) filled with `currentColor` in the solid variant. */
  body: string;
  /** Details punched out of `body` (the background shows through). */
  cutout?: string;
  /** Open strokes (handles, stems) kept as lines in the solid variant. */
  strokes?: string;
}

/**
 * Outline/solid pair of a nav glyph. The solid variant fills `body`, cuts the
 * inner details out with a mask (so any theme background shows through) and
 * keeps `strokes` as plain lines.
 */
export function NavSolidIcon({
  filled,
  outline,
  body,
  cutout,
  strokes,
  ...props
}: NavSolidIconProps) {
  const maskId = useId();

  if (!filled) {
    return (
      <NavIconBase {...props}>
        <path d={outline} />
      </NavIconBase>
    );
  }

  return (
    <NavIconBase filled {...props}>
      {cutout && (
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="20"
          height="20"
        >
          {/* theme-exempt: SVG mask luminance (white shows, black cuts), never painted */}
          <rect width="20" height="20" fill="white" stroke="none" />
          {/* theme-exempt: SVG mask luminance (white shows, black cuts), never painted */}
          <path d={cutout} fill="black" stroke="black" strokeWidth={1.6} />
        </mask>
      )}
      <path d={body} mask={cutout ? `url(#${maskId})` : undefined} />
      {strokes && <path d={strokes} fill="none" />}
    </NavIconBase>
  );
}
