/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type BulkCollectionsActionDto = {
    type: BulkCollectionsActionDto.type;
    addCollectionIds?: Array<string>;
    removeCollectionIds?: Array<string>;
};
export namespace BulkCollectionsActionDto {
    export enum type {
        STATUS = 'status',
        COLLECTIONS = 'collections',
        FAVORITE = 'favorite',
        VISIBILITY = 'visibility',
        REMOVE = 'remove',
    }
}

