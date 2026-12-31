import {
  TitleIconCutout,
  TitleIconBase,
  type TitleIconProps,
} from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid trophy with a star cut out of the cup. */
export function TitleAchievementsIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <path
        className={classes.trophyBase}
        d="M14.5 18H17.5V24H21C22.1 24 23 24.9 23 26V28H9V26C9 24.9 9.9 24 11 24H14.5Z"
      />
      <g className={classes.trophyCup}>
        <TitleIconCutout
          holes={
            <path
              className={classes.trophyStar}
              d="M16 7L17.15 9.42L19.8 9.76L17.85 11.6L18.35 14.24L16 12.95L13.65 14.24L14.15 11.6L12.2 9.76L14.85 9.42Z"
            />
          }
        >
          <path d="M9.5 4H22.5V12.5C22.5 16.09 19.59 19 16 19C12.41 19 9.5 16.09 9.5 12.5Z" />
        </TitleIconCutout>
        <path
          className={classes.trophyHandle}
          d="M10 7H5.5V9.5C5.5 12.26 7.74 14.5 10.5 14.5M22 7H26.5V9.5C26.5 12.26 24.26 14.5 21.5 14.5"
          fill="none"
          stroke="var(--gn-brand)"
          strokeWidth={2.4}
        />
      </g>
    </TitleIconBase>
  );
}
