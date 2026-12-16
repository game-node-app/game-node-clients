/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReviewFeedSummaryBucketDto } from './ReviewFeedSummaryBucketDto';
export type ProfileReviewsSummaryDto = {
    /**
     * Total number of reviews written by the profile
     */
    total: number;
    /**
     * Median rating across positive reviews, or null when there are none
     */
    median: number | null;
    buckets: Array<ReviewFeedSummaryBucketDto>;
};

