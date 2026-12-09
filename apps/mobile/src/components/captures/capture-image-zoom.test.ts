import { describe, expect, it } from "vitest";
import {
  CAPTURE_IMAGE_MAX_ZOOM,
  clampCaptureImageZoom,
  getMobileSheetExpandedAfterDrag,
  zoomCaptureImage,
} from "../../../../../packages/ui/src/components/captures/viewer/captureViewerUtils";

const bounds = {
  imageWidth: 800,
  imageHeight: 600,
  containerWidth: 400,
  containerHeight: 300,
};

describe("clampCaptureImageZoom", () => {
  it("never lets the photo get smaller than its viewport", () => {
    expect(
      clampCaptureImageZoom({ scale: 0.5, x: 40, y: -20 }, bounds),
    ).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it("caps the zoom at the viewer maximum", () => {
    expect(clampCaptureImageZoom({ scale: 12, x: 0, y: 0 }, bounds).scale).toBe(
      CAPTURE_IMAGE_MAX_ZOOM,
    );
  });

  it("stops panning at the scaled edges of the photo", () => {
    expect(
      clampCaptureImageZoom({ scale: 2, x: 1000, y: -1000 }, bounds),
    ).toEqual({ scale: 2, x: 600, y: -450 });
  });

  it("does not pan while the photo still fits the viewport", () => {
    expect(
      clampCaptureImageZoom(
        { scale: 2, x: 120, y: 90 },
        {
          imageWidth: 200,
          imageHeight: 150,
          containerWidth: 400,
          containerHeight: 300,
        },
      ),
    ).toEqual({ scale: 2, x: 0, y: 0 });
  });
});

describe("zoomCaptureImage", () => {
  it("keeps the pinched point under the fingers", () => {
    expect(
      zoomCaptureImage({ scale: 1, x: 0, y: 0 }, 2, bounds, { x: 100, y: 50 }),
    ).toEqual({ scale: 2, x: -100, y: -50 });
  });

  it("zooms around the center when no focus is given", () => {
    expect(zoomCaptureImage({ scale: 1, x: 0, y: 0 }, 1.5, bounds)).toEqual({
      scale: 1.5,
      x: 0,
      y: 0,
    });
  });

  it("clamps a runaway pinch distance", () => {
    expect(zoomCaptureImage({ scale: 1, x: 0, y: 0 }, 50, bounds).scale).toBe(
      CAPTURE_IMAGE_MAX_ZOOM,
    );
  });
});

describe("getMobileSheetExpandedAfterDrag", () => {
  const limits = { minHeight: 300, maxHeight: 700 };

  it("expands after a decisive pull up, even from the bottom", () => {
    expect(
      getMobileSheetExpandedAfterDrag({
        distance: -61,
        height: 310,
        ...limits,
      }),
    ).toBe(true);
  });

  it("collapses after a decisive pull down, even from the top", () => {
    expect(
      getMobileSheetExpandedAfterDrag({
        distance: 61,
        height: 690,
        ...limits,
      }),
    ).toBe(false);
  });

  it("settles on the nearest end after a short drag", () => {
    expect(
      getMobileSheetExpandedAfterDrag({
        distance: -10,
        height: 520,
        ...limits,
      }),
    ).toBe(true);
    expect(
      getMobileSheetExpandedAfterDrag({
        distance: 10,
        height: 480,
        ...limits,
      }),
    ).toBe(false);
  });
});
