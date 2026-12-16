/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ProfileReviewsSummaryDto } from './ProfileReviewsSummaryDto';
import type { ReviewFeedItemDto } from './ReviewFeedItemDto';
import type { ReviewFeedViewerDto } from './ReviewFeedViewerDto';
export type ProfileReviewsFeedResponseDto = {
    data: Array<ReviewFeedItemDto>;
    /**
     * Opaque keyset cursor to pass as `cursor` for the next page
     */
    nextCursor: string | null;
    /**
     * Whether another page exists after this one
     */
    hasNextPage: boolean;
    /**
     * Profile rating summary on the first page
     */
    summary: ProfileReviewsSummaryDto | null;
    /**
     * Viewer-specific data for shelf actions on the first page
     */
    viewer: ReviewFeedViewerDto | null;
};

