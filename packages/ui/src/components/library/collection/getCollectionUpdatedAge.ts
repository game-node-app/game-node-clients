/**
 * Relative age of a collection, split into a translation unit and its count.
 * Kept outside the component so rendering stays pure (the current time is read
 * once per call instead of inline in JSX).
 */
export type CollectionUpdatedAge =
  | { unit: "justNow" }
  | { unit: "minutes" | "hours" | "days" | "months" | "years"; count: number };

export function getCollectionUpdatedAge(
  updatedAt: string,
  now: number = Date.now(),
): CollectionUpdatedAge | undefined {
  const timestamp = new Date(updatedAt).getTime();
  if (Number.isNaN(timestamp)) return undefined;

  const minutes = Math.max(0, Math.floor((now - timestamp) / 60_000));
  if (minutes < 1) return { unit: "justNow" };
  if (minutes < 60) return { unit: "minutes", count: minutes };

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { unit: "hours", count: hours };

  const days = Math.floor(hours / 24);
  if (days < 30) return { unit: "days", count: days };

  const months = Math.floor(days / 30);
  if (months < 12) return { unit: "months", count: months };

  return { unit: "years", count: Math.floor(days / 365) };
}
