/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReviewFeedFocusGameDto } from './ReviewFeedFocusGameDto';
import type { ReviewFeedFocusOtherReviewDto } from './ReviewFeedFocusOtherReviewDto';
import type { ReviewFeedViewerEntryDto } from './ReviewFeedViewerEntryDto';
export type ReviewFeedFocusDto = {
    game: ReviewFeedFocusGameDto;
    scoreMedian: number | null;
    scoreCount: number;
    /**
     * IGDB main time to beat in seconds, if cached
     */
    timeToBeatSeconds: number | null;
    otherReviews: Array<ReviewFeedFocusOtherReviewDto>;
    /**
     * Viewer's shelf entry for this game, if signed in and saved
     */
    viewerEntry: ReviewFeedViewerEntryDto | null;
    viewerHasReview: boolean;
};

