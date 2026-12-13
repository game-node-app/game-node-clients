export interface IdentitySaveInput {
  /** Username of the profile on the server. */
  initialUsername: string;
  /** Value of the username field. */
  username: string;
  initialBio: string;
  bio: string;
  /** A preset avatar was chosen and still has to be uploaded. */
  hasPendingAvatar: boolean;
}

/**
 * What the identity step has to write, so Continue only saves what changed:
 * resending the current username would start the 30 day cooldown again, and an
 * untouched bio must never overwrite a longer one.
 */
export interface IdentitySavePlan {
  username?: string;
  bio?: string;
  uploadAvatar: boolean;
  hasChanges: boolean;
}

export function planIdentitySave({
  initialUsername,
  username,
  initialBio,
  bio,
  hasPendingAvatar,
}: IdentitySaveInput): IdentitySavePlan {
  const nextUsername = username.trim();
  const usernameChanged =
    nextUsername.length > 0 && nextUsername !== initialUsername;

  return {
    ...(usernameChanged ? { username: nextUsername } : {}),
    ...(bio !== initialBio ? { bio } : {}),
    uploadAvatar: hasPendingAvatar,
    hasChanges: usernameChanged || bio !== initialBio || hasPendingAvatar,
  };
}

/** Server message fragments of the profile PATCH that belong on the field. */
export type UsernameServerErrorKey =
  | "onboarding.identity.usernameChangeHelp"
  | "onboarding.identity.usernameReserved"
  | "onboarding.identity.usernameTaken";

export function getUsernameServerErrorKey(
  message: string,
): UsernameServerErrorKey | null {
  const value = message.toLowerCase();

  if (value.includes("30 days"))
    return "onboarding.identity.usernameChangeHelp";
  if (value.includes("reserved")) return "onboarding.identity.usernameReserved";
  if (value.includes("already exist") || value.includes("already taken")) {
    return "onboarding.identity.usernameTaken";
  }

  return null;
}
