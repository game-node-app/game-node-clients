/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ReviewFeedViewerEntryDto = {
    status: ReviewFeedViewerEntryDto.status;
    visibility: string;
    plannedAt: string | null;
    finishedAt: string | null;
    collectionIds: Array<string>;
    platformIds: Array<number>;
};
export namespace ReviewFeedViewerEntryDto {
    export enum status {
        PLAYING = 'playing',
        FINISHED = 'finished',
        PLANNED = 'planned',
        DROPPED = 'dropped',
        ONGOING = 'ongoing',
    }
}

