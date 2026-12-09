/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CapturesMomentCountDto } from './CapturesMomentCountDto';
export type GameCapturesSummaryResponseDto = {
    /**
     * Visible community captures of this game
     */
    total: number;
    /**
     * How many of those the viewer sees blurred (anonymous viewers included)
     */
    spoilerHiddenCount: number;
    /**
     * The viewer's playtime in this game, in minutes; null when unknown or anonymous
     */
    viewerPlaytimeMinutes?: number | null;
    /**
     * Moment breakdown, highest count first
     */
    moments: Array<CapturesMomentCountDto>;
};

