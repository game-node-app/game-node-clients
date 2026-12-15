/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ReviewFeedAuthorContextDto = {
    status: ReviewFeedAuthorContextDto.status;
    /**
     * Platform abbreviation (or name) the author played on, when available.
     */
    platform: string | null;
    /**
     * Total playtime in seconds across the author's sources.
     */
    playtimeSeconds: number | null;
};
export namespace ReviewFeedAuthorContextDto {
    export enum status {
        PLAYING = 'playing',
        FINISHED = 'finished',
        PLANNED = 'planned',
        DROPPED = 'dropped',
        ONGOING = 'ongoing',
    }
}

