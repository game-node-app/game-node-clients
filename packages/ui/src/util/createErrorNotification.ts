import { notifications } from "@mantine/notifications";
import { ApiError } from "@repo/wrapper/server";
import { IconAlertTriangle, IconLock, IconWifiOff } from "@tabler/icons-react";
import { createElement } from "react";
import {
  ErrorToastBody,
  ErrorToastTitle,
  type ErrorToastKind,
} from "#@/components/general/ErrorToast";
import { getErrorMessage } from "#@/util/getErrorMessage.ts";

/**
 * A hidden resource (another user's private/followers-only library, entry,
 * collection, play log or recap) is answered with the same 404 as a missing
 * one. Retrying cannot make it visible, so it is a final "not visible" answer.
 */
export function isNotFoundApiError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 404;
}

/**
 * Keeps a query's retry budget for transient failures but never retries a 404,
 * so hidden data does not produce a retry loop before the empty state renders.
 */
export function retryUnlessHidden(failureCount: number, error: unknown): boolean {
  return !isNotFoundApiError(error) && failureCount < 2;
}

/**
 * Default query retry for the apps: a 4xx (signed out, forbidden, not found,
 * invalid) is a final answer, so only network errors, 5xx, 408 and 429 spend
 * the retry budget. Retrying a 401 for a signed-out visitor only delayed the
 * empty state and tripled the requests.
 */
export function retryTransientErrors(maxRetries: number) {
  return (failureCount: number, error: unknown): boolean => {
    const status = error instanceof ApiError ? error.status : undefined;
    if (status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429) {
      return false;
    }
    return failureCount < maxRetries;
  };
}

const toastKind = (err: Error): ErrorToastKind => {
  if ((err as { status?: number }).status === 401) return "session";
  // `fetch` rejects with a TypeError when the request never reached the server.
  if (err instanceof TypeError && /fetch|network|load failed/i.test(err.message)) return "offline";
  return "generic";
};

const TOAST_ICONS = {
  session: IconLock,
  offline: IconWifiOff,
  generic: IconAlertTriangle,
};

/** The app's surface and accent instead of Mantine's stock grey card and red dot, so it follows the theme. */
const TOAST_CLASSES = {
  root: "!rounded-lg !border !border-solid !border-line !bg-[color-mix(in_srgb,var(--gn-text)_16%,var(--gn-paper-7))] !py-3 !pl-3 before:!hidden",
  icon: "!h-10 !w-10 !rounded-md !bg-brand-5 !text-on-brand",
  title: "!font-bold !text-foreground",
  description: "!text-foreground",
};

export function createErrorNotification(err: Error) {
  console.error(err);
  const kind = toastKind(err);
  const message = getErrorMessage(err);
  // Several requests failing for the same reason show a single toast.
  const id = kind === "generic" ? `error:${message}` : `error:${kind}`;
  notifications.show({
    id,
    color: "red",
    classNames: TOAST_CLASSES,
    icon: createElement(TOAST_ICONS[kind], { size: 18 }),
    title: kind === "session" ? undefined : createElement(ErrorToastTitle, { kind }),
    message: createElement(ErrorToastBody, { kind, message, toastId: id }),
    autoClose: kind === "session" ? 10_000 : 6_000,
  });
}
