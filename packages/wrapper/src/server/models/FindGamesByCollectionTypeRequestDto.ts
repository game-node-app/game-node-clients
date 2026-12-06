/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type FindGamesByCollectionTypeRequestDto = {
    collectionType: FindGamesByCollectionTypeRequestDto.collectionType;
    limit?: number;
    from?: string;
    to?: string;
    relations?: Record<string, any>;
    offset?: number;
};
export namespace FindGamesByCollectionTypeRequestDto {
    export enum collectionType {
        UPCOMING = 'upcoming',
        RECENTLY_RELEASED = 'recently_released',
    }
}

