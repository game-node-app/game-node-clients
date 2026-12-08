/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type CreateCaptureAlbumDto = {
    title: string;
    intro?: string;
    visibility?: CreateCaptureAlbumDto.visibility;
    /**
     * Optional captures added to the new album, in order
     */
    captureIds?: Array<string>;
};
export namespace CreateCaptureAlbumDto {
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
}

