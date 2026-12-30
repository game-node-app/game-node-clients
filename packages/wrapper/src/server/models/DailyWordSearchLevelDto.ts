/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type DailyWordSearchLevelDto = {
    difficulty: DailyWordSearchLevelDto.difficulty;
    status: DailyWordSearchLevelDto.status;
    attempts: number;
    points: number;
};
export namespace DailyWordSearchLevelDto {
    export enum difficulty {
        EASY = 'easy',
        MEDIUM = 'medium',
        HARD = 'hard',
    }
    export enum status {
        IN_PROGRESS = 'in_progress',
        WON = 'won',
        LOST = 'lost',
    }
}

