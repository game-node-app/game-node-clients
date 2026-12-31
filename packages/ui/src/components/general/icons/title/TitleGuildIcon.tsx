import {
  TitleIconCutout,
  TitleIconBase,
  type TitleIconProps,
} from "./TitleIcon";
import classes from "./TitleIcon.module.css";

const SHIELD_OUTER =
  "M7 4H25V6H27V18H25V22H23V24H19V26H17V28H15V26H13V24H9V22H7V18H5V6H7V4Z";
const SHIELD_CROSS =
  "M14.5 9.5H17.5V13.5H21.5V16.5H17.5V20.5H14.5V16.5H10.5V13.5H14.5V9.5Z";

/** Solid pixel shield with the cross cut out. */
export function TitleGuildIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <g className={classes.guildShield}>
        <TitleIconCutout
          holes={<path className={classes.guildCross} d={SHIELD_CROSS} />}
        >
          <path d={SHIELD_OUTER} />
        </TitleIconCutout>
      </g>
    </TitleIconBase>
  );
}
