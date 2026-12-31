import {
  TitleIconCutout,
  TitleIconBase,
  type TitleIconProps,
} from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid notebook: spine apart from the page, ruled lines cut out. */
export function TitleJournalIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <TitleIconCutout
        holes={
          <>
            <path d="M11 3H13V29H11Z" />
            <path className={classes.journalLine1} d="M16 10H23V12.4H16Z" />
            <path className={classes.journalLine2} d="M16 15.2H23V17.6H16Z" />
          </>
        }
      >
        <rect
          className={classes.journalBook}
          x={5.5}
          y={4}
          width={21}
          height={24}
          rx={3}
        />
      </TitleIconCutout>
    </TitleIconBase>
  );
}
