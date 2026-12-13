import {
  OnboardingFocusMode as ApiOnboardingFocusMode,
  OnboardingPickStatus as ApiOnboardingPickStatus,
} from "@repo/wrapper/server";
import type { OnboardingFocusMode, OnboardingPickStatus } from "../types";

/**
 * The flow's plain unions map onto the generated enums. A map instead of a
 * cast keeps a future value of either side from drifting silently.
 */
const PICK_STATUS_TO_API: Record<
  OnboardingPickStatus,
  ApiOnboardingPickStatus
> = {
  playing: ApiOnboardingPickStatus.PLAYING,
  finished: ApiOnboardingPickStatus.FINISHED,
  planned: ApiOnboardingPickStatus.PLANNED,
};

const FOCUS_MODE_TO_API: Record<OnboardingFocusMode, ApiOnboardingFocusMode> = {
  track: ApiOnboardingFocusMode.TRACK,
  backlog: ApiOnboardingFocusMode.BACKLOG,
  community: ApiOnboardingFocusMode.COMMUNITY,
};

export function toApiPickStatus(
  status: OnboardingPickStatus,
): ApiOnboardingPickStatus {
  return PICK_STATUS_TO_API[status];
}

export function toApiFocusModes(
  focusModes: OnboardingFocusMode[],
): ApiOnboardingFocusMode[] {
  return focusModes.map((mode) => FOCUS_MODE_TO_API[mode]);
}
