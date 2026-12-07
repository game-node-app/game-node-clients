/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { UpdateCaptureAlbumItemDto } from './UpdateCaptureAlbumItemDto';
export type UpdateCaptureAlbumDto = {
    title?: string;
    intro?: string | null;
    visibility?: UpdateCaptureAlbumDto.visibility;
    /**
     * Reorder chapters or edit their titles and narrative text
     */
    items?: Array<UpdateCaptureAlbumItemDto>;
};
export namespace UpdateCaptureAlbumDto {
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
}

