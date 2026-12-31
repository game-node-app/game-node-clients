import type { TitleIconProps } from "#@/components/general/icons/title/TitleIcon";
import { buildPresenterComponent } from "#@/context/utils/buildPresenterComponent";
import type { ComponentType } from "react";

export type HeadingIconProps = TitleIconProps & {
  icon: ComponentType<TitleIconProps>;
};

const DefaultHeadingIcon = ({ icon: Icon, ...props }: HeadingIconProps) => (
  <Icon {...props} />
);

/**
 * Title icon of an in-page heading. Apps that already draw it in their top bar
 * (mobile) replace the `HeadingIcon` presenter to leave it out here.
 */
export const HeadingIcon = buildPresenterComponent(
  "HeadingIcon",
  DefaultHeadingIcon,
);
