/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { LibrarySummaryCollectionDto } from './LibrarySummaryCollectionDto';
import type { LibrarySummaryFacetCountDto } from './LibrarySummaryFacetCountDto';
export type LibrarySummaryResponseDto = {
    total: number;
    statuses?: Array<LibrarySummaryFacetCountDto>;
    /**
     * Entries marked as favorite.
     */
    favorites?: number;
    platforms?: Array<LibrarySummaryFacetCountDto>;
    genres?: Array<LibrarySummaryFacetCountDto>;
    categories?: Array<LibrarySummaryFacetCountDto>;
    collections?: Array<LibrarySummaryCollectionDto>;
    /**
     * Matching entries outside every visible collection. For visitors, only public collections count.
     */
    outsideAnyCollection?: number;
    /**
     * Returned empty for visitors; only the owner sees it.
     */
    visibility?: Array<LibrarySummaryFacetCountDto>;
    releaseYears?: Array<LibrarySummaryFacetCountDto>;
    finishYears?: Array<LibrarySummaryFacetCountDto>;
    hasCustomCover?: number;
    hasReview?: number;
    unrated?: number;
    /**
     * Matching games also present in the viewer's library.
     */
    inCommon?: number;
    /**
     * Sum of the owner's synced playtime for matching entries.
     */
    totalPlaytime?: number;
};

