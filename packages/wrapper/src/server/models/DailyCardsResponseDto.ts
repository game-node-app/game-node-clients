/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DailyCardDto } from './DailyCardDto';
import type { DailyCardsYesterdayDto } from './DailyCardsYesterdayDto';
export type DailyCardsResponseDto = {
    date: string;
    nextResetAt: string;
    prompt: DailyCardDto;
    hand: Array<DailyCardDto>;
    playedCard: DailyCardDto | null;
    yesterday: DailyCardsYesterdayDto;
};

