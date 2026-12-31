import {
  TitleIconCutout,
  TitleIconBase,
  type TitleIconProps,
} from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid medal hanging from a two-strap ribbon. */
export function TitleFeatsIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <g className={classes.featsSwing}>
        <TitleIconCutout holes={<circle cx={16} cy={20.5} r={9.3} />}>
          <g className={classes.featsRibbon}>
            <path d="M8 3.5H12.1Q13 3.5 13.39 4.31L18 14L12 16L7.1 4.87Q6.5 3.5 8 3.5Z" />
            <path d="M24 3.5H19.9Q19 3.5 18.61 4.31L14 14L20 16L24.9 4.87Q25.5 3.5 24 3.5Z" />
          </g>
        </TitleIconCutout>
        <g className={classes.featsMedal}>
          <TitleIconCutout
            holes={
              <circle cx={16} cy={20.5} r={4} fill="none" strokeWidth={2.2} />
            }
          >
            <circle cx={16} cy={20.5} r={7.8} />
          </TitleIconCutout>
        </g>
      </g>
    </TitleIconBase>
  );
}
