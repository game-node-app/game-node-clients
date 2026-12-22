/**
 * Product analytics events emitted from `@repo/ui`.
 *
 * Rules: send only ids, counts and categories — never names, free text, e-mail
 * addresses or URLs. Avoid property names scrubbed by the analytics package's
 * OAuth privacy filter (`state`, `code`, `sig`, `access_token`, ...), because
 * those values are replaced with `[removed]` before capture.
 */
export type AnalyticsEventMap = {
  user_signed_up: { method: string };
  user_signed_in: { method: string };
  import_finished: {
    source: string; // steam, psn, ...
    surface: "importer" | "onboarding";
    outcome: "success" | "partial" | "failed" | "stopped";
    requested_count: number | null; // games asked for; null when the client does not know
    imported_count: number;
  };
  game_added: {
    game_id: number;
    status: string; // collection entry status
    surface: "quick_add" | "entry_form" | "onboarding";
  };
  daily_completed: {
    puzzle_id: number;
    kind: "daily" | "weekly";
    mode: string;
    result: "won" | "lost";
    attempts: number;
    used_hint: boolean;
    is_guest: boolean;
  };
  checkout_started: { interval: "monthly" | "yearly" };
  subscription_started: { interval: "monthly" | "yearly" };
  feed_post_published: {
    post_id: string;
    game_id: number;
    capture_count: number;
    has_text: boolean;
    made_captures_public: boolean;
  };
  feed_captures_published: {
    capture_count: number;
    surface: "feed_composer";
  };
};

export type AnalyticsEventName = keyof AnalyticsEventMap;

export type AnalyticsSink = (
  name: AnalyticsEventName,
  properties: AnalyticsEventMap[AnalyticsEventName],
  timestamp: Date,
) => void;

type BufferedEvent = {
  [K in AnalyticsEventName]: {
    name: K;
    properties: AnalyticsEventMap[K];
    timestamp: Date;
  };
}[AnalyticsEventName];

const MAX_BUFFERED_EVENTS = 20;

let sink: AnalyticsSink | null = null;
const buffer: BufferedEvent[] = [];

function emit(target: AnalyticsSink, event: BufferedEvent) {
  try {
    target(event.name, event.properties, event.timestamp);
  } catch {
    // Analytics must never break product code.
  }
}

export function setAnalyticsSink(next: AnalyticsSink | null): void {
  if (typeof window === "undefined") return;
  sink = next;
  if (!next) return;
  while (buffer.length > 0 && sink === next) {
    const event = buffer.shift()!;
    emit(next, event);
  }
}

export function trackEvent<K extends AnalyticsEventName>(
  name: K,
  properties: AnalyticsEventMap[K],
): void {
  if (typeof window === "undefined") return;
  const event = {
    name,
    properties,
    timestamp: new Date(),
  } as BufferedEvent;
  if (sink) {
    emit(sink, event);
    return;
  }
  buffer.push(event);
  if (buffer.length > MAX_BUFFERED_EVENTS) {
    buffer.splice(0, buffer.length - MAX_BUFFERED_EVENTS);
  }
}
