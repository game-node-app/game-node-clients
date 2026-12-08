/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureCropDto } from './CaptureCropDto';
import type { ProfileCoverCaptureGameDto } from './ProfileCoverCaptureGameDto';
export type ProfileCoverCaptureResponseDto = {
    id: string;
    imageUrl: string;
    previewImageUrl: string | null;
    crop: CaptureCropDto | null;
    game: ProfileCoverCaptureGameDto | null;
    playtimeMinutesAtCapture: number | null;
};

