type Listener = (username: string) => void;

const listeners = new Map<string, Set<Listener>>();

/**
 * Capture comments have no replies on the server, so "reply" mentions the author
 * in the composer of that capture, wherever it is mounted.
 */
export function requestCaptureReply(captureId: string, username: string) {
  listeners.get(captureId)?.forEach((listener) => listener(username));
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
