/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CapturesGameCountDto } from './CapturesGameCountDto';
import type { CapturesMomentCountDto } from './CapturesMomentCountDto';
export type UserCapturesSummaryResponseDto = {
    totalCaptures: number;
    totalGames: number;
    totalLikes: number;
    showcaseCount: number;
    firstCaptureAt?: string | null;
    palette: Array<string>;
    topMoments: Array<CapturesMomentCountDto>;
    mostPhotographedGame?: CapturesGameCountDto | null;
    gamesBreakdown: Array<CapturesGameCountDto>;
};

