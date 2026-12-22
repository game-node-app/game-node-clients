/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureCropDto } from './CaptureCropDto';
export type UploadCaptureBodyDto = {
    gameId?: number;
    platformLabel?: string;
    caption?: string;
    /**
     * JSON array in multipart requests; a plain array in JSON requests
     */
    moments?: Array<'landscape' | 'boss' | 'photo_mode' | 'build' | 'achievement' | 'funny' | 'endgame'>;
    isSpoiler?: boolean;
    spoilerThresholdMinutes?: number;
    visibility?: UploadCaptureBodyDto.visibility;
    /**
     * Uploaded for a post: stays private, whatever `visibility` says, until the post is published
     */
    forPost?: boolean;
    source?: UploadCaptureBodyDto.source;
    /**
     * Provider item id (e.g. a Steam publishedfileid); requires `source=steam_public` and dedupes imports
     */
    externalId?: string;
    pinToShowcase?: boolean;
    /**
     * JSON object in multipart requests; a plain object in JSON requests
     */
    crop?: CaptureCropDto;
    capturedAt?: string;
};
export namespace UploadCaptureBodyDto {
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
    export enum source {
        UPLOAD = 'upload',
        STEAM_PUBLIC = 'steam_public',
        CONSOLE = 'console',
        MOBILE = 'mobile',
    }
}

