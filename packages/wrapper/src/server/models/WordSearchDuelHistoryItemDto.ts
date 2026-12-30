/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type WordSearchDuelHistoryItemDto = {
    id: string;
    opponentId: string;
    winnerId: string | null;
    reason: WordSearchDuelHistoryItemDto.reason;
    found: number;
    opponentFound: number;
    theme: string | null;
    finishedAt: string;
};
export namespace WordSearchDuelHistoryItemDto {
    export enum reason {
        WORDS = 'words',
        TIME = 'time',
        FORFEIT = 'forfeit',
    }
}

