/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type WordSearchDuelWordDto = {
    name: string;
    length: number;
    done: boolean;
    level?: WordSearchDuelWordDto.level;
    cells?: Array<number>;
    coverUrl?: string;
    hint?: string;
    start?: number;
};
export namespace WordSearchDuelWordDto {
    export enum level {
        EASY = 'easy',
        MEDIUM = 'medium',
        HARD = 'hard',
    }
}

