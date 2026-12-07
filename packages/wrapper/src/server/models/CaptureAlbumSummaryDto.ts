/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureResponseDto } from './CaptureResponseDto';
export type CaptureAlbumSummaryDto = {
    id: string;
    profileUserId: string;
    title: string;
    intro?: string | null;
    visibility: CaptureAlbumSummaryDto.visibility;
    itemCount: number;
    coverCapture?: CaptureResponseDto | null;
    /**
     * Up to three cover image URLs taken from the first items
     */
    coverImages: Array<string>;
    earliestYear?: number | null;
    latestYear?: number | null;
    /**
     * Game name when every visible item belongs to the same game
     */
    primaryGameName?: string | null;
    createdAt: string;
    updatedAt: string;
};
export namespace CaptureAlbumSummaryDto {
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
}

