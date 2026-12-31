import {
  TitleIconCutout,
  TitleIconBase,
  type TitleIconProps,
} from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid robot head with eyes cut out. */
export function TitleAiIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <g className={classes.aiHead}>
        <TitleIconCutout
          holes={
            <>
              <circle className={classes.aiEye1} cx={12.7} cy={17.5} r={2.3} />
              <circle className={classes.aiEye2} cx={19.3} cy={17.5} r={2.3} />
              <rect
                className={classes.aiMouth}
                x={12.2}
                y={22}
                width={7.6}
                height={2}
                rx={1}
              />
            </>
          }
        >
          <rect x={6} y={10.5} width={20} height={17} rx={4.5} />
        </TitleIconCutout>
        <rect x={1.8} y={15.5} width={2.4} height={7} rx={1.2} />
        <rect x={27.8} y={15.5} width={2.4} height={7} rx={1.2} />
      </g>
      <rect
        className={classes.aiStem}
        x={14.9}
        y={6}
        width={2.2}
        height={5.5}
      />
      <circle className={classes.aiTip} cx={16} cy={5} r={2.3} />
    </TitleIconBase>
  );
}
