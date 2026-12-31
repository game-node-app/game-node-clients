import type { ReactNode } from "react";

/** The blocks of the profile overview, so a theme can rearrange them. */
export interface ProfileViewMainLayoutProps {
  /** Shown instead of the library blocks when the viewer cannot see them. */
  notice: ReactNode;
  favorites: ReactNode;
  captures: ReactNode;
  journal: ReactNode;
  /** Reviews and recent activity. */
  highlights: ReactNode;
  achievements: ReactNode;
  footer: ReactNode;
}

const ProfileViewMainLayout = ({
  notice,
  favorites,
  captures,
  journal,
  highlights,
  achievements,
  footer,
}: ProfileViewMainLayoutProps) => (
  <>
    {notice}
    {favorites}
    {captures}
    {journal}
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {highlights}
      {achievements}
    </div>
    {footer}
  </>
);

export { ProfileViewMainLayout };
