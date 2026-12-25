import { describe, expect, it, vi } from "vitest";
import {
  onCaptureReply,
  requestCaptureReply,
} from "../../../../../packages/ui/src/components/captures/viewer/captureReply";

describe("capture reply", () => {
  it("reaches only the composer of that capture, until it unmounts", () => {
    const listener = vi.fn();
    const target = { commentId: "comment-1", username: "lamarck" };
    const unsubscribe = onCaptureReply("a", listener);

    requestCaptureReply("b", target);
    requestCaptureReply("a", target);
    unsubscribe();
    requestCaptureReply("a", target);

    expect(listener.mock.calls).toEqual([[target]]);
  });
});
