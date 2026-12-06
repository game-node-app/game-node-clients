/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { BulkCollectionEntriesDto } from '../models/BulkCollectionEntriesDto';
import type { BulkCollectionEntriesResponseDto } from '../models/BulkCollectionEntriesResponseDto';
import type { CollectionEntriesPaginatedResponseDto } from '../models/CollectionEntriesPaginatedResponseDto';
import type { CollectionEntry } from '../models/CollectionEntry';
import type { CollectionEntryFavoriteStatusDto } from '../models/CollectionEntryFavoriteStatusDto';
import type { CollectionEntryJournalVisibilityDto } from '../models/CollectionEntryJournalVisibilityDto';
import type { CollectionEntryListItemDto } from '../models/CollectionEntryListItemDto';
import type { CollectionEntryVisibilityDto } from '../models/CollectionEntryVisibilityDto';
import type { CreateUpdateCollectionEntryDto } from '../models/CreateUpdateCollectionEntryDto';
import type { FindCollectionEntriesForCollectionIdDto } from '../models/FindCollectionEntriesForCollectionIdDto';
import type { FindCollectionEntriesGameFilterDto } from '../models/FindCollectionEntriesGameFilterDto';
import type { FindCollectionEntriesOrderBy } from '../models/FindCollectionEntriesOrderBy';
import type { FindOwnCollectionEntriesByGameIdsDto } from '../models/FindOwnCollectionEntriesByGameIdsDto';
import type { FindRelatedCollectionEntriesResponseDto } from '../models/FindRelatedCollectionEntriesResponseDto';
import type { LibrarySummaryResponseDto } from '../models/LibrarySummaryResponseDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CollectionsEntriesService {
    /**
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static collectionsEntriesControllerCreateOrUpdateV1(
        requestBody: CreateUpdateCollectionEntryDto,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/collections-entries',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns CollectionEntry
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindOwnEntriesByGameIdsV1(
        requestBody: FindOwnCollectionEntriesByGameIdsDto,
    ): CancelablePromise<Array<CollectionEntry>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/collections-entries/own',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @returns CollectionEntry
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindEntryByIdV1(
        id: string,
    ): CancelablePromise<CollectionEntry> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/collections-entries/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static collectionsEntriesControllerDeleteOwnEntryV1(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/collections-entries/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns FindRelatedCollectionEntriesResponseDto
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindRelatedEntriesV1(
        id: string,
    ): CancelablePromise<FindRelatedCollectionEntriesResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/collections-entries/{id}/related',
            path: {
                'id': id,
            },
        });
    }
    /**
     * Returns a specific collection entry based on game ID
     * @param id
     * @returns CollectionEntry
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindOwnEntryByGameIdV1(
        id: number,
    ): CancelablePromise<CollectionEntry> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/collections-entries/game/{id}',
            path: {
                'id': id,
            },
            errors: {
                400: `Invalid query`,
            },
        });
    }
    /**
     * @param userId
     * @param gameId
     * @returns CollectionEntry
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindOneByLibraryIdAndGameIdV1(
        userId: string,
        gameId: number,
    ): CancelablePromise<CollectionEntry> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/collections-entries/library/{userId}/game/{gameId}',
            path: {
                'userId': userId,
                'gameId': gameId,
            },
        });
    }
    /**
     * @param id
     * @returns string
     * @throws ApiError
     */
    public static collectionsEntriesControllerGetIconsForOwnedPlatformsV1(
        id: string,
    ): CancelablePromise<Array<string>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/collections-entries/{id}/platforms/icons',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static collectionsEntriesControllerChangeFavoriteStatusV1(
        id: number,
        requestBody: CollectionEntryFavoriteStatusDto,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/collections-entries/game/{id}/favorite',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static collectionsEntriesControllerChangeVisibilityV1(
        id: number,
        requestBody: CollectionEntryVisibilityDto,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/collections-entries/game/{id}/visibility',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static collectionsEntriesControllerChangeJournalVisibilityV1(
        id: number,
        requestBody: CollectionEntryJournalVisibilityDto,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/collections-entries/game/{id}/journal-visibility',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param userId
     * @param requestBody
     * @returns CollectionEntryListItemDto
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindLibraryEntriesByGameIdsV1(
        userId: string,
        requestBody: FindOwnCollectionEntriesByGameIdsDto,
    ): CancelablePromise<Array<CollectionEntryListItemDto>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/collections-entries/library/{userId}/games',
            path: {
                'userId': userId,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param search
     * @param status One status or a list of statuses. Entries match any of them.
     * @param platformIds
     * @param genreIds
     * @param collectionIds
     * @param notInCollection Only entries outside every collection.
     * @param isFavorite
     * @param hasReview
     * @param minRating
     * @param includeUnrated
     * @param playtimeMinSeconds
     * @param playtimeMaxSeconds
     * @param releaseYearFrom
     * @param releaseYearTo
     * @param finishYearFrom
     * @param finishYearTo
     * @param addedFrom
     * @param addedTo
     * @param visibility Entry visibility levels. Entries match any of them.
     * @param inCommon
     * @param match
     * @param orderBy
     * @param gameFilters
     * @param hasCustomCover
     * @param offset
     * @param limit
     * @returns CollectionEntriesPaginatedResponseDto
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindAllByLibraryIdV1(
        id: string,
        search?: string,
        status?: Array<'playing' | 'finished' | 'planned' | 'dropped' | 'ongoing'>,
        platformIds?: Array<number>,
        genreIds?: Array<number>,
        collectionIds?: Array<string>,
        notInCollection?: boolean,
        isFavorite?: boolean,
        hasReview?: boolean,
        minRating?: number,
        includeUnrated?: boolean,
        playtimeMinSeconds?: number,
        playtimeMaxSeconds?: number,
        releaseYearFrom?: number,
        releaseYearTo?: number,
        finishYearFrom?: number,
        finishYearTo?: number,
        addedFrom?: string,
        addedTo?: string,
        visibility?: Array<'public' | 'followers' | 'private'>,
        inCommon?: boolean,
        match: 'all' | 'any' = 'all',
        orderBy?: FindCollectionEntriesOrderBy,
        gameFilters?: FindCollectionEntriesGameFilterDto,
        hasCustomCover?: boolean,
        offset?: number,
        limit: number = 20,
    ): CancelablePromise<CollectionEntriesPaginatedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/collections-entries/library/{id}',
            path: {
                'id': id,
            },
            query: {
                'search': search,
                'status': status,
                'platformIds': platformIds,
                'genreIds': genreIds,
                'collectionIds': collectionIds,
                'notInCollection': notInCollection,
                'isFavorite': isFavorite,
                'hasReview': hasReview,
                'minRating': minRating,
                'includeUnrated': includeUnrated,
                'playtimeMinSeconds': playtimeMinSeconds,
                'playtimeMaxSeconds': playtimeMaxSeconds,
                'releaseYearFrom': releaseYearFrom,
                'releaseYearTo': releaseYearTo,
                'finishYearFrom': finishYearFrom,
                'finishYearTo': finishYearTo,
                'addedFrom': addedFrom,
                'addedTo': addedTo,
                'visibility': visibility,
                'inCommon': inCommon,
                'match': match,
                'orderBy': orderBy,
                'gameFilters': gameFilters,
                'hasCustomCover': hasCustomCover,
                'offset': offset,
                'limit': limit,
            },
            errors: {
                400: `Invalid query`,
            },
        });
    }
    /**
     * @param userId
     * @param search
     * @param status One status or a list of statuses. Entries match any of them.
     * @param platformIds
     * @param genreIds
     * @param collectionIds
     * @param notInCollection Only entries outside every collection.
     * @param isFavorite
     * @param hasReview
     * @param minRating
     * @param includeUnrated
     * @param playtimeMinSeconds
     * @param playtimeMaxSeconds
     * @param releaseYearFrom
     * @param releaseYearTo
     * @param finishYearFrom
     * @param finishYearTo
     * @param addedFrom
     * @param addedTo
     * @param visibility Entry visibility levels. Entries match any of them.
     * @param inCommon
     * @param match
     * @param orderBy
     * @param gameFilters
     * @param hasCustomCover
     * @param offset
     * @param limit
     * @returns CollectionEntriesPaginatedResponseDto
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindFavoritesByLibraryIdV1(
        userId: string,
        search?: string,
        status?: Array<'playing' | 'finished' | 'planned' | 'dropped' | 'ongoing'>,
        platformIds?: Array<number>,
        genreIds?: Array<number>,
        collectionIds?: Array<string>,
        notInCollection?: boolean,
        isFavorite?: boolean,
        hasReview?: boolean,
        minRating?: number,
        includeUnrated?: boolean,
        playtimeMinSeconds?: number,
        playtimeMaxSeconds?: number,
        releaseYearFrom?: number,
        releaseYearTo?: number,
        finishYearFrom?: number,
        finishYearTo?: number,
        addedFrom?: string,
        addedTo?: string,
        visibility?: Array<'public' | 'followers' | 'private'>,
        inCommon?: boolean,
        match: 'all' | 'any' = 'all',
        orderBy?: FindCollectionEntriesOrderBy,
        gameFilters?: FindCollectionEntriesGameFilterDto,
        hasCustomCover?: boolean,
        offset?: number,
        limit: number = 20,
    ): CancelablePromise<CollectionEntriesPaginatedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/collections-entries/library/{userId}/favorites',
            path: {
                'userId': userId,
            },
            query: {
                'search': search,
                'status': status,
                'platformIds': platformIds,
                'genreIds': genreIds,
                'collectionIds': collectionIds,
                'notInCollection': notInCollection,
                'isFavorite': isFavorite,
                'hasReview': hasReview,
                'minRating': minRating,
                'includeUnrated': includeUnrated,
                'playtimeMinSeconds': playtimeMinSeconds,
                'playtimeMaxSeconds': playtimeMaxSeconds,
                'releaseYearFrom': releaseYearFrom,
                'releaseYearTo': releaseYearTo,
                'finishYearFrom': finishYearFrom,
                'finishYearTo': finishYearTo,
                'addedFrom': addedFrom,
                'addedTo': addedTo,
                'visibility': visibility,
                'inCommon': inCommon,
                'match': match,
                'orderBy': orderBy,
                'gameFilters': gameFilters,
                'hasCustomCover': hasCustomCover,
                'offset': offset,
                'limit': limit,
            },
            errors: {
                400: `Invalid query`,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns CollectionEntriesPaginatedResponseDto
     * @throws ApiError
     */
    public static collectionsEntriesControllerFindAllByCollectionIdV1(
        id: string,
        requestBody: FindCollectionEntriesForCollectionIdDto,
    ): CancelablePromise<CollectionEntriesPaginatedResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/collections-entries/collection/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Invalid body`,
            },
        });
    }
    /**
     * @param userId
     * @param search
     * @param status One status or a list of statuses. Entries match any of them.
     * @param platformIds
     * @param genreIds
     * @param collectionIds
     * @param notInCollection Only entries outside every collection.
     * @param isFavorite
     * @param hasReview
     * @param minRating
     * @param includeUnrated
     * @param playtimeMinSeconds
     * @param playtimeMaxSeconds
     * @param releaseYearFrom
     * @param releaseYearTo
     * @param finishYearFrom
     * @param finishYearTo
     * @param addedFrom
     * @param addedTo
     * @param visibility Entry visibility levels. Entries match any of them.
     * @param inCommon
     * @param match
     * @param facets Facets to count. Grouped facets return `{ value, count }` rows; collections return `{ collectionId, count, gameIds }`.
     * @param gameFilters
     * @param hasCustomCover
     * @returns LibrarySummaryResponseDto
     * @throws ApiError
     */
    public static librarySummaryControllerFindSummaryV1(
        userId: string,
        search?: string,
        status?: Array<'playing' | 'finished' | 'planned' | 'dropped' | 'ongoing'>,
        platformIds?: Array<number>,
        genreIds?: Array<number>,
        collectionIds?: Array<string>,
        notInCollection?: boolean,
        isFavorite?: boolean,
        hasReview?: boolean,
        minRating?: number,
        includeUnrated?: boolean,
        playtimeMinSeconds?: number,
        playtimeMaxSeconds?: number,
        releaseYearFrom?: number,
        releaseYearTo?: number,
        finishYearFrom?: number,
        finishYearTo?: number,
        addedFrom?: string,
        addedTo?: string,
        visibility?: Array<'public' | 'followers' | 'private'>,
        inCommon?: boolean,
        match: 'all' | 'any' = 'all',
        facets?: Array<'statuses' | 'favorites' | 'platforms' | 'genres' | 'categories' | 'collections' | 'outsideAnyCollection' | 'visibility' | 'releaseYears' | 'finishYears' | 'hasCustomCover' | 'hasReview' | 'unrated' | 'inCommon' | 'totalPlaytime'>,
        gameFilters?: FindCollectionEntriesGameFilterDto,
        hasCustomCover?: boolean,
    ): CancelablePromise<LibrarySummaryResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/collections-entries/library/{userId}/summary',
            path: {
                'userId': userId,
            },
            query: {
                'search': search,
                'status': status,
                'platformIds': platformIds,
                'genreIds': genreIds,
                'collectionIds': collectionIds,
                'notInCollection': notInCollection,
                'isFavorite': isFavorite,
                'hasReview': hasReview,
                'minRating': minRating,
                'includeUnrated': includeUnrated,
                'playtimeMinSeconds': playtimeMinSeconds,
                'playtimeMaxSeconds': playtimeMaxSeconds,
                'releaseYearFrom': releaseYearFrom,
                'releaseYearTo': releaseYearTo,
                'finishYearFrom': finishYearFrom,
                'finishYearTo': finishYearTo,
                'addedFrom': addedFrom,
                'addedTo': addedTo,
                'visibility': visibility,
                'inCommon': inCommon,
                'match': match,
                'facets': facets,
                'gameFilters': gameFilters,
                'hasCustomCover': hasCustomCover,
            },
            errors: {
                400: `Invalid query`,
            },
        });
    }
    /**
     * @param requestBody
     * @returns BulkCollectionEntriesResponseDto
     * @throws ApiError
     */
    public static collectionsEntriesBulkControllerApplyV1(
        requestBody: BulkCollectionEntriesDto,
    ): CancelablePromise<BulkCollectionEntriesResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/collections-entries/bulk',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
