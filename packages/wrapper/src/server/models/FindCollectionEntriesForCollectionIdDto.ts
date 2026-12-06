/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { FindCollectionEntriesGameFilterDto } from './FindCollectionEntriesGameFilterDto';
import type { FindCollectionEntriesOrderBy } from './FindCollectionEntriesOrderBy';
export type FindCollectionEntriesForCollectionIdDto = {
    search?: string;
    /**
     * One status or a list of statuses. Entries match any of them.
     */
    status?: Array<'playing' | 'finished' | 'planned' | 'dropped' | 'ongoing'>;
    platformIds?: Array<number>;
    genreIds?: Array<number>;
    collectionIds?: Array<string>;
    /**
     * Only entries outside every collection.
     */
    notInCollection?: boolean;
    isFavorite?: boolean;
    hasReview?: boolean;
    minRating?: number;
    includeUnrated?: boolean;
    playtimeMinSeconds?: number;
    playtimeMaxSeconds?: number;
    releaseYearFrom?: number;
    releaseYearTo?: number;
    finishYearFrom?: number;
    finishYearTo?: number;
    addedFrom?: string;
    addedTo?: string;
    /**
     * Entry visibility levels. Entries match any of them.
     */
    visibility?: Array<'public' | 'followers' | 'private'>;
    inCommon?: boolean;
    match?: FindCollectionEntriesForCollectionIdDto.match;
    orderBy?: FindCollectionEntriesOrderBy;
    gameFilters?: FindCollectionEntriesGameFilterDto;
    hasCustomCover?: boolean;
    offset?: number;
    limit?: number;
};
export namespace FindCollectionEntriesForCollectionIdDto {
    export enum match {
        ALL = 'all',
        ANY = 'any',
    }
}

