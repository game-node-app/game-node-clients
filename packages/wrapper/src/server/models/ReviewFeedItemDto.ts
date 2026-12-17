/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureResponseDto } from './CaptureResponseDto';
import type { Profile } from './Profile';
import type { ReviewCaptureStatusDto } from './ReviewCaptureStatusDto';
import type { ReviewFeedAuthorContextDto } from './ReviewFeedAuthorContextDto';
import type { ReviewFeedFocusDto } from './ReviewFeedFocusDto';
import type { ReviewFeedGameDto } from './ReviewFeedGameDto';
import type { ReviewFeedStatisticsDto } from './ReviewFeedStatisticsDto';
export type ReviewFeedItemDto = {
    id: string;
    content: string | null;
    rating: number;
    gameId: number;
    profileUserId: string;
    profile: Profile;
    game: ReviewFeedGameDto;
    /**
     * Author's library context, omitted when the viewer cannot see the entry.
     */
    authorContext: ReviewFeedAuthorContextDto | null;
    createdAt: string;
    updatedAt: string;
    statisticsTargetId: number | null;
    statistics: ReviewFeedStatisticsDto;
    focus: ReviewFeedFocusDto;
    /**
     * Public ready captures referenced in the review content, in content order
     */
    captures?: Array<CaptureResponseDto>;
    /**
     * Public captures referenced in the review content whose processing is not ready yet
     */
    captureStatuses?: Array<ReviewCaptureStatusDto>;
};

