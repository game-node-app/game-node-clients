/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type BulkCaptureActionDto = {
    captureIds: Array<string>;
    action: BulkCaptureActionDto.action;
    /**
     * Required for `add_to_album`
     */
    albumId?: string;
    /**
     * Required for `set_visibility`
     */
    visibility?: BulkCaptureActionDto.visibility;
    /**
     * Required for `mark_spoiler`
     */
    isSpoiler?: boolean;
};
export namespace BulkCaptureActionDto {
    export enum action {
        ADD_TO_ALBUM = 'add_to_album',
        PIN_TO_SHOWCASE = 'pin_to_showcase',
        MARK_SPOILER = 'mark_spoiler',
        SET_VISIBILITY = 'set_visibility',
        DELETE = 'delete',
    }
    /**
     * Required for `set_visibility`
     */
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
}

