/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureFeedGroupDto } from './CaptureFeedGroupDto';
import type { FeedPostDto } from './FeedPostDto';
export type FeedItemDto = {
    type: FeedItemDto.type;
    /**
     * Stable key unique across both feed item types
     */
    id: string;
    createdAt: string;
    post?: FeedPostDto | null;
    captureGroup?: CaptureFeedGroupDto | null;
};
export namespace FeedItemDto {
    export enum type {
        POST = 'post',
        CAPTURES = 'captures',
    }
}

