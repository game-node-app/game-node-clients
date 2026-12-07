/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureAlbumItemResponseDto } from './CaptureAlbumItemResponseDto';
import type { CaptureResponseDto } from './CaptureResponseDto';
export type CaptureAlbumDetailDto = {
    id: string;
    profileUserId: string;
    title: string;
    intro?: string | null;
    visibility: CaptureAlbumDetailDto.visibility;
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
    items: Array<CaptureAlbumItemResponseDto>;
    /**
     * Lowest spoiler playtime threshold in the album, in minutes
     */
    minSpoilerThresholdMinutes?: number | null;
};
export namespace CaptureAlbumDetailDto {
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
}

