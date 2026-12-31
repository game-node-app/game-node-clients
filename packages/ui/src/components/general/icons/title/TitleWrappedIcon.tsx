import { TitleIconBase, type TitleIconProps } from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid bento of uneven recap tiles. */
export function TitleWrappedIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <rect
        className={classes.bentoTile1}
        x={4}
        y={4}
        width={11}
        height={14}
        rx={2.8}
      />
      <rect
        className={classes.bentoTile2}
        x={17}
        y={4}
        width={11}
        height={8}
        rx={2.8}
      />
      <rect
        className={classes.bentoTile3}
        x={17}
        y={14}
        width={11}
        height={14}
        rx={2.8}
      />
      <rect
        className={classes.bentoTile4}
        x={4}
        y={20}
        width={11}
        height={8}
        rx={2.8}
      />
    </TitleIconBase>
  );
}
