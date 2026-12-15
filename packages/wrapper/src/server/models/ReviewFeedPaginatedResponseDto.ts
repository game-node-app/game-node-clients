/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReviewFeedItemDto } from './ReviewFeedItemDto';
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
};

