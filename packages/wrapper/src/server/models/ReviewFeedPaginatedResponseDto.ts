/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReviewFeedItemDto } from './ReviewFeedItemDto';
import type { ReviewFeedSummaryDto } from './ReviewFeedSummaryDto';
import type { ReviewFeedViewerDto } from './ReviewFeedViewerDto';
export type ReviewFeedPaginatedResponseDto = {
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
     * Rating ruler summary on the first page
     */
    summary: ReviewFeedSummaryDto | null;
    /**
     * Viewer-specific data shared by the page's focus panels
     */
    viewer: ReviewFeedViewerDto | null;
};

