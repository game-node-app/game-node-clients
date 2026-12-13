/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { OnboardingFocusMode } from './OnboardingFocusMode';
import type { OnboardingStep } from './OnboardingStep';
export type UpdateOnboardingDto = {
    status?: UpdateOnboardingDto.status;
    step?: OnboardingStep;
    focusModes?: Array<OnboardingFocusMode>;
};
export namespace UpdateOnboardingDto {
    export enum status {
        IN_PROGRESS = 'in_progress',
        SKIPPED = 'skipped',
    }
}

