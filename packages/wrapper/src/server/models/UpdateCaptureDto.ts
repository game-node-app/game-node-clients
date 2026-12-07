/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureCropDto } from './CaptureCropDto';
export type UpdateCaptureDto = {
    gameId?: number | null;
    caption?: string | null;
    moments?: Array<'landscape' | 'boss' | 'photo_mode' | 'build' | 'achievement' | 'funny' | 'endgame'>;
    isSpoiler?: boolean;
    spoilerThresholdMinutes?: number | null;
    visibility?: UpdateCaptureDto.visibility;
    crop?: CaptureCropDto | null;
    platformLabel?: string;
};
export namespace UpdateCaptureDto {
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
}

