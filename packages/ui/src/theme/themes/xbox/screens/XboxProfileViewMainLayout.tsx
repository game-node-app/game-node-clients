import type { ProfileViewMainLayoutProps } from "#@/components/profile/view/pages/ProfileViewMainLayout";

/**
 * Xbox overview order. Favorites live in the gamercard stage, so the page opens
 * on what the player made (captures, reviews) and leaves the heatmap after it.
 */
const XboxProfileViewMainLayout = ({
  notice,
  captures,
  journal,
  highlights,
  footer,
}: ProfileViewMainLayoutProps) => (
  <>
    {notice}
    {captures}
    {highlights}
    {journal}
    {footer}
  </>
);

export { XboxProfileViewMainLayout };
