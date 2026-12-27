/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type DailyWordSearchPlayRequestDto = {
    /**
     * Explicitly starts the puzzle clock and reveals the grid.
     */
    start?: boolean;
    /**
     * Selected cell paths (`row * size + column`) in selection order.
     */
    paths?: Array<Array<number>>;
    /**
     * Guest start instant (ISO-8601). Ignored when signed in.
     */
    startedAt?: string;
    /**
     * Guest elapsed seconds, for unranked guest evaluation.
     */
    elapsedSeconds?: number;
    difficulty?: DailyWordSearchPlayRequestDto.difficulty;
};
export namespace DailyWordSearchPlayRequestDto {
    export enum difficulty {
        EASY = 'easy',
        MEDIUM = 'medium',
        HARD = 'hard',
    }
}

