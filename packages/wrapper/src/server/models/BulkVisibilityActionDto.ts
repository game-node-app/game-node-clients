/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type BulkVisibilityActionDto = {
    type: BulkVisibilityActionDto.type;
    visibility: BulkVisibilityActionDto.visibility;
};
export namespace BulkVisibilityActionDto {
    export enum type {
        VISIBILITY = 'visibility',
    }
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
}

