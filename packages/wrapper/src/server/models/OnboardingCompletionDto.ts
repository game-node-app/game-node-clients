/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { OnboardingLevelDto } from './OnboardingLevelDto';
import type { OnboardingMilestoneDto } from './OnboardingMilestoneDto';
import type { OnboardingStateDto } from './OnboardingStateDto';
export type OnboardingCompletionDto = {
    state: OnboardingStateDto;
    totalGames: number;
    milestone: OnboardingMilestoneDto;
    level: OnboardingLevelDto;
};

