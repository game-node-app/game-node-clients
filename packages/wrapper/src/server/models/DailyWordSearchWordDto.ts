/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type DailyWordSearchWordDto = {
    gameId: number;
    name: string;
    letters: string;
    /**
     * Present only once found.
     */
    cells?: Array<number>;
    /**
     * Absent while a hidden word is not found or without a cover.
     */
    coverUrl?: string;
    length: number;
};

