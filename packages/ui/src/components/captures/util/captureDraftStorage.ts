import {
  CAPTURE_MOMENTS,
  type CaptureMomentValue,
  type CaptureVisibilityValue,
} from "./captureConstants";

/**
 * Local draft of the upload queue. W7's partial-failure card offers "Save
 * draft" after the connection drops: captions, moments, game and spoiler
 * settings survive a reload even though the binaries cannot be stored.
 *
 * Everything here is best-effort: SSR, private mode and a full quota all make
 * `localStorage` throw, and losing a draft must never break the upload flow.
 */

export const CAPTURE_DRAFT_STORAGE_KEY = "gamenode:captures:upload-draft:v1";

const CAPTURE_DRAFT_VERSION = 1;

const CAPTURE_VISIBILITIES: readonly CaptureVisibilityValue[] = [
  "public",
  "followers",
  "private",
];

export interface CaptureDraftFile {
  filename: string;
  sizeBytes?: number;
  caption?: string | null;
  moments: CaptureMomentValue[];
  gameId?: number | null;
  isSpoiler?: boolean;
  spoilerThresholdMinutes?: number | null;
  visibility?: CaptureVisibilityValue;
}

export interface CaptureUploadDraft {
  version: number;
  savedAt: string;
  userId?: string | null;
  files: CaptureDraftFile[];
}

export type CaptureUploadDraftInput = Omit<
  CaptureUploadDraft,
  "version" | "savedAt"
>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

const readNullableString = (value: unknown): string | null | undefined => {
  if (value === null) return null;

  return typeof value === "string" ? value : undefined;
};

const readNumber = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const readNullableNumber = (value: unknown): number | null | undefined => {
  if (value === null) return null;

  return readNumber(value);
};

const isCaptureMoment = (value: unknown): value is CaptureMomentValue =>
  typeof value === "string" &&
  (CAPTURE_MOMENTS as readonly string[]).includes(value);

const isCaptureVisibility = (value: unknown): value is CaptureVisibilityValue =>
  typeof value === "string" &&
  (CAPTURE_VISIBILITIES as readonly string[]).includes(value);

function sanitizeDraftFile(value: unknown): CaptureDraftFile | null {
  if (!isRecord(value)) return null;

  const filename = readString(value.filename)?.trim();

  if (!filename) return null;

  const moments = Array.isArray(value.moments)
    ? value.moments.filter(isCaptureMoment)
    : [];
  const visibility = isCaptureVisibility(value.visibility)
    ? value.visibility
    : undefined;
  const isSpoiler =
    typeof value.isSpoiler === "boolean" ? value.isSpoiler : undefined;

  return {
    filename,
    sizeBytes: readNumber(value.sizeBytes),
    caption: readNullableString(value.caption),
    moments,
    gameId: readNullableNumber(value.gameId),
    isSpoiler,
    spoilerThresholdMinutes: readNullableNumber(value.spoilerThresholdMinutes),
    visibility,
  };
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Persists the current queue metadata. Returns the stored draft (with the
 * timestamp that was written) or `null` when storage is unavailable.
 * An empty queue clears the previous draft instead of saving an empty one.
 */
export function saveCaptureUploadDraft(
  draft: CaptureUploadDraftInput,
): CaptureUploadDraft | null {
  const storage = getStorage();

  if (!storage) return null;

  const files = Array.isArray(draft.files)
    ? draft.files
        .map(sanitizeDraftFile)
        .filter((file): file is CaptureDraftFile => file !== null)
    : [];

  if (files.length === 0) {
    clearCaptureUploadDraft();
    return null;
  }

  const storedDraft: CaptureUploadDraft = {
    version: CAPTURE_DRAFT_VERSION,
    savedAt: new Date().toISOString(),
    userId: draft.userId ?? null,
    files,
  };

  try {
    storage.setItem(CAPTURE_DRAFT_STORAGE_KEY, JSON.stringify(storedDraft));

    return storedDraft;
  } catch {
    return null;
  }
}

/**
 * Reads the draft for the given account. A draft written by another account
 * is ignored so captions never leak across sign-ins on a shared browser.
 */
export function loadCaptureUploadDraft(
  userId?: string | null,
): CaptureUploadDraft | null {
  const storage = getStorage();

  if (!storage) return null;

  try {
    const rawValue = storage.getItem(CAPTURE_DRAFT_STORAGE_KEY);

    if (!rawValue) return null;

    const parsed: unknown = JSON.parse(rawValue);

    if (!isRecord(parsed) || parsed.version !== CAPTURE_DRAFT_VERSION) {
      return null;
    }

    const draftUserId = readNullableString(parsed.userId);

    if (userId && draftUserId && draftUserId !== userId) {
      return null;
    }

    const files = Array.isArray(parsed.files)
      ? parsed.files
          .map(sanitizeDraftFile)
          .filter((file): file is CaptureDraftFile => file !== null)
      : [];

    if (files.length === 0) return null;

    return {
      version: CAPTURE_DRAFT_VERSION,
      savedAt: readString(parsed.savedAt) ?? new Date(0).toISOString(),
      userId: draftUserId ?? null,
      files,
    };
  } catch {
    return null;
  }
}

export function clearCaptureUploadDraft(): void {
  const storage = getStorage();

  if (!storage) return;

  try {
    storage.removeItem(CAPTURE_DRAFT_STORAGE_KEY);
  } catch {
    // Private mode / full storage: nothing else to do.
  }
}
