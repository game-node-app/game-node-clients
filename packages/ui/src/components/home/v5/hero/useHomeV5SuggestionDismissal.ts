import { useEffect, useState } from "react";

const STORAGE_PREFIX = "gn-home-v5:status-suggestion-dismissed";

function getStorageKey(
  userId: string | undefined,
  gameId: number | undefined,
): string | undefined {
  if (!userId || gameId == null) return undefined;
  return `${STORAGE_PREFIX}:${userId}:${gameId}`;
}

/**
 * "Agora não" of the status suggestion, remembered on the device per user and
 * game (annotation: the choice is stored locally and the suggestion never
 * comes back for that game).
 */
export function useHomeV5SuggestionDismissal(
  userId: string | undefined,
  gameId: number | undefined,
): [dismissed: boolean, dismiss: () => void] {
  const storageKey = getStorageKey(userId, gameId);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!storageKey || typeof window === "undefined") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets when the focus game changes
      setDismissed(false);
      return;
    }
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a device-only preference
      setDismissed(window.localStorage.getItem(storageKey) === "1");
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage unavailable
      setDismissed(false);
    }
  }, [storageKey]);

  const dismiss = () => {
    setDismissed(true);
    if (!storageKey || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // storage unavailable: the suggestion is only dismissed for this render
    }
  };

  return [dismissed, dismiss];
}
