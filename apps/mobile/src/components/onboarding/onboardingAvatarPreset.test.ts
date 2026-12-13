import { describe, expect, it } from "vitest";
import {
  getAvatarInitial,
  getAvatarPresets,
} from "../../../../../packages/ui/src/components/onboarding/identity/presetAvatar";

describe("avatar presets", () => {
  it("takes the first letter or digit of the username", () => {
    expect(getAvatarInitial("Lamarck")).toBe("L");
    expect(getAvatarInitial("  _érica")).toBe("É");
    expect(getAvatarInitial("7thHeaven")).toBe("7");
    expect(getAvatarInitial("--")).toBeNull();
  });

  it("draws the initial and follows the username", () => {
    const [orange] = getAvatarPresets("lamarck");

    expect(decodeURIComponent(orange.url)).toContain(">L</text>");
    expect(getAvatarPresets("bea")[0].url).not.toBe(orange.url);
  });

  it("offers only the characters while there is no initial", () => {
    expect(getAvatarPresets("").map((preset) => preset.id)).toEqual([
      "ghost",
      "robot",
      "cat",
    ]);
  });
});
