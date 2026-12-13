/** Same-tab and cross-tab notification for the dismissal marker. */
const CHANGE_EVENT = "gn-onboarding-resume-card-change";

function storageKey(userId: string) {
  return `gn-onboarding-resume-card:${userId}`;
}

/** Whether the viewer dismissed the onboarding card on Home. */
export function isResumeCardDismissed(userId: string): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(storageKey(userId)) != null;
  } catch {
    // Storage unavailable (private mode): keep showing the card.
    return false;
  }
}

/** Remembers the dismissal of the onboarding card, per user. */
export function dismissResumeCard(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(userId), "1");
  } catch {
    // Nothing persisted; the card stays for this session.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Subscribes to dismissal changes. `localStorage` events only reach other tabs,
 * so the setter also dispatches its own event for the current one.
 */
export function subscribeToResumeCardDismissal(
  onStoreChange: () => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}
