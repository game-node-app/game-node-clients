/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { FeedItemDto } from './FeedItemDto';
export type FeedResponseDto = {
    data: Array<FeedItemDto>;
    /**
     * Opaque cursor to pass as `cursor` for the next page
     */
    nextCursor?: string | null;
    hasNextPage: boolean;
};

