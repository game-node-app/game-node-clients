import { createElement } from "react";
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { randomId } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import type {
  AddCaptureAlbumItemsDto,
  ApplyPaletteAccentDto,
  BulkCaptureActionDto,
  BulkCaptureActionResponseDto,
  CaptureAlbumDetailDto,
  CaptureCommentRemovedResponseDto,
  CaptureCommentResponseDto,
  CaptureCropDto,
  CaptureLikeResponseDto,
  CaptureReportReceiptResponseDto,
  CaptureResponseDto,
  CaptureSaveResponseDto,
  CaptureShowcaseResponseDto,
  CaptureSpoilerFlagResponseDto,
  CaptureUploadAcceptedDto,
  CreateCaptureAlbumDto,
  DetectCaptureContextRequestDto,
  DetectCaptureContextResponseDto,
  PaginatedSavedCapturesResponseDto,
  ReportCaptureDto,
  UpdateCaptureAlbumDto,
  UpdateCaptureDto,
  UpdateShowcaseDto,
} from "@repo/wrapper/server";
import { ApiError, CapturesService, OpenAPI } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { createErrorNotification, useRouter } from "#@/util";
import type {
  CaptureMomentValue,
  CaptureSourceValue,
  CaptureVisibilityValue,
} from "../util/captureConstants";
import {
  capturesKeys,
  invalidateAllCaptureQueries,
  invalidateCaptureContentQueries,
} from "./captureQueryKeys";
import { SavedCaptureToast } from "./SavedCaptureToast";
import {
  patchFeedCaptureComments,
  removeCaptureFromFeedQueries,
} from "#@/components/feed/hooks/feedCache";

/* -------------------------------------------------------------------------- */
/*                                Upload (W4)                                 */
/* -------------------------------------------------------------------------- */

export interface CaptureUploadProgress {
  /** Bytes already sent. */
  loaded: number;
  /** Total bytes of the multipart body (usually the file size). */
  total: number;
  /** `loaded / total`, from 0 to 1. */
  progress: number;
}

export type CaptureUploadErrorCode =
  | "CAPTURE_QUOTA_EXCEEDED"
  | "CAPTURE_FILE_TOO_LARGE"
  | "CAPTURE_ALREADY_IMPORTED"
  | "CAPTURE_DAILY_LIMIT_REACHED"
  | "CAPTURE_INVALID_IMAGE"
  | "CAPTURE_PROCESSING_BACKLOG"
  | "CAPTURE_UPLOAD_NETWORK_ERROR"
  | "CAPTURE_UPLOAD_ABORTED";

export interface CaptureUploadErrorBody {
  statusCode?: number;
  code?: CaptureUploadErrorCode | (string & {});
  message?: string | string[];
  maxBytes?: number;
  usedBytes?: number;
  limitBytes?: number;
  totalCaptures?: number;
  isSupporter?: boolean;
  /** Free-account uploads allowed per rolling 24 hours (daily limit error). */
  dailyLimit?: number;
  /** Captures already processing when the backlog limit was hit. */
  processingCount?: number;
  /** Owner-wide cap of captures processing at the same time. */
  maxProcessing?: number;
  /** Delay the client should wait before retrying a backlogged upload. */
  retryAfterSeconds?: number;
}

export interface UploadCaptureVariables {
  /** Binary appended as the `file` multipart field. */
  file: File;
  gameId?: number;
  platformLabel?: string;
  caption?: string;
  moments?: CaptureMomentValue[];
  isSpoiler?: boolean;
  spoilerThresholdMinutes?: number;
  visibility?: CaptureVisibilityValue;
  /** Keeps the capture private until the post that uses it is published. */
  forPost?: boolean;
  source?: CaptureSourceValue;
  pinToShowcase?: boolean;
  crop?: CaptureCropDto | null;
  capturedAt?: string;
  /** Steam published file id; only valid with `source: "steam_public"`. */
  externalId?: string;
  /** Called with real XHR progress so W4 can render the upload bar. */
  onProgress?: (progress: CaptureUploadProgress) => void;
  signal?: AbortSignal;
}

const CAPTURE_UPLOAD_PATH = "/v1/captures/upload";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseJsonResponse(text: string): unknown {
  if (!text) return null;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function getUploadErrorMessage(body: unknown, fallback: string): string {
  if (!isRecord(body)) return fallback;

  const message = body.message;

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  if (Array.isArray(message)) {
    const messages = message.filter(
      (entry): entry is string => typeof entry === "string",
    );

    if (messages.length > 0) return messages.join("; ");
  }

  return fallback;
}

/** Structured error body attached to a failed upload, when the API sent one. */
export function getCaptureUploadErrorBody(
  error: unknown,
): CaptureUploadErrorBody | null {
  if (!(error instanceof ApiError) || !isRecord(error.body)) return null;

  return error.body as CaptureUploadErrorBody;
}

export function isCaptureQuotaExceededError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 413 &&
    getCaptureUploadErrorBody(error)?.code === "CAPTURE_QUOTA_EXCEEDED"
  );
}

export function isCaptureFileTooLargeError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 413 &&
    getCaptureUploadErrorBody(error)?.code === "CAPTURE_FILE_TOO_LARGE"
  );
}

/** 429 from the upload endpoint when a free account hit its daily upload cap. */
export function isCaptureDailyLimitError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 429 &&
    getCaptureUploadErrorBody(error)?.code === "CAPTURE_DAILY_LIMIT_REACHED"
  );
}

/** 409 from the upload endpoint when the Steam screenshot was already imported. */
export function isCaptureAlreadyImportedError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 409 &&
    getCaptureUploadErrorBody(error)?.code === "CAPTURE_ALREADY_IMPORTED"
  );
}

/** 400 from the upload endpoint when the file is not a decodable image. */
export function isCaptureInvalidImageError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 400 &&
    getCaptureUploadErrorBody(error)?.code === "CAPTURE_INVALID_IMAGE"
  );
}

/**
 * 429 from the upload endpoint when the owner already has `maxProcessing`
 * captures in the background queue. The queue pauses and retries automatically.
 */
export function isCaptureProcessingBacklogError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 429 &&
    getCaptureUploadErrorBody(error)?.code === "CAPTURE_PROCESSING_BACKLOG"
  );
}

function appendUploadFields(
  formData: FormData,
  body: Omit<UploadCaptureVariables, "file" | "onProgress" | "signal">,
) {
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined || value === null) continue;

    if (Array.isArray(value) || typeof value === "object") {
      formData.append(key, JSON.stringify(value));
      continue;
    }

    formData.append(key, String(value));
  }
}

async function resolveUploadToken(): Promise<string | undefined> {
  const { TOKEN } = OpenAPI;

  if (!TOKEN) return undefined;

  const token =
    typeof TOKEN === "string"
      ? TOKEN
      : await TOKEN({ method: "POST", url: CAPTURE_UPLOAD_PATH });

  return token || undefined;
}

/**
 * Multipart upload through `XMLHttpRequest` (fetch cannot report upload
 * progress). Cookies ride along via `withCredentials`; on native builds the
 * wrapper's bearer token is forwarded the same way the generated client does.
 *
 * The endpoint answers 202 with the accepted capture: transcoding happens in a
 * background queue, so this only means "the server has the bytes".
 */
async function uploadCaptureWithProgress(
  variables: UploadCaptureVariables,
): Promise<CaptureUploadAcceptedDto> {
  if (typeof XMLHttpRequest === "undefined") {
    throw new Error("Capture uploads require a browser.");
  }

  const { file, onProgress, signal, ...body } = variables;
  const url = `${OpenAPI.BASE}${CAPTURE_UPLOAD_PATH}`;
  const requestOptions = { method: "POST" as const, url: CAPTURE_UPLOAD_PATH };
  const formData = new FormData();

  formData.append("file", file, file.name);
  appendUploadFields(formData, body);

  const token = await resolveUploadToken();

  const createAbortError = () =>
    new ApiError(
      requestOptions,
      {
        url,
        ok: false,
        status: 0,
        statusText: "",
        body: { code: "CAPTURE_UPLOAD_ABORTED" },
      },
      "Capture upload aborted.",
    );

  return new Promise<CaptureUploadAcceptedDto>((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open("POST", url, true);
    xhr.withCredentials = true;
    xhr.setRequestHeader("Accept", "application/json");

    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    const handleSignalAbort = () => xhr.abort();
    signal?.addEventListener("abort", handleSignalAbort);

    const cleanup = () => {
      signal?.removeEventListener("abort", handleSignalAbort);
    };

    const reportProgress = (loaded: number, total: number) => {
      const safeTotal = total > 0 ? total : file.size;
      const safeLoaded = Math.min(loaded, safeTotal);

      onProgress?.({
        loaded: safeLoaded,
        total: safeTotal,
        progress: safeTotal > 0 ? safeLoaded / safeTotal : 0,
      });
    };

    xhr.upload.onprogress = (event) => {
      const total =
        event.lengthComputable && event.total > 0 ? event.total : file.size;

      reportProgress(event.loaded, total);
    };

    xhr.onload = () => {
      cleanup();

      const responseBody = parseJsonResponse(xhr.responseText);
      const apiResult = {
        url,
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        statusText: xhr.statusText,
        body: responseBody,
      };

      if (!apiResult.ok) {
        reject(
          new ApiError(
            requestOptions,
            apiResult,
            getUploadErrorMessage(responseBody, xhr.statusText),
          ),
        );
        return;
      }

      if (!isRecord(responseBody)) {
        reject(
          new ApiError(
            requestOptions,
            apiResult,
            "The upload response was not a capture payload.",
          ),
        );
        return;
      }

      if (typeof responseBody.id !== "string") {
        reject(
          new ApiError(
            requestOptions,
            apiResult,
            "The upload response did not include the accepted capture id.",
          ),
        );
        return;
      }

      reportProgress(file.size, file.size);
      resolve(responseBody as CaptureUploadAcceptedDto);
    };

    xhr.onerror = () => {
      cleanup();
      reject(
        new ApiError(
          requestOptions,
          {
            url,
            ok: false,
            status: 0,
            statusText: xhr.statusText,
            body: { code: "CAPTURE_UPLOAD_NETWORK_ERROR" },
          },
          xhr.statusText || "Network error while uploading the capture.",
        ),
      );
    };

    xhr.onabort = () => {
      cleanup();
      reject(createAbortError());
    };

    xhr.ontimeout = () => {
      cleanup();
      reject(
        new ApiError(
          requestOptions,
          {
            url,
            ok: false,
            status: 0,
            statusText: xhr.statusText,
            body: { code: "CAPTURE_UPLOAD_NETWORK_ERROR" },
          },
          "Capture upload timed out.",
        ),
      );
    };

    if (signal?.aborted) {
      cleanup();
      reject(createAbortError());
      return;
    }

    xhr.send(formData);
  });
}

/**
 * Publishes one capture. W4 calls it per queue item and reads
 * `variables.onProgress` for the real `3,2 de 5,1 MB · 62%` bar. Structured
 * 413 quota errors are rethrown untouched so the surface can show
 * `CaptureQuotaFullCard` instead of a generic toast.
 *
 * The endpoint is asynchronous: it resolves with the accepted capture (HTTP
 * 202) and never invalidates the lists per upload. The queue batches those
 * invalidations once captures become ready.
 */
export function useUploadCaptureMutation(
  options: { notifyOnError?: boolean } = {},
) {
  const queryClient = useQueryClient();
  const notifyOnError = options.notifyOnError ?? true;

  return useMutation<
    CaptureUploadAcceptedDto,
    ApiError,
    UploadCaptureVariables
  >({
    mutationKey: ["captures", "upload"],
    mutationFn: (variables) => uploadCaptureWithProgress(variables),
    onError: (error) => {
      const body = getCaptureUploadErrorBody(error);

      if (body?.code === "CAPTURE_QUOTA_EXCEEDED") {
        // Refresh the quota so the surface can show the current numbers.
        void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
        return;
      }

      // Other structured upload errors have per-item UI in the queue.
      if (!body?.code && notifyOnError) {
        createErrorNotification(error);
      }
    },
  });
}

/* -------------------------------------------------------------------------- */
/*                              Cache helpers                                 */
/* -------------------------------------------------------------------------- */

interface CaptureToggleContext {
  snapshots: Array<[QueryKey, unknown]>;
}

function patchCaptureLike<T>(value: T, captureId: string, liked: boolean): T {
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((entry) => {
      const patched = patchCaptureLike(entry, captureId, liked);
      if (patched !== entry) changed = true;
      return patched;
    });

    return (changed ? next : value) as T;
  }

  if (value === null || typeof value !== "object") return value;

  const record = value as Record<string, unknown>;

  if (
    record.id === captureId &&
    typeof record.likesCount === "number" &&
    typeof record.isLikedByViewer === "boolean"
  ) {
    if (record.isLikedByViewer === liked) return value;

    return {
      ...record,
      isLikedByViewer: liked,
      likesCount: Math.max(0, record.likesCount + (liked ? 1 : -1)),
    } as T;
  }

  let changed = false;
  const nextRecord: Record<string, unknown> = {};

  for (const [key, entry] of Object.entries(record)) {
    const patched = patchCaptureLike(entry, captureId, liked);
    if (patched !== entry) changed = true;
    nextRecord[key] = patched;
  }

  return (changed ? nextRecord : value) as T;
}

function patchCaptureSave<T>(value: T, captureId: string, saved: boolean): T {
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((entry) => {
      const patched = patchCaptureSave(entry, captureId, saved);
      if (patched !== entry) changed = true;
      return patched;
    });

    return (changed ? next : value) as T;
  }

  if (value === null || typeof value !== "object") return value;

  const record = value as Record<string, unknown>;

  // `savesCount` is owner-only and may be null, so it never gates the patch:
  // only the viewer's own save flag changes here.
  if (record.id === captureId && typeof record.isSavedByViewer === "boolean") {
    if (record.isSavedByViewer === saved) return value;

    return {
      ...record,
      isSavedByViewer: saved,
    } as T;
  }

  let changed = false;
  const nextRecord: Record<string, unknown> = {};

  for (const [key, entry] of Object.entries(record)) {
    const patched = patchCaptureSave(entry, captureId, saved);
    if (patched !== entry) changed = true;
    nextRecord[key] = patched;
  }

  return (changed ? nextRecord : value) as T;
}

/**
 * Drops one capture from every cached page of the saved list. Unsaving also
 * removes it locally so the grid does not keep showing it until the refetch.
 */
function removeCaptureFromSavedCaches(
  queryClient: QueryClient,
  captureId: string,
) {
  queryClient.setQueriesData<InfiniteData<PaginatedSavedCapturesResponseDto>>(
    { queryKey: ["captures", "saved"] },
    (data) => {
      if (!data) return data;

      let changed = false;
      const pages = data.pages.map((page) => {
        const nextData = page.data.filter(
          (capture) => capture.id !== captureId,
        );
        if (nextData.length === page.data.length) return page;

        changed = true;
        return { ...page, data: nextData };
      });

      return changed ? { ...data, pages } : data;
    },
  );
}

function updateCaptureCaches(
  queryClient: QueryClient,
  captureId: string,
  updater: <T>(value: T) => T,
  viewerId: string | null,
) {
  queryClient.setQueriesData({ queryKey: capturesKeys.all }, (data) =>
    updater(data),
  );
  // Only patch the feed cache of the viewer who performed the action.
  queryClient.setQueriesData(
    {
      predicate: (query) =>
        query.queryKey[0] === "feed" &&
        (query.queryKey[2] ?? null) === viewerId,
    },
    (data) => (data ? updater(data) : data),
  );
}

function updateAlbumDetailCaches(
  queryClient: QueryClient,
  albumId: string,
  album: CaptureAlbumDetailDto,
) {
  queryClient.setQueriesData(
    { queryKey: ["captures", "albums", "detail", albumId] },
    album,
  );
}

function rollbackSnapshots(
  queryClient: QueryClient,
  context: CaptureToggleContext | undefined,
) {
  context?.snapshots.forEach(([queryKey, data]) => {
    queryClient.setQueryData(queryKey, data);
  });
}

function invalidateAlbumQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    queryKey: ["captures", "albums"],
  });
  void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
}

/* -------------------------------------------------------------------------- */
/*                               Single capture                               */
/* -------------------------------------------------------------------------- */

export interface UpdateCaptureVariables {
  captureId: string;
  update: UpdateCaptureDto;
}

export function useDetectCaptureContextMutation() {
  return useMutation<
    DetectCaptureContextResponseDto,
    ApiError,
    DetectCaptureContextRequestDto
  >({
    mutationKey: ["captures", "detect-context"],
    mutationFn: (request) =>
      CapturesService.capturesControllerDetectContextV1(request),
    onError: createErrorNotification,
  });
}

export function useUpdateCaptureMutation() {
  const queryClient = useQueryClient();

  return useMutation<CaptureResponseDto, ApiError, UpdateCaptureVariables>({
    mutationKey: ["captures", "update"],
    mutationFn: ({ captureId, update }) =>
      CapturesService.capturesControllerUpdateV1(captureId, update),
    onSuccess: () => {
      invalidateCaptureContentQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
    onError: createErrorNotification,
  });
}

export function useDeleteCaptureMutation() {
  const queryClient = useQueryClient();
  const userId = useUserId();

  return useMutation<void, ApiError, { captureId: string }>({
    mutationKey: ["captures", "delete"],
    mutationFn: ({ captureId }) =>
      CapturesService.capturesControllerRemoveV1(captureId),
    onSuccess: (_data, { captureId }) => {
      queryClient.removeQueries({
        queryKey: ["captures", "detail", captureId],
      });
      removeCaptureFromFeedQueries(queryClient, captureId, userId ?? null);
      invalidateCaptureContentQueries(queryClient);
    },
    onError: createErrorNotification,
  });
}

export function useBulkCaptureActionMutation() {
  const queryClient = useQueryClient();
  const userId = useUserId();

  return useMutation<
    BulkCaptureActionResponseDto,
    ApiError,
    BulkCaptureActionDto
  >({
    mutationKey: ["captures", "bulk"],
    mutationFn: (action) =>
      CapturesService.capturesControllerBulkActionV1(action),
    onSuccess: (_data, action) => {
      if (action.action === "delete") {
        action.captureIds.forEach((captureId) => {
          queryClient.removeQueries({
            queryKey: ["captures", "detail", captureId],
          });
          removeCaptureFromFeedQueries(queryClient, captureId, userId ?? null);
        });
      }

      // Album membership and showcase ordering never change the Journal.
      if (
        action.action === "add_to_album" ||
        action.action === "pin_to_showcase"
      ) {
        invalidateAllCaptureQueries(queryClient);
        return;
      }

      invalidateCaptureContentQueries(queryClient);
      if (action.action !== "delete") {
        void queryClient.invalidateQueries({ queryKey: ["feed"] });
      }
    },
    onError: createErrorNotification,
  });
}

/* -------------------------------------------------------------------------- */
/*                              Like / save / UGC                             */
/* -------------------------------------------------------------------------- */

export interface ToggleCaptureLikeVariables {
  captureId: string;
  /** Target state: `true` likes, `false` unlikes. */
  liked: boolean;
}

export function useToggleCaptureLikeMutation() {
  const queryClient = useQueryClient();
  const userId = useUserId();

  return useMutation<
    CaptureLikeResponseDto,
    ApiError,
    ToggleCaptureLikeVariables,
    CaptureToggleContext
  >({
    mutationKey: ["captures", "like"],
    mutationFn: ({ captureId, liked }) =>
      liked
        ? CapturesService.capturesControllerLikeV1(captureId)
        : CapturesService.capturesControllerUnlikeV1(captureId),
    onMutate: async ({ captureId, liked }) => {
      await queryClient.cancelQueries({ queryKey: capturesKeys.all });
      await queryClient.cancelQueries({ queryKey: ["feed"] });

      const snapshots = [
        ...queryClient.getQueriesData({ queryKey: capturesKeys.all }),
        ...queryClient.getQueriesData({ queryKey: ["feed"] }),
      ];

      updateCaptureCaches(
        queryClient,
        captureId,
        (value) => patchCaptureLike(value, captureId, liked),
        userId ?? null,
      );

      return { snapshots };
    },
    onError: (error, _variables, context) => {
      rollbackSnapshots(queryClient, context);
      createErrorNotification(error);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
    },
  });
}

export interface ToggleCaptureSaveVariables {
  captureId: string;
  /** Target state: `true` saves, `false` unsaves. */
  saved: boolean;
}

export interface ToggleCaptureSaveOptions {
  /**
   * Show the "saved" toast after a successful save. Defaults to `true`; the
   * saved page's Undo action passes `false`.
   */
  notifyOnSave?: boolean;
}

export function useToggleCaptureSaveMutation(
  options: ToggleCaptureSaveOptions = {},
) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const userId = useUserId();
  const { t } = useTranslation();

  return useMutation<
    CaptureSaveResponseDto,
    ApiError,
    ToggleCaptureSaveVariables,
    CaptureToggleContext
  >({
    mutationKey: ["captures", "save"],
    mutationFn: ({ captureId, saved }) =>
      saved
        ? CapturesService.capturesControllerSaveV1(captureId)
        : CapturesService.capturesControllerUnsaveV1(captureId),
    onMutate: async ({ captureId, saved }) => {
      await queryClient.cancelQueries({ queryKey: capturesKeys.all });
      await queryClient.cancelQueries({ queryKey: ["feed"] });

      const snapshots = [
        ...queryClient.getQueriesData({ queryKey: capturesKeys.all }),
        ...queryClient.getQueriesData({ queryKey: ["feed"] }),
      ];

      updateCaptureCaches(
        queryClient,
        captureId,
        (value) => patchCaptureSave(value, captureId, saved),
        userId ?? null,
      );

      if (!saved) {
        removeCaptureFromSavedCaches(queryClient, captureId);
      }

      return { snapshots };
    },
    onSuccess: (_data, { saved }) => {
      if (!saved || options.notifyOnSave === false) return;

      // The toast carries an explicit id so "View saved" can dismiss it
      // before navigating; otherwise it lingers over the saved grid.
      const notificationId = randomId();

      // The hook lives in a `.ts` file, so the toast body is built with
      // `createElement` instead of JSX.
      notifications.show({
        id: notificationId,
        message: createElement(SavedCaptureToast, {
          message: t("captures.saved.savedToast"),
          actionLabel: t("captures.saved.viewSaved"),
          onAction: () => {
            notifications.hide(notificationId);
            void router.push("/captures/saved");
          },
        }),
      });
    },
    onError: (error, _variables, context) => {
      rollbackSnapshots(queryClient, context);
      createErrorNotification(error);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
    },
  });
}

export interface AddCaptureCommentVariables {
  captureId: string;
  content: string;
  /** Comment being answered; its author is notified. */
  replyToId?: string;
}

export function useAddCaptureCommentMutation() {
  const queryClient = useQueryClient();
  const userId = useUserId();

  return useMutation<
    CaptureCommentResponseDto,
    ApiError,
    AddCaptureCommentVariables
  >({
    mutationKey: ["captures", "comments", "add"],
    mutationFn: ({ captureId, ...comment }) =>
      CapturesService.capturesControllerAddCommentV1(captureId, comment),
    onSuccess: (_data, { captureId }) => {
      patchFeedCaptureComments(queryClient, captureId, 1, userId ?? null);
      void queryClient.invalidateQueries({
        queryKey: capturesKeys.comments(captureId),
      });
      void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
    },
    onError: createErrorNotification,
  });
}

export interface DeleteCaptureCommentVariables {
  captureId: string;
  commentId: string;
}

export function useDeleteCaptureCommentMutation() {
  const queryClient = useQueryClient();
  const userId = useUserId();

  return useMutation<
    CaptureCommentRemovedResponseDto,
    ApiError,
    DeleteCaptureCommentVariables
  >({
    mutationKey: ["captures", "comments", "delete"],
    mutationFn: ({ captureId, commentId }) =>
      CapturesService.capturesControllerDeleteCommentV1(captureId, commentId),
    onSuccess: (_data, { captureId }) => {
      patchFeedCaptureComments(queryClient, captureId, -1, userId ?? null);
      void queryClient.invalidateQueries({
        queryKey: capturesKeys.comments(captureId),
      });
      void queryClient.invalidateQueries({ queryKey: capturesKeys.all });
    },
    onError: createErrorNotification,
  });
}

export function useFlagCaptureSpoilerMutation() {
  const queryClient = useQueryClient();

  return useMutation<
    CaptureSpoilerFlagResponseDto,
    ApiError,
    { captureId: string }
  >({
    mutationKey: ["captures", "flag-spoiler"],
    mutationFn: ({ captureId }) =>
      CapturesService.capturesControllerFlagSpoilerV1(captureId),
    onSuccess: () => {
      invalidateCaptureContentQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
    onError: createErrorNotification,
  });
}

export interface ReportCaptureVariables {
  captureId: string;
  report: ReportCaptureDto;
}

export function useReportCaptureMutation() {
  return useMutation<
    CaptureReportReceiptResponseDto,
    ApiError,
    ReportCaptureVariables
  >({
    mutationKey: ["captures", "report"],
    mutationFn: ({ captureId, report }) =>
      CapturesService.captureReportControllerReportCaptureV1(captureId, report),
    onError: createErrorNotification,
  });
}

/* -------------------------------------------------------------------------- */
/*                                 Showcase                                   */
/* -------------------------------------------------------------------------- */

export function useUpdateShowcaseMutation() {
  const queryClient = useQueryClient();

  return useMutation<CaptureShowcaseResponseDto, ApiError, UpdateShowcaseDto>({
    mutationKey: ["captures", "showcase", "update"],
    mutationFn: (showcase) =>
      CapturesService.capturesShowcaseControllerUpdateShowcaseV1(showcase),
    onSuccess: () => {
      invalidateAllCaptureQueries(queryClient);
      // The showcase can set the profile cover, which lives on the profile.
      void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
    onError: createErrorNotification,
  });
}

export function useSetCoverCaptureMutation() {
  const queryClient = useQueryClient();

  return useMutation<
    CaptureShowcaseResponseDto,
    ApiError,
    { captureId: string }
  >({
    mutationKey: ["captures", "showcase", "cover"],
    mutationFn: ({ captureId }) =>
      CapturesService.capturesShowcaseControllerSetCoverCaptureV1(captureId),
    onSuccess: () => {
      invalidateAllCaptureQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
    onError: createErrorNotification,
  });
}

export function useApplyPaletteAccentMutation() {
  const queryClient = useQueryClient();

  return useMutation<unknown, ApiError, ApplyPaletteAccentDto>({
    mutationKey: ["captures", "showcase", "accent"],
    mutationFn: (accent) =>
      CapturesService.capturesShowcaseControllerApplyPaletteAccentV1(accent),
    onSuccess: () => {
      invalidateAllCaptureQueries(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
    onError: createErrorNotification,
  });
}

/* -------------------------------------------------------------------------- */
/*                                  Albums                                    */
/* -------------------------------------------------------------------------- */

export function useCreateAlbumMutation() {
  const queryClient = useQueryClient();

  return useMutation<CaptureAlbumDetailDto, ApiError, CreateCaptureAlbumDto>({
    mutationKey: ["captures", "albums", "create"],
    mutationFn: (album) =>
      CapturesService.capturesAlbumsControllerCreateAlbumV1(album),
    onSuccess: (album) => {
      updateAlbumDetailCaches(queryClient, album.id, album);
      invalidateAlbumQueries(queryClient);
    },
    onError: createErrorNotification,
  });
}

export interface UpdateAlbumVariables {
  albumId: string;
  update: UpdateCaptureAlbumDto;
}

export function useUpdateAlbumMutation() {
  const queryClient = useQueryClient();

  return useMutation<CaptureAlbumDetailDto, ApiError, UpdateAlbumVariables>({
    mutationKey: ["captures", "albums", "update"],
    mutationFn: ({ albumId, update }) =>
      CapturesService.capturesAlbumsControllerUpdateAlbumV1(albumId, update),
    onSuccess: (album, { albumId }) => {
      updateAlbumDetailCaches(queryClient, albumId, album);
      invalidateAlbumQueries(queryClient);
    },
    onError: createErrorNotification,
  });
}

export interface AddAlbumItemsVariables {
  albumId: string;
  items: AddCaptureAlbumItemsDto;
}

export function useAddAlbumItemsMutation() {
  const queryClient = useQueryClient();

  return useMutation<CaptureAlbumDetailDto, ApiError, AddAlbumItemsVariables>({
    mutationKey: ["captures", "albums", "add-items"],
    mutationFn: ({ albumId, items }) =>
      CapturesService.capturesAlbumsControllerAddAlbumItemsV1(albumId, items),
    onSuccess: (album, { albumId }) => {
      updateAlbumDetailCaches(queryClient, albumId, album);
      invalidateAlbumQueries(queryClient);
    },
    onError: createErrorNotification,
  });
}

export interface RemoveAlbumItemVariables {
  albumId: string;
  itemId: string;
}

export function useRemoveAlbumItemMutation() {
  const queryClient = useQueryClient();

  return useMutation<CaptureAlbumDetailDto, ApiError, RemoveAlbumItemVariables>(
    {
      mutationKey: ["captures", "albums", "remove-item"],
      mutationFn: ({ albumId, itemId }) =>
        CapturesService.capturesAlbumsControllerRemoveAlbumItemV1(
          albumId,
          itemId,
        ),
      onSuccess: (album, { albumId }) => {
        updateAlbumDetailCaches(queryClient, albumId, album);
        invalidateAlbumQueries(queryClient);
      },
      onError: createErrorNotification,
    },
  );
}

export function useDeleteAlbumMutation() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, { albumId: string }>({
    mutationKey: ["captures", "albums", "delete"],
    mutationFn: ({ albumId }) =>
      CapturesService.capturesAlbumsControllerDeleteAlbumV1(albumId),
    onSuccess: (_data, { albumId }) => {
      queryClient.removeQueries({
        queryKey: ["captures", "albums", "detail", albumId],
      });
      invalidateAlbumQueries(queryClient);
    },
    onError: createErrorNotification,
  });
}
