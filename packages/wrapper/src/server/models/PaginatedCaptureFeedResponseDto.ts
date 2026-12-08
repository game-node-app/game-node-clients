/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureFeedGroupDto } from './CaptureFeedGroupDto';
export type PaginatedCaptureFeedResponseDto = {
    data: Array<CaptureFeedGroupDto>;
    /**
     * Opaque cursor to pass as `cursor` for the next page
     */
    nextCursor?: string | null;
    hasNextPage: boolean;
};

