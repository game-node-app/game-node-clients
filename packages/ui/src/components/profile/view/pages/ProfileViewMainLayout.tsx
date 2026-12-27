import type { ReactNode } from "react";

/** The blocks of the profile overview, so a theme can rearrange them. */
export interface ProfileViewMainLayoutProps {
  /** Shown instead of the library blocks when the viewer cannot see them. */
  notice: ReactNode;
  favorites: ReactNode;
  captures: ReactNode;
  journal: ReactNode;
  highlights: ReactNode;
  footer: ReactNode;
}

const ProfileViewMainLayout = ({
  notice,
  favorites,
  captures,
  journal,
  highlights,
  footer,
}: ProfileViewMainLayoutProps) => (
  <>
    {notice}
    {favorites}
    {captures}
    {journal}
    {highlights}
    {footer}
  </>
);

export { ProfileViewMainLayout };
