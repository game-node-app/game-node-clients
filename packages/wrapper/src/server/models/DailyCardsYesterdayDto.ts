/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DailyCardDto } from './DailyCardDto';
import type { DailyCardResultDto } from './DailyCardResultDto';
export type DailyCardsYesterdayDto = {
    prompt: DailyCardDto;
    playedCard: DailyCardDto | null;
    pair: Array<DailyCardDto> | null;
    votesLeft: number;
    results: Array<DailyCardResultDto> | null;
};

