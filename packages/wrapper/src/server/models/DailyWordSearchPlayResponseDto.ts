/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DailyAnswerDto } from './DailyAnswerDto';
import type { DailyCommunityDto } from './DailyCommunityDto';
import type { DailyRankingSummaryDto } from './DailyRankingSummaryDto';
import type { DailyWordSearchLevelDto } from './DailyWordSearchLevelDto';
import type { DailyWordSearchWordDto } from './DailyWordSearchWordDto';
export type DailyWordSearchPlayResponseDto = {
    puzzleId: number;
    number: number;
    date: string;
    mode: DailyWordSearchPlayResponseDto.mode;
    maxAttempts: number;
    /**
     * Words found while in progress; elapsed seconds once won.
     */
    attempts: number;
    status: DailyWordSearchPlayResponseDto.status;
    theme: string | null;
    size: number;
    rows: Array<string>;
    words: Array<DailyWordSearchWordDto>;
    startedAt: string | null;
    finishedAt: string | null;
    answer?: DailyAnswerDto;
    community?: DailyCommunityDto;
    ranking?: DailyRankingSummaryDto;
    difficulty: DailyWordSearchPlayResponseDto.difficulty | null;
    levels: Array<DailyWordSearchLevelDto>;
};
export namespace DailyWordSearchPlayResponseDto {
    export enum mode {
        COVER = 'cover',
        ARTWORK = 'artwork',
        KEYWORDS = 'keywords',
        SPECS = 'specs',
        WORD_SEARCH = 'word-search',
    }
    export enum status {
        IN_PROGRESS = 'in_progress',
        WON = 'won',
        LOST = 'lost',
    }
    export enum difficulty {
        EASY = 'easy',
        MEDIUM = 'medium',
        HARD = 'hard',
    }
}

