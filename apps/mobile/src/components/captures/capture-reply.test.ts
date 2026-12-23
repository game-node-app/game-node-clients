import { describe, expect, it, vi } from "vitest";
import {
  onCaptureReply,
  requestCaptureReply,
} from "../../../../../packages/ui/src/components/captures/viewer/captureReply";

describe("capture reply", () => {
  it("reaches only the composer of that capture, until it unmounts", () => {
    const listener = vi.fn();
    const unsubscribe = onCaptureReply("a", listener);

    requestCaptureReply("b", "lamarck");
    requestCaptureReply("a", "lamarck");
    unsubscribe();
    requestCaptureReply("a", "lamarck");

    expect(listener.mock.calls).toEqual([["lamarck"]]);
  });
});
