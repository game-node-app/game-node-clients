// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { OnboardingStatus } from "@repo/wrapper/server";
import {
  isOnboardingGateBlockedPath,
  shouldOpenOnboarding,
  type OnboardingGateConditions,
} from "@/components/onboarding/onboardingGateRules";

const base: OnboardingGateConditions = {
  sessionPending: false,
  userId: "user-1",
  status: OnboardingStatus.NOT_STARTED,
  stateLoading: false,
  stateFailed: false,
  path: "/home",
  alreadyRedirected: false,
};

describe("shouldOpenOnboarding", () => {
  it("takes a signed-in not_started user to the flow", () => {
    expect(shouldOpenOnboarding(base)).toBe(true);
  });

  it("never moves in progress, skipped or completed users", () => {
    for (const status of [
      OnboardingStatus.IN_PROGRESS,
      OnboardingStatus.SKIPPED,
      OnboardingStatus.COMPLETED,
    ]) {
      expect(shouldOpenOnboarding({ ...base, status })).toBe(false);
    }
  });

  it("does nothing without a session or while the session loads", () => {
    expect(shouldOpenOnboarding({ ...base, userId: undefined })).toBe(false);
    expect(shouldOpenOnboarding({ ...base, sessionPending: true })).toBe(false);
  });

  it("never blocks the app on a failed state request", () => {
    expect(shouldOpenOnboarding({ ...base, stateFailed: true })).toBe(false);
    expect(shouldOpenOnboarding({ ...base, stateLoading: true })).toBe(false);
  });

  it("fires once per device session", () => {
    expect(shouldOpenOnboarding({ ...base, alreadyRedirected: true })).toBe(
      false,
    );
  });

  it("stays out of the flow and the sign-in screen", () => {
    expect(
      shouldOpenOnboarding({
        ...base,
        path: "/wizard/init?step=identity",
      }),
    ).toBe(false);
    expect(shouldOpenOnboarding({ ...base, path: "/m/auth" })).toBe(false);
  });
});

describe("isOnboardingGateBlockedPath", () => {
  it("blocks the flow and auth, with or without query", () => {
    expect(isOnboardingGateBlockedPath("/wizard/init")).toBe(true);
    expect(isOnboardingGateBlockedPath("/wizard/init?step=done")).toBe(true);
    expect(isOnboardingGateBlockedPath("/auth")).toBe(true);
    expect(isOnboardingGateBlockedPath("/m/auth")).toBe(true);
  });

  it("lets the tabs through", () => {
    expect(isOnboardingGateBlockedPath("/home")).toBe(false);
    expect(isOnboardingGateBlockedPath("/library")).toBe(false);
  });
});
