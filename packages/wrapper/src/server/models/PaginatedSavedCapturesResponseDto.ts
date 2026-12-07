/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureResponseDto } from './CaptureResponseDto';
export type PaginatedSavedCapturesResponseDto = {
    data: Array<CaptureResponseDto>;
    /**
     * Opaque cursor to pass as `cursor` for the next page
     */
    nextCursor?: string | null;
    hasNextPage: boolean;
};

