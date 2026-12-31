import { cn } from "#@/util/cn";
import { useId, type ReactNode, type SVGProps } from "react";
import classes from "./TitleIcon.module.css";

export interface TitleIconProps
  extends Omit<SVGProps<SVGSVGElement>, "width" | "height"> {
  /** Square size in pixels. Drawn on a 32 × 32 heading-scale grid. */
  size?: number | string;
}

interface TitleIconBaseProps extends TitleIconProps {
  children: ReactNode;
}

/**
 * Shared frame of the heading-scale solid icons: 32 × 32 viewBox, one flat
 * brand fill, details cut out as negative space, decorative (`aria-hidden`).
 */
export function TitleIconBase({
  size = 32,
  className,
  children,
  ...others
}: TitleIconBaseProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="var(--gn-brand)"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", classes.root, className)}
      {...others}
    >
      {children}
    </svg>
  );
}

/**
 * Punches `holes` out of `children`, so details show whatever is behind the
 * icon instead of a guessed surface color. The holes can animate on their own.
 */
export function TitleIconCutout({
  holes,
  children,
}: {
  holes: ReactNode;
  children: ReactNode;
}) {
  const id = `gn-cut-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <>
      <mask
        id={id}
        maskUnits="userSpaceOnUse"
        x={0}
        y={0}
        width={32}
        height={32}
      >
        {/* theme-exempt: mask luminance, never painted */}
        <rect width={32} height={32} fill="white" />
        {/* theme-exempt: mask luminance, never painted */}
        <g fill="black" stroke="black" strokeWidth={0}>
          {holes}
        </g>
      </mask>
      <g mask={`url(#${id})`}>{children}</g>
    </>
  );
}
