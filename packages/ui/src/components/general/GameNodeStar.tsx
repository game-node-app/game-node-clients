import type { SVGProps } from "react";

/** A five-point star with cut tips, the same corner the covers and the logo use. */
const FULL =
  "M11.29 2.05L12.71 2.05L15.53 7.85L21.91 8.74L22.35 10.08L17.71 14.55L18.83 20.9L17.69 21.73L12 18.7L6.31 21.73L5.17 20.9L6.29 14.55L1.65 10.08L2.09 8.74L8.47 7.85Z";
const HALF =
  "M12 2.05L11.29 2.05L8.47 7.85L2.09 8.74L1.65 10.08L6.29 14.55L5.17 20.9L6.31 21.73L12 18.7Z";

export type GameNodeStarFill = "full" | "half" | "empty";

export interface GameNodeStarProps extends SVGProps<SVGSVGElement> {
  fill?: GameNodeStarFill;
  size?: number;
}

/** Decorative: the rating it belongs to carries the accessible name. */
export function GameNodeStar({
  fill = "full",
  size = 20,
  ...props
}: GameNodeStarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={"0 0 24 24"}
      fill={"currentColor"}
      aria-hidden
      data-slot={"gamenode-star"}
      data-fill={fill}
      {...props}
    >
      <path d={FULL} fillOpacity={fill === "full" ? 1 : 0.22} />
      {fill === "half" && <path d={HALF} />}
    </svg>
  );
}
