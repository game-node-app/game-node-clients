import { TitleIconBase, type TitleIconProps } from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid house with an open doorway. */
export function TitleHomeIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <path
        className={classes.home}
        d="M14.15 4.6C15.24 3.75 16.76 3.75 17.85 4.6L26.85 11.6C27.58 12.17 28 13.04 28 13.96V25.8C28 27.02 27.02 28 25.8 28H20V20C20 19.17 19.33 18.5 18.5 18.5H13.5C12.67 18.5 12 19.17 12 20V28H6.2C4.98 28 4 27.02 4 25.8V13.96C4 13.04 4.42 12.17 5.15 11.6L14.15 4.6Z"
      />
    </TitleIconBase>
  );
}
