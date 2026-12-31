import { TitleIconBase, type TitleIconProps } from "./TitleIcon";
import classes from "./TitleIcon.module.css";

/** Solid 2 × 2 grid of covers. */
export function TitleCollectionsIcon(props: TitleIconProps) {
  return (
    <TitleIconBase {...props}>
      <rect
        className={classes.gridTile1}
        x={4}
        y={4}
        width={11}
        height={11}
        rx={2.8}
      />
      <rect
        className={classes.gridTile2}
        x={17}
        y={4}
        width={11}
        height={11}
        rx={2.8}
      />
      <rect
        className={classes.gridTile3}
        x={4}
        y={17}
        width={11}
        height={11}
        rx={2.8}
      />
      <rect
        className={classes.gridTile4}
        x={17}
        y={17}
        width={11}
        height={11}
        rx={2.8}
      />
    </TitleIconBase>
  );
}
