// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  OnboardingStatus,
  OnboardingStep as ApiOnboardingStep,
  UpdateOnboardingDto,
} from "@repo/wrapper/server";
import {
  getNextOnboardingStep,
  getOnboardingStepProgress,
  resolveOnboardingStep,
  resolveSkipPatch,
  resolveStepEnterPatch,
} from "../../../../../packages/ui/src/components/onboarding/context/onboardingDraft";
import type { OnboardingStateDto } from "../../../../../packages/wrapper/src/server";

function state(
  status: OnboardingStatus,
  step: ApiOnboardingStep,
): OnboardingStateDto {
  return { status, step, focusModes: [], completedAt: null };
}

const signedIn = { isAuthenticated: true, sessionPending: false };

describe("resolveOnboardingStep", () => {
  it("follows an explicit step while signed in", () => {
    expect(
      resolveOnboardingStep({
        ...signedIn,
        requestedStep: "games",
        state: state(OnboardingStatus.IN_PROGRESS, ApiOnboardingStep.GAMES),
      }),
    ).toBe("games");
  });

  it("sends unknown steps to welcome", () => {
    expect(
      resolveOnboardingStep({
        ...signedIn,
        requestedStep: "nope",
        state: undefined,
      }),
    ).toBe("welcome");
  });

  it("sends a deep link to any step but welcome to welcome while signed out", () => {
    expect(
      resolveOnboardingStep({
        isAuthenticated: false,
        sessionPending: false,
        requestedStep: "identity",
        state: undefined,
      }),
    ).toBe("welcome");
    expect(
      resolveOnboardingStep({
        isAuthenticated: false,
        sessionPending: false,
        requestedStep: "welcome",
        state: undefined,
      }),
    ).toBe("welcome");
  });

  it("resumes the saved step of an in-progress flow", () => {
    expect(
      resolveOnboardingStep({
        ...signedIn,
        requestedStep: null,
        state: state(OnboardingStatus.IN_PROGRESS, ApiOnboardingStep.STORES),
      }),
    ).toBe("stores");
  });

  it("lands on welcome for completed and skipped flows, without resetting them", () => {
    expect(
      resolveOnboardingStep({
        ...signedIn,
        requestedStep: null,
        state: state(OnboardingStatus.COMPLETED, ApiOnboardingStep.DONE),
      }),
    ).toBe("welcome");
    expect(
      resolveOnboardingStep({
        ...signedIn,
        requestedStep: null,
        state: state(OnboardingStatus.SKIPPED, ApiOnboardingStep.STORES),
      }),
    ).toBe("welcome");
  });

  it("waits for the session instead of guessing", () => {
    expect(
      resolveOnboardingStep({
        isAuthenticated: true,
        sessionPending: true,
        requestedStep: null,
        state: state(OnboardingStatus.IN_PROGRESS, ApiOnboardingStep.GAMES),
      }),
    ).toBe("welcome");
  });
});

describe("step and skip patches", () => {
  it("marks counted steps in progress", () => {
    expect(
      resolveStepEnterPatch(OnboardingStatus.NOT_STARTED, "identity"),
    ).toEqual({
      status: UpdateOnboardingDto.status.IN_PROGRESS,
      step: "identity",
    });
    expect(
      resolveStepEnterPatch(OnboardingStatus.IN_PROGRESS, "preferences"),
    ).toEqual({
      status: UpdateOnboardingDto.status.IN_PROGRESS,
      step: "preferences",
    });
  });

  it("does not patch welcome or done", () => {
    expect(resolveStepEnterPatch(OnboardingStatus.NOT_STARTED, "welcome")).toBe(
      null,
    );
    expect(resolveStepEnterPatch(OnboardingStatus.IN_PROGRESS, "done")).toBe(
      null,
    );
  });

  it("never downgrades a completed row", () => {
    expect(
      resolveStepEnterPatch(OnboardingStatus.COMPLETED, "games"),
    ).toBeNull();
    expect(resolveSkipPatch(OnboardingStatus.COMPLETED)).toBeNull();
  });

  it("skips any other status", () => {
    expect(resolveSkipPatch(OnboardingStatus.IN_PROGRESS)).toEqual({
      status: UpdateOnboardingDto.status.SKIPPED,
    });
    expect(resolveSkipPatch(OnboardingStatus.NOT_STARTED)).toEqual({
      status: UpdateOnboardingDto.status.SKIPPED,
    });
  });
});

describe("step progress", () => {
  it("counts four steps on wide and none on welcome/done", () => {
    expect(getOnboardingStepProgress("identity", false)).toEqual({
      stepNumber: 1,
      stepTotal: 4,
    });
    expect(getOnboardingStepProgress("preferences", false)).toEqual({
      stepNumber: 4,
      stepTotal: 4,
    });
    expect(getOnboardingStepProgress("welcome", false).stepNumber).toBeNull();
    expect(getOnboardingStepProgress("done", false).stepNumber).toBeNull();
  });

  it("counts three steps on compact and folds preferences into the last one", () => {
    expect(getOnboardingStepProgress("games", true)).toEqual({
      stepNumber: 3,
      stepTotal: 3,
    });
    expect(getOnboardingStepProgress("preferences", true)).toEqual({
      stepNumber: 3,
      stepTotal: 3,
    });
  });
});

describe("next step", () => {
  it("walks the wide flow up to preferences", () => {
    expect(getNextOnboardingStep("identity", false)).toBe("stores");
    expect(getNextOnboardingStep("games", false)).toBe("preferences");
  });

  it("finishes after games on compact and after preferences on wide", () => {
    expect(getNextOnboardingStep("games", true)).toBeNull();
    expect(getNextOnboardingStep("preferences", false)).toBeNull();
  });
});
