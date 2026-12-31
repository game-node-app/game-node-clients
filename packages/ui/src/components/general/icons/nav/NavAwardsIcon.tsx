import { NavSolidIcon, type NavIconProps } from "./NavIcon";

const BODY =
  "M5 7.5C5 4.73858 7.23858 2.5 10 2.5C12.7614 2.5 15 4.73858 15 7.5C15 10.2614 12.7614 12.5 10 12.5C7.23858 12.5 5 10.2614 5 7.5Z";

const STROKES =
  "M10 12.5L12.8333 17.4083L14.165 14.7142L17.1633 14.9075L14.33 10M5.66667 10L2.83667 14.9083L5.835 14.715L7.16667 17.4083L10 12.5";

/** Tabler `award` on the nav grid; solid medal with the ribbons kept as lines. */
export function NavAwardsIcon(props: NavIconProps) {
  return (
    <NavSolidIcon
      outline={`${BODY}${STROKES}`}
      body={BODY}
      strokes={STROKES}
      {...props}
    />
  );
}
