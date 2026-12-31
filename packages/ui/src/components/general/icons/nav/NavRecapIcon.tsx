import { NavSolidIcon, type NavIconProps } from "./NavIcon";

const HANDS = "M10 6.66667V10L11.6667 11.6667";

const ARROW = "M2.5 16.6667V12.5H6.66667";

const RING =
  "M2.54167 9.16667C2.99 5.41 6.19 2.5 10 2.5C14.1421 2.5 17.5 5.85786 17.5 10C17.5 14.1421 14.1421 17.5 10 17.5C6.9 17.5 4.24 15.62 3.09 12.93";

/** Tabler `history` on the nav grid; the hands are cut out of the solid clock. */
export function NavRecapIcon(props: NavIconProps) {
  return (
    <NavSolidIcon
      outline={`${HANDS}${RING}${ARROW}`}
      body={`${RING}Z`}
      cutout={HANDS}
      strokes={ARROW}
      {...props}
    />
  );
}
