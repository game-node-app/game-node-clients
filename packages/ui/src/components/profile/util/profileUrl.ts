const PROFILE_PUBLIC_ORIGIN = "https://gamenode.app";

/** The identifying fields of a profile a public link can be built from. */
export interface ProfileAddress {
  userId: string;
  slug?: string | null;
}

/**
 * Public link of a profile: its own address (`gamenode.app/<slug>`) when it has
 * one, so every share points at the canonical URL, and the id page otherwise
 * (profiles without a latin username).
 */
export function getProfilePublicUrl(profile: ProfileAddress): string {
  const slug = profile.slug?.trim();
  if (slug) {
    return `${PROFILE_PUBLIC_ORIGIN}/${encodeURIComponent(slug)}`;
  }
  return `${PROFILE_PUBLIC_ORIGIN}/profile/${encodeURIComponent(profile.userId)}`;
}
