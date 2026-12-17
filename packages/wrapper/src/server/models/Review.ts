/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureResponseDto } from './CaptureResponseDto';
import type { CollectionEntry } from './CollectionEntry';
import type { Game } from './Game';
import type { Profile } from './Profile';
import type { ReviewCaptureStatusDto } from './ReviewCaptureStatusDto';
import type { StatisticsTarget } from './StatisticsTarget';
export type Review = {
    /**
     * Ready captures referenced in the review content, in content order
     */
    captures?: Array<CaptureResponseDto>;
    /**
     * Captures referenced in the review content whose processing is not ready yet
     */
    captureStatuses?: Array<ReviewCaptureStatusDto>;
    id: string;
    content: string | null;
    rating: number;
    game: Game;
    gameId: number;
    profile: Profile;
    profileUserId: string;
    collectionEntry: CollectionEntry;
    createdAt: string;
    updatedAt: string;
    statisticsTarget: StatisticsTarget | null;
    statisticsTargetId: number | null;
};

