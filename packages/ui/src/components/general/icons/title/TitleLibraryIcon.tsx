import { TitleIconBase, type TitleIconProps } from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid shelf of books, the last one leaning. */
export function TitleLibraryIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <path
        className={classes.libraryBook1}
        fillRule="evenodd"
        d="M5.4 4.5H8C8.88 4.5 9.6 5.22 9.6 6.1V25.9C9.6 26.78 8.88 27.5 8 27.5H5.4C4.52 27.5 3.8 26.78 3.8 25.9V6.1C3.8 5.22 4.52 4.5 5.4 4.5ZM3.8 9V11.2H9.6V9Z"
      />
      <path
        className={classes.libraryBook2}
        fillRule="evenodd"
        d="M13.2 7.5H15.8C16.68 7.5 17.4 8.22 17.4 9.1V25.9C17.4 26.78 16.68 27.5 15.8 27.5H13.2C12.32 27.5 11.6 26.78 11.6 25.9V9.1C11.6 8.22 12.32 7.5 13.2 7.5ZM11.6 12.2V14.4H17.4V12.2Z"
      />
      <g className={classes.libraryBook3}>
        <path
          transform="rotate(-12 23.4 27.8)"
          fillRule="evenodd"
          d="M25 6.8H27.6C28.48 6.8 29.2 7.52 29.2 8.4V26.2C29.2 27.08 28.48 27.8 27.6 27.8H25C24.12 27.8 23.4 27.08 23.4 26.2V8.4C23.4 7.52 24.12 6.8 25 6.8ZM23.4 11.3V13.5H29.2V11.3Z"
        />
      </g>
    </TitleIconBase>
  );
}
