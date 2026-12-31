import {
  TitleIconCutout,
  TitleIconBase,
  type TitleIconProps,
} from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid compass with the needle cut out of the dial. */
export function TitleExploreIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <g className={classes.exploreDisc}>
        <TitleIconCutout
          holes={
            <g className={classes.exploreNeedle}>
              <path d="M23 9L18.7 18.7L9 23L13.3 13.3Z" />
            </g>
          }
        >
          <circle cx={16} cy={16} r={12.5} />
        </TitleIconCutout>
      </g>
      <circle className={classes.exploreHub} cx={16} cy={16} r={1.65} />
    </TitleIconBase>
  );
}
