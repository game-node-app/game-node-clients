import {
  TitleIconCutout,
  TitleIconBase,
  type TitleIconProps,
} from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid newspaper with headline and lines cut out. */
export function TitleBlogIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <g className={classes.blogPage}>
        <TitleIconCutout
          holes={
            <>
              <path className={classes.blogLine1} d="M7 9H19V14.5H7Z" />
              <path className={classes.blogLine2} d="M7 17H19V19.2H7Z" />
              <path className={classes.blogLine3} d="M7 21.4H15V23.6H7Z" />
            </>
          }
        >
          <path d="M5.5 5H20.5C21.33 5 22 5.67 22 6.5V27H6.5C4.57 27 3 25.43 3 23.5V7.5C3 6.12 4.12 5 5.5 5Z" />
        </TitleIconCutout>
      </g>
      <path
        className={classes.blogFold}
        d="M24 10H27C28.1 10 29 10.9 29 12V24C29 25.66 27.66 27 26 27H24V10Z"
      />
    </TitleIconBase>
  );
}
