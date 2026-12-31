import { TitleIconBase, type TitleIconProps } from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid lightning bolt. */
export function TitleActivityIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <path
        className={classes.activityBolt}
        d="M17.5 4V13.5H25.5L14.5 28V18.5H6.5Z"
        stroke="var(--gn-brand)"
        strokeWidth={2.4}
      />
    </TitleIconBase>
  );
}
