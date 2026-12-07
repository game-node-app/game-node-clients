/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ShowcaseSlotInputDto } from './ShowcaseSlotInputDto';
export type UpdateShowcaseDto = {
    layout: UpdateShowcaseDto.layout;
    slots: Array<ShowcaseSlotInputDto>;
    /**
     * Null clears the cover
     */
    coverCaptureId?: string | null;
    heroUsesAsCover?: boolean;
    dailyRotation?: boolean;
    heroCaptionOverride?: string | null;
};
export namespace UpdateShowcaseDto {
    export enum layout {
        MOSAIC = 'mosaic',
        PANORAMA = 'panorama',
        FILM = 'film',
        GRID = 'grid',
        COLLAGE = 'collage',
        ULTRAWIDE = 'ultrawide',
    }
}

