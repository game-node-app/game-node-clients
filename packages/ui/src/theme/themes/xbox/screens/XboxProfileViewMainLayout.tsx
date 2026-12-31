import { useContext } from "react";
import { createPortal } from "react-dom";
import type { ProfileViewMainLayoutProps } from "#@/components/profile/view/pages/ProfileViewMainLayout";
import { XboxProfileSideSlot } from "./XboxProfileSideSlot";

/**
 * Xbox overview order. Favorites live beside the gamercard stage, so the page
 * opens on what the player made (captures, reviews) and leaves the heatmap
 * after it. With a third column, the achievements move there.
 */
const XboxProfileViewMainLayout = ({
  notice,
  captures,
  journal,
  highlights,
  achievements,
  footer,
}: ProfileViewMainLayoutProps) => {
  const sideSlot = useContext(XboxProfileSideSlot);

  return (
    <>
      {notice}
      {captures}
      <div
        className={
          sideSlot
            ? "min-w-0"
            : "grid items-start gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
        }
      >
        {highlights}
        {!sideSlot && achievements}
      </div>
      {sideSlot && createPortal(achievements, sideSlot)}
      {journal}
      {footer}
    </>
  );
};

export { XboxProfileViewMainLayout };
