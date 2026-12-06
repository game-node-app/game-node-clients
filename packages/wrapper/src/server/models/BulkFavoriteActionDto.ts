/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type BulkFavoriteActionDto = {
    type: BulkFavoriteActionDto.type;
    isFavorite: boolean;
};
export namespace BulkFavoriteActionDto {
    export enum type {
        STATUS = 'status',
        COLLECTIONS = 'collections',
        FAVORITE = 'favorite',
        VISIBILITY = 'visibility',
        REMOVE = 'remove',
    }
}

