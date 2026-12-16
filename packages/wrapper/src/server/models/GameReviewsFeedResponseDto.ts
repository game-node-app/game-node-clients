/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReviewFeedItemDto } from './ReviewFeedItemDto';
import type { ReviewScoreResponseDto } from './ReviewScoreResponseDto';
export type GameReviewsFeedResponseDto = {
    data: Array<ReviewFeedItemDto>;
    /**
     * Opaque keyset cursor to pass as `cursor` for the next page; null for trending pages
     */
    nextCursor: string | null;
    /**
     * Whether another page exists after this one
     */
    hasNextPage: boolean;
    /**
     * Game score summary on the first page
     */
    score: ReviewScoreResponseDto | null;
    /**
     * Viewer's own review for the game on the first page, when signed in
     */
    ownReview: ReviewFeedItemDto | null;
};

