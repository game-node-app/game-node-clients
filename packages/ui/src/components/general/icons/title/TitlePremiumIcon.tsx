import { TitleIconBase, type TitleIconProps } from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid crown over its band. */
export function TitlePremiumIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <path
        className={classes.premiumCrown}
        d="M4.5 9.5L10.5 14L16 6L21.5 14L27.5 9.5L24.8 19.8H7.2Z"
        stroke="var(--gn-brand)"
        strokeWidth={2.4}
      />
      <rect
        className={classes.premiumBand}
        x={6}
        y={23.5}
        width={20}
        height={4}
        rx={1.6}
      />
    </TitleIconBase>
  );
}
