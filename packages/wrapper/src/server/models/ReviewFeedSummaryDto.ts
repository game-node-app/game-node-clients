/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReviewFeedSummaryBucketDto } from './ReviewFeedSummaryBucketDto';
export type ReviewFeedSummaryDto = {
    /**
     * Active rating ruler window: 7 days, or 30 days when the 7-day window has fewer than 5 reviews
     */
    rangeDays: ReviewFeedSummaryDto.rangeDays;
    /**
     * Total reviews in the active window, excluding rating 0 reviews
     */
    total: number;
    buckets: Array<ReviewFeedSummaryBucketDto>;
};
export namespace ReviewFeedSummaryDto {
    /**
     * Active rating ruler window: 7 days, or 30 days when the 7-day window has fewer than 5 reviews
     */
    export enum rangeDays {
        '_7' = 7,
        '_30' = 30,
    }
}

