/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DailyRevealDto } from './DailyRevealDto';
import type { DailyYearRangeDto } from './DailyYearRangeDto';
export type DailyHintsDto = {
    /**
     * Signed tokens for GET /daily/images/:token, from the initial reveal level up.
     */
    imageTokens: Array<string>;
    keywords: Array<string>;
    yearRange?: DailyYearRangeDto;
    reveal?: DailyRevealDto;
};

