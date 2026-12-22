import type {
  CaptureCropDto,
  CaptureUploadAcceptedDto,
} from "@repo/wrapper/server";
import type { CaptureEditParams } from "../util/captureEdit";
import {
  CAPTURE_MAX_CAPTION_LENGTH,
  CAPTURE_MAX_FILE_SIZE_BYTES,
  type CaptureMomentValue,
  type CaptureSourceValue,
  type CaptureVisibilityValue,
} from "../util/captureConstants";

/**
 * Shared types of the capture upload surfaces (W4 desktop modal, M3/M4 mobile
 * flow). A queue item owns everything the row, the batch panel and the mobile
 * sheet need, so metadata survives partial failures and retries.
 */

export type CaptureUploadStatus =
  | "detecting"
  | "ready"
  | "needs_game"
  | "too_large"
  | "optimizing"
  | "uploading"
  /** Bytes sent; the server is transcoding and the capture is not listed yet. */
  | "processing"
  /** Paused by the server's processing backlog limit; retried automatically. */
  | "waiting"
  /** Accepted and processed: the capture is ready in the gallery. */
  | "published"
  | "failed";

/** Uploads the queue keeps in flight at the same time. */
export const CAPTURE_UPLOAD_CONCURRENCY = 3;

export type CaptureDetectionMethod =
  | "steam_filename"
  | "title_match"
  | "unrecognized";

export interface QueuedCaptureItem {
  localId: string;
  file: File;
  /** Untouched file kept while `file` is an edited export; `null` when unedited. */
  originalFile: File | null;
  /** Adjustments baked into `file`, so the editor can reopen with them. */
  edit: CaptureEditParams | null;
  previewUrl: string;
  selected: boolean;
  status: CaptureUploadStatus;
  /** 0–100. */
  progress: number;
  uploadedBytes: number;
  errorMessage?: string;
  /** Server id returned by the asynchronous upload (202). */
  captureId: string | null;
  /** Client clock when the server accepted the upload; guards the poll. */
  acceptedAt: number | null;
  gameId: number | null;
  gameName: string | null;
  gameCoverUrl: string | null;
  platformLabel: string | null;
  capturedAt: string | null;
  playtimeMinutes: number | null;
  achievementName: string | null;
  detectionMethod: CaptureDetectionMethod;
  caption: string;
  moments: CaptureMomentValue[];
  isSpoiler: boolean;
  /** Opt-in: burn the author's avatar and @ into the photo on upload. */
  signature: boolean;
  spoilerThresholdHours: number;
  visibility: CaptureVisibilityValue;
  source: CaptureSourceValue;
  crop: CaptureCropDto | null;
  /** Steam published file id of a public import; `null` for local files. */
  externalId: string | null;
}

/** Fields a caller pre-fills when adding files (e.g. a public Steam import). */
export type CaptureUploadSeed = Partial<
  Pick<QueuedCaptureItem, "externalId" | "capturedAt" | "caption" | "isSpoiler">
>;

/** Minimal game shape shared by detection suggestions and game search. */
export interface CaptureGameOption {
  id: number;
  name: string;
  coverUrl?: string | null;
}

const CAPTURE_SELECTABLE_STATUSES: ReadonlySet<CaptureUploadStatus> = new Set([
  "detecting",
  "ready",
  "needs_game",
]);

/** Rows the user may check/uncheck for the publish batch. */
export function isCaptureItemSelectable(item: QueuedCaptureItem): boolean {
  return CAPTURE_SELECTABLE_STATUSES.has(item.status);
}

/**
 * Rows whose per-photo details may be edited (including retrying a failed
 * upload with preserved metadata). Published/in-flight/oversized rows are
 * immutable from the UI.
 */
export function isCaptureItemEditable(item: QueuedCaptureItem): boolean {
  return (
    isCaptureItemSelectable(item) ||
    item.status === "failed"
  );
}

/** A queued row can join the publish batch when it is selected and ready. */
export function isCaptureItemPublishable(item: QueuedCaptureItem): boolean {
  return item.selected && item.status === "ready" && item.gameId != null;
}

export const CAPTURE_DEFAULT_SPOILER_THRESHOLD_HOURS = 80;

/** Formats the W4/M3 dropzones and the native mobile picker accept. */
export const CAPTURE_ACCEPTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
] as const;

export const CAPTURE_ACCEPTED_FILE_ACCEPT =
  CAPTURE_ACCEPTED_IMAGE_TYPES.join(",");

/** 280 characters, shared with the caption textareas. */
export const CAPTURE_UPLOAD_CAPTION_MAX = CAPTURE_MAX_CAPTION_LENGTH;

function createLocalId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `capture-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

/** Object URL preview; empty on the server (files only exist in the browser). */
export function createCapturePreviewUrl(file: File): string {
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
    return "";
  }

  return URL.createObjectURL(file);
}

/**
 * Fresh queue item. Files above the 25 MB limit start as `too_large` so the
 * row can offer the client-side WebP optimizer instead of failing at upload.
 */
export function createQueuedCaptureItem(
  file: File,
  source: CaptureSourceValue,
): QueuedCaptureItem {
  const isTooLarge = file.size > CAPTURE_MAX_FILE_SIZE_BYTES;

  return {
    localId: createLocalId(),
    file,
    originalFile: null,
    edit: null,
    previewUrl: createCapturePreviewUrl(file),
    selected: !isTooLarge,
    status: isTooLarge ? "too_large" : "detecting",
    progress: 0,
    uploadedBytes: 0,
    errorMessage: undefined,
    captureId: null,
    acceptedAt: null,
    gameId: null,
    gameName: null,
    gameCoverUrl: null,
    platformLabel: null,
    capturedAt: null,
    playtimeMinutes: null,
    achievementName: null,
    detectionMethod: "unrecognized",
    caption: "",
    moments: [],
    isSpoiler: false,
    signature: false,
    spoilerThresholdHours: CAPTURE_DEFAULT_SPOILER_THRESHOLD_HOURS,
    visibility: "public",
    source,
    crop: null,
    externalId: null,
  };
}

/** Props shared by the W4 modal and its mobile M3/M4 counterpart. */
export interface CaptureUploadModalProps {
  opened: boolean;
  onClose: () => void;
  defaultPinToShowcase?: boolean;
  /**
   * Game pre-filled on every added file, e.g. when uploading from a game page.
   * Detection still reads playtime/date from the file, but never replaces this
   * game; the user can still change it in the batch panel.
   */
  defaultGame?: CaptureGameOption | null;
  /**
   * Called with the captures the server accepted (HTTP 202). They are still
   * processing at this point, so callers must not expect a full
   * `CaptureResponseDto`; refresh the lists and let the processing banner/queue
   * surface them as they become ready.
   */
  onPublished?: (captures: CaptureUploadAcceptedDto[]) => void;
  /**
   * Wires the non-destructive 16:9 crop editor. Omit to hide the "Crop 16:9"
   * action when the host app has no crop surface available.
   */
  onRequestCrop?: (
    previewUrl: string,
    initialCrop: CaptureCropDto | null,
    onConfirm: (crop: CaptureCropDto) => void,
  ) => void;
  onNavigateManageCaptures?: () => void;
  onNavigateSupporter?: () => void;
  /**
   * Files to seed the queue with when the surface opens, e.g. when the upload
   * was started from the post capture picker ("Enviar nova" or a drop).
   */
  initialFiles?: readonly File[];
  /** The captures go into a post: they stay private until it is published. */
  forPost?: boolean;
  /** Reports whether the inline draft currently has queued content. */
  onDraftContentChange?: (hasContent: boolean) => void;
  /** Reports how many queued captures the inline draft currently holds. */
  onDraftCountChange?: (count: number) => void;
}

export type CaptureUploadModalVariant = "auto" | "desktop" | "mobile";

export interface CapturePublishOutcome {
  /**
   * Captures accepted by the asynchronous upload endpoint. They are still
   * processing on the server and only appear in the lists when ready.
   */
  published: CaptureUploadAcceptedDto[];
  failed: QueuedCaptureItem[];
  quotaBlocked: boolean;
  /** Queue items still unpublished after the attempt (needs game, failed…). */
  remainingCount: number;
}
