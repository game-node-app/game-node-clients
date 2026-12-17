// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { SlugAvailabilityDto } from "@repo/wrapper/server";
import {
  canSubmitIdentityUsername,
  isGeneratedUsernamePlaceholder,
  resolveIdentityUsernameStatus,
  type IdentityUsernameInput,
} from "../../../../../packages/ui/src/components/onboarding/identity/username";
import {
  getUsernameServerErrorKey,
  planIdentitySave,
} from "../../../../../packages/ui/src/components/onboarding/identity/save";
import { repeatCovers } from "../../../../../packages/ui/src/components/onboarding/welcome/welcomeCovers";
import type { OnboardingCover } from "../../../../../packages/ui/src/components/onboarding/types";

const TYPED = {
  currentUsername: "placeholder-name1234",
  isChecking: false,
  isError: false,
};

function status(typed: string, overrides: Partial<IdentityUsernameInput> = {}) {
  return resolveIdentityUsernameStatus({ ...TYPED, typed, ...overrides });
}

describe("resolveIdentityUsernameStatus", () => {
  it("is idle before anything is typed", () => {
    expect(status("")).toEqual({ state: "idle", slug: null });
  });

  it("recognises the current name without waiting for the server", () => {
    expect(status("placeholder-name1234")).toEqual({
      state: "own",
      slug: null,
    });
  });

  it("rejects a name outside the length rule immediately", () => {
    expect(status("ab").state).toBe("invalid");
    expect(status("a".repeat(21)).state).toBe("invalid");
  });

  it("accepts a three-character name", () => {
    expect(status("kis").state).not.toBe("invalid");
  });

  it("reports a pending check while the name is still settling", () => {
    expect(status("coolname", { isChecking: true }).state).toBe("checking");
  });

  it("shows the available answer and its normalised address", () => {
    const result = status("Cássio", {
      availability: { available: true, slug: "cassio", reason: null },
    });

    expect(result).toEqual({ state: "available", slug: "cassio" });
  });

  it("hides the address when it matches what was typed", () => {
    const result = status("coolname", {
      availability: { available: true, slug: "coolname", reason: null },
    });

    expect(result).toEqual({ state: "available", slug: null });
  });

  it.each([
    [SlugAvailabilityDto.reason.TAKEN, "taken"],
    [SlugAvailabilityDto.reason.RESERVED, "reserved"],
    [SlugAvailabilityDto.reason.INVALID, "invalid"],
  ] as const)("maps the %s reason", (reason, expected) => {
    expect(
      status("coolname", {
        availability: { available: false, slug: "coolname", reason },
      }).state,
    ).toBe(expected);
  });

  it("does not block the field when the availability read failed", () => {
    const result = status("coolname", { isError: true });

    expect(result.state).toBe("error");
    expect(canSubmitIdentityUsername(result)).toBe(true);
  });

  it("only submits an available or unchanged name", () => {
    expect(canSubmitIdentityUsername({ state: "available", slug: null })).toBe(
      true,
    );
    expect(canSubmitIdentityUsername({ state: "own", slug: null })).toBe(true);
    expect(canSubmitIdentityUsername({ state: "checking", slug: null })).toBe(
      false,
    );
    expect(canSubmitIdentityUsername({ state: "taken", slug: null })).toBe(
      false,
    );
  });
});

describe("isGeneratedUsernamePlaceholder", () => {
  it("recognises the generated sign-up name", () => {
    expect(isGeneratedUsernamePlaceholder("bored-otter1234")).toBe(true);
    expect(isGeneratedUsernamePlaceholder("  calm-heron8441 ")).toBe(true);
  });

  it("leaves a chosen name alone", () => {
    expect(isGeneratedUsernamePlaceholder("cassio")).toBe(false);
    expect(isGeneratedUsernamePlaceholder("bored-otter")).toBe(false);
    expect(isGeneratedUsernamePlaceholder("cool-name-1234")).toBe(false);
  });
});

describe("planIdentitySave", () => {
  const base = {
    initialUsername: "current",
    initialBio: "Existing line",
    hasPendingAvatar: false,
  };

  it("sends nothing when the fields are untouched", () => {
    expect(
      planIdentitySave({
        ...base,
        username: "current",
        bio: "Existing line",
      }),
    ).toEqual({ uploadAvatar: false, hasChanges: false });
  });

  it("does not resend the current username (that would restart the cooldown)", () => {
    const plan = planIdentitySave({
      ...base,
      username: " current ",
      bio: "Existing line",
    });

    expect(plan.username).toBeUndefined();
    expect(plan.hasChanges).toBe(false);
  });

  it("sends only the username when it changed", () => {
    expect(
      planIdentitySave({
        ...base,
        username: "  newname ",
        bio: "Existing line",
      }),
    ).toEqual({ username: "newname", uploadAvatar: false, hasChanges: true });
  });

  it("sends a cleared bio as an empty string", () => {
    expect(planIdentitySave({ ...base, username: "current", bio: "" })).toEqual(
      { bio: "", uploadAvatar: false, hasChanges: true },
    );
  });

  it("never overwrites an untouched longer bio", () => {
    const longBio = "x".repeat(180);
    const plan = planIdentitySave({
      initialUsername: "current",
      initialBio: longBio,
      username: "current",
      bio: longBio,
      hasPendingAvatar: false,
    });

    expect(plan.bio).toBeUndefined();
    expect(plan.hasChanges).toBe(false);
  });

  it("uploads a chosen preset even without text changes", () => {
    expect(
      planIdentitySave({
        ...base,
        username: "current",
        bio: "Existing line",
        hasPendingAvatar: true,
      }),
    ).toEqual({ uploadAvatar: true, hasChanges: true });
  });
});

describe("getUsernameServerErrorKey", () => {
  it("maps the cooldown answer", () => {
    expect(
      getUsernameServerErrorKey(
        "Username updated in the last 30 days. Please try again later.",
      ),
    ).toBe("onboarding.identity.usernameChangeHelp");
  });

  it("maps reserved and duplicate names", () => {
    expect(getUsernameServerErrorKey("This username is reserved.")).toBe(
      "onboarding.identity.usernameReserved",
    );
    expect(
      getUsernameServerErrorKey(
        "A profile with the same username already exists",
      ),
    ).toBe("onboarding.identity.usernameTaken");
    expect(
      getUsernameServerErrorKey(
        "The profile address of this username is already taken",
      ),
    ).toBe("onboarding.identity.usernameTaken");
  });

  it("leaves unrelated failures to the default notification", () => {
    expect(getUsernameServerErrorKey("Internal server error")).toBeNull();
  });
});

describe("repeatCovers", () => {
  const covers: OnboardingCover[] = [
    { id: 1, url: "a.jpg", name: "A" },
    { id: 2, url: "b.jpg", name: "B" },
    { id: 3, url: "c.jpg", name: "C" },
  ];

  it("repeats the real covers until the mural has enough tiles", () => {
    const mural = repeatCovers(covers);

    expect(mural).toHaveLength(9);
    expect(mural.map((cover) => cover.name)).toEqual([
      "A",
      "B",
      "C",
      "A",
      "B",
      "C",
      "A",
      "B",
      "C",
    ]);
  });

  it("gives repeated tiles distinct ids", () => {
    const ids = repeatCovers(covers).map((cover) => cover.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps an already sufficient wall as it is", () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      id: index,
      url: `${index}.jpg`,
      name: `${index}`,
    }));

    expect(repeatCovers(many)).toBe(many);
  });

  it("invents nothing when there are no covers", () => {
    expect(repeatCovers([])).toEqual([]);
  });
});
