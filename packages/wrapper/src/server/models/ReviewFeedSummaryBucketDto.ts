/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReviewFeedSummaryCoverDto } from './ReviewFeedSummaryCoverDto';
export type ReviewFeedSummaryBucketDto = {
    /**
     * Rounded rating bucket from 0.5 to 5.0 in 0.5 steps
     */
    rating: number;
    /**
     * Total reviews in the bucket (not limited to covers)
     */
    count: number;
    /**
     * Up to 9 newest reviews in the bucket
     */
    covers: Array<ReviewFeedSummaryCoverDto>;
};

