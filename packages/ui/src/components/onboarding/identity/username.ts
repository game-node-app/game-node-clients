import type { SlugAvailabilityDto } from "@repo/wrapper/server";
import {
  ONBOARDING_USERNAME_MAX_LENGTH,
  ONBOARDING_USERNAME_MIN_LENGTH,
} from "../hooks/useSlugAvailability";

/** Every answer the username field can show while the user types. */
export type IdentityUsernameState =
  | "idle"
  | "checking"
  | "available"
  | "taken"
  | "reserved"
  | "invalid"
  | "own"
  /** The availability read itself failed; the name is not blocked. */
  | "error";

export interface IdentityUsernameStatus {
  state: IdentityUsernameState;
  /**
   * Normalised address the server will store, when it differs from what was
   * typed. Always null for the viewer's own name: it is not an address change.
   */
  slug: string | null;
}

export interface IdentityUsernameInput {
  typed: string;
  /** The username of the signed-in profile, empty while it loads. */
  currentUsername: string;
  availability?: SlugAvailabilityDto;
  isChecking: boolean;
  isError: boolean;
}

/**
 * Sign-up fills the username with a generated placeholder (adjective-noun and
 * four digits). Selecting it on focus saves the first keystroke, and the
 * pattern is narrow enough to leave a chosen name alone.
 */
const GENERATED_USERNAME_PATTERN = /^[a-z]+-[a-z]+\d{4}$/;

export function isGeneratedUsernamePlaceholder(value: string): boolean {
  return GENERATED_USERNAME_PATTERN.test(value.trim());
}

/**
 * Availability shown next to the username field. The current name is "own"
 * before any request so the field starts calm; an uncheckable length is
 * "invalid" immediately, without waiting for the debounce.
 */
export function resolveIdentityUsernameStatus({
  typed,
  currentUsername,
  availability,
  isChecking,
  isError,
}: IdentityUsernameInput): IdentityUsernameStatus {
  const value = typed.trim();

  if (value.length === 0) return { state: "idle", slug: null };
  if (currentUsername && value === currentUsername) {
    return { state: "own", slug: null };
  }

  if (
    value.length < ONBOARDING_USERNAME_MIN_LENGTH ||
    value.length > ONBOARDING_USERNAME_MAX_LENGTH
  ) {
    return { state: "invalid", slug: null };
  }

  if (isChecking) return { state: "checking", slug: null };
  if (isError) return { state: "error", slug: null };
  if (!availability) return { state: "idle", slug: null };

  const slug =
    availability.slug && availability.slug !== value ? availability.slug : null;

  if (availability.available) return { state: "available", slug };

  switch (availability.reason) {
    case "taken":
      return { state: "taken", slug };
    case "reserved":
      return { state: "reserved", slug };
    case "invalid":
      return { state: "invalid", slug };
    default:
      return { state: "available", slug };
  }
}

/**
 * The field may be saved as typed. A failed availability read does not block:
 * the server validates the name again and its 400 lands on the field.
 */
export function canSubmitIdentityUsername(
  status: IdentityUsernameStatus,
): boolean {
  return (
    status.state === "available" ||
    status.state === "own" ||
    status.state === "error"
  );
}
