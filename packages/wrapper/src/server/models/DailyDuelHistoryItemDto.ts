/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type DailyDuelHistoryItemDto = {
    mode: DailyDuelHistoryItemDto.mode;
    id: string;
    opponentId: string;
    /**
     * Null on a draw.
     */
    winnerId: string | null;
    reason: DailyDuelHistoryItemDto.reason;
    solved: number;
    opponentSolved: number;
    finishedAt: string;
};
export namespace DailyDuelHistoryItemDto {
    export enum mode {
        COVER = 'cover',
        ARTWORK = 'artwork',
        KEYWORDS = 'keywords',
        SPECS = 'specs',
    }
    export enum reason {
        TIME = 'time',
        FORFEIT = 'forfeit',
        SOLVED = 'solved',
    }
}

