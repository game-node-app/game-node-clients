import { isPrivateAuthUrl } from "./oauthPrivacy";

const POLL_INTERVAL_MS = 500;
const MAX_QUEUE_SIZE = 100;

const queue: Array<() => void> = [];
let timer: ReturnType<typeof setInterval> | null = null;

function isBlocked() {
  return typeof window !== "undefined" && isPrivateAuthUrl(window.location.href);
}

function stopTimer() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

function startTimer() {
  if (timer === null) {
    timer = setInterval(flushQueue, POLL_INTERVAL_MS);
  }
}

function flushQueue() {
  if (queue.length === 0) {
    stopTimer();
    return;
  }
  if (isBlocked()) return;
  while (queue.length > 0 && !isBlocked()) {
    const task = queue.shift()!;
    try {
      task();
    } catch {
      // A failing task must not block the ones queued after it.
    }
  }
  if (queue.length === 0) {
    stopTimer();
  } else {
    startTimer();
  }
}

/**
 * Runs `task` now when the current page is public, or queues it until the app
 * leaves a private OAuth page. Queued tasks run in order and never overtake
 * older ones. Works without a router by polling while the queue is non-empty.
 */
export function runWhenPageIsPublic(task: () => void): void {
  queue.push(task);
  if (queue.length > MAX_QUEUE_SIZE) {
    queue.splice(0, queue.length - MAX_QUEUE_SIZE);
  }
  if (isBlocked()) {
    startTimer();
  } else {
    flushQueue();
  }
}
