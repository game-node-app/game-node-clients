import { describe, expect, it } from "vitest";
import {
  getCaptureAlbumShareUrl,
  getCaptureShareUrl,
} from "../../../../../packages/ui/src/components/captures/util/captureConstants";

describe("capture share links", () => {
  it("always uses the public website origin, never the app origin", () => {
    expect(getCaptureShareUrl("capture-1")).toBe(
      "https://gamenode.app/captures/capture-1",
    );
    expect(getCaptureAlbumShareUrl("u1", "album-1")).toBe(
      "https://gamenode.app/profile/u1/captures/albums/album-1",
    );
  });

  it("encodes ids in the path", () => {
    expect(getCaptureShareUrl("a/b")).toBe(
      "https://gamenode.app/captures/a%2Fb",
    );
  });
});
