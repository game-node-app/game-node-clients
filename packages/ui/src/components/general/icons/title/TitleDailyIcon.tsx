import {
  TitleIconCutout,
  TitleIconBase,
  type TitleIconProps,
} from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid gamepad with the D-pad and buttons cut out. */
export function TitleDailyIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <g className={classes.dailyBody}>
        <TitleIconCutout
          holes={
            <>
              <path
                className={classes.dailyDpad}
                d="M9 11.5H11V14H13.5V16H11V18.5H9V16H6.5V14H9Z"
              />
              <circle
                className={classes.dailyBtn1}
                cx={19.6}
                cy={13.2}
                r={1.65}
              />
              <circle
                className={classes.dailyBtn2}
                cx={23.5}
                cy={16.8}
                r={1.65}
              />
            </>
          }
        >
          <path d="M9.5 7.5H22.5C24.9 7.5 26.8 9.1 27.4 11.1L30 21.5C30.5 23.5 29.4 25.5 27.4 25.5C26.6 25.5 25.8 25.2 25.2 24.7L19.9 20.5H12.1L6.8 24.7C6.2 25.2 5.4 25.5 4.6 25.5C2.6 25.5 1.5 23.5 2 21.5L4.6 11.1C5.2 9.1 7.1 7.5 9.5 7.5Z" />
        </TitleIconCutout>
      </g>
    </TitleIconBase>
  );
}
