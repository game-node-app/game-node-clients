/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureResponseDto } from './CaptureResponseDto';
import type { ShowcaseSlotResponseDto } from './ShowcaseSlotResponseDto';
export type CaptureShowcaseResponseDto = {
    profileUserId: string;
    layout: CaptureShowcaseResponseDto.layout;
    slots: Array<ShowcaseSlotResponseDto>;
    coverCapture?: CaptureResponseDto | null;
    heroUsesAsCover: boolean;
    dailyRotation: boolean;
    heroCaptionOverride?: string | null;
    /**
     * The showcase owner's supporter status
     */
    isSupporter: boolean;
};
export namespace CaptureShowcaseResponseDto {
    export enum layout {
        MOSAIC = 'mosaic',
        PANORAMA = 'panorama',
        FILM = 'film',
        GRID = 'grid',
        COLLAGE = 'collage',
        ULTRAWIDE = 'ultrawide',
    }
}

