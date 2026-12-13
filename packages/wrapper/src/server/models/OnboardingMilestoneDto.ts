/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type OnboardingMilestoneDto = {
    achievementId: string;
    /**
     * The user now holds the inaugural tier.
     */
    unlocked: boolean;
    /**
     * This request was the one that granted it.
     */
    justUnlocked: boolean;
    expReward: number;
    requiredGames: number;
};

