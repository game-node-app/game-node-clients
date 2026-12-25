export interface CaptureReplyTarget {
  commentId: string;
  username: string;
}

type Listener = (target: CaptureReplyTarget) => void;

const listeners = new Map<string, Set<Listener>>();

/**
 * Capture comments are one flat list, so "reply" mentions the author in the
 * composer of that capture, wherever it is mounted. The server notifies them.
 */
export function requestCaptureReply(
  captureId: string,
  target: CaptureReplyTarget,
) {
  listeners.get(captureId)?.forEach((listener) => listener(target));
}

export function onCaptureReply(captureId: string, listener: Listener) {
  const current = listeners.get(captureId) ?? new Set<Listener>();
  current.add(listener);
  listeners.set(captureId, current);
  return () => {
    current.delete(listener);
    if (current.size === 0) listeners.delete(captureId);
  };
}
