/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { OnboardingFocusMode } from './OnboardingFocusMode';
import type { OnboardingStatus } from './OnboardingStatus';
import type { OnboardingStep } from './OnboardingStep';
export type OnboardingStateDto = {
    status: OnboardingStatus;
    step: OnboardingStep;
    focusModes: Array<OnboardingFocusMode>;
    completedAt: string | null;
};

