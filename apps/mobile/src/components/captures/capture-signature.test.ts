import { describe, expect, it } from "vitest";
import { getCaptureSignatureRegion } from "../../../../../packages/ui/src/components/captures/util/captureSignature";
import { createQueuedCaptureItem } from "../../../../../packages/ui/src/components/captures/upload/captureUploadTypes";

describe("capture signature", () => {
  it("is off until the author turns it on", () => {
    const item = createQueuedCaptureItem(new File(["x"], "a.png"), "upload");

    expect(item.signature).toBe(false);
  });

  it("stays inside the frame the feed shows for very wide and tall photos", () => {
    expect(getCaptureSignatureRegion(3200, 900)).toEqual({
      x: 800,
      y: 0,
      width: 1600,
      height: 900,
    });
    expect(getCaptureSignatureRegion(800, 2000)).toEqual({
      x: 0,
      y: 500,
      width: 800,
      height: 1000,
    });
  });

  it("follows the author's crop", () => {
    expect(
      getCaptureSignatureRegion(2000, 1000, {
        x: 10,
        y: 20,
        width: 50,
        height: 60,
        zoom: 1,
        aspect: "16:9" as never,
      }),
    ).toEqual({ x: 200, y: 200, width: 1000, height: 600 });
  });
});
