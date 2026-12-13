import { useEffect, useState } from "react";

const STORAGE_PREFIX = "gn-captures-spoiler-blur";

function storageKey(viewerId: string | null | undefined): string {
  return `${STORAGE_PREFIX}:${viewerId ?? "anonymous"}`;
}

function readPreference(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;

  try {
    const stored = window.localStorage.getItem(key);

    return stored == null ? fallback : stored === "1";
  } catch {
    return fallback;
  }
}

function writePreference(key: string, value: boolean): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // Private mode / blocked storage: the toggle still works for this session.
  }
}

/**
 * "No spoilers" switch of the game page captures tab. Defaults to on and is
 * persisted per viewer (anonymous viewers included), so the choice follows the
 * person across visits without touching the server.
 */
export function useSpoilerBlurPreference(
  viewerId: string | null | undefined,
): [boolean, (value: boolean) => void] {
  const key = storageKey(viewerId);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate the device preference after mount
    setEnabled(readPreference(key, true));
  }, [key]);

  const update = (value: boolean) => {
    setEnabled(value);
    writePreference(key, value);
  };

  return [enabled, update];
}
