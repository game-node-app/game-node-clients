/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type BulkStatusActionDto = {
    type: BulkStatusActionDto.type;
    status: BulkStatusActionDto.status;
};
export namespace BulkStatusActionDto {
    export enum type {
        STATUS = 'status',
        COLLECTIONS = 'collections',
        FAVORITE = 'favorite',
        VISIBILITY = 'visibility',
        REMOVE = 'remove',
    }
    export enum status {
        PLAYING = 'playing',
        FINISHED = 'finished',
        PLANNED = 'planned',
        DROPPED = 'dropped',
        ONGOING = 'ongoing',
    }
}

