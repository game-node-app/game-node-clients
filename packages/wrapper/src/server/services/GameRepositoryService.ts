/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { FindGamesByCollectionTypeRequestDto } from '../models/FindGamesByCollectionTypeRequestDto';
import type { FindGamesByCollectionTypeResponseDto } from '../models/FindGamesByCollectionTypeResponseDto';
import type { Game } from '../models/Game';
import type { GameExternalStoreDto } from '../models/GameExternalStoreDto';
import type { GameRelatedGamesResponseDto } from '../models/GameRelatedGamesResponseDto';
import type { GameReleaseCalendarResponseDto } from '../models/GameReleaseCalendarResponseDto';
import type { GameRepositoryFindAllDto } from '../models/GameRepositoryFindAllDto';
import type { GameRepositoryFindOneDto } from '../models/GameRepositoryFindOneDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class GameRepositoryService {
    /**
     * @param resourceName
     * @returns any
     * @throws ApiError
     */
    public static gameRepositoryControllerGetResourceV1(
        resourceName: string,
    ): CancelablePromise<Record<string, any>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/repository/resource',
            query: {
                'resourceName': resourceName,
            },
        });
    }
    /**
     * @param requestBody
     * @returns FindGamesByCollectionTypeResponseDto
     * @throws ApiError
     */
    public static gameRepositoryControllerGetGameIdsByCollectionTypeV1(
        requestBody: FindGamesByCollectionTypeRequestDto,
    ): CancelablePromise<FindGamesByCollectionTypeResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/game/repository/collection',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * Release count and first games of each day; page through one day with the `upcoming` collection.
     * @param from First day, as YYYY-MM-DD.
     * @param to Last day (inclusive), as YYYY-MM-DD.
     * @returns GameReleaseCalendarResponseDto
     * @throws ApiError
     */
    public static gameRepositoryControllerGetReleaseCalendarV1(
        from: string,
        to: string,
    ): CancelablePromise<GameReleaseCalendarResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/repository/release-calendar',
            query: {
                'from': from,
                'to': to,
            },
        });
    }
    /**
     * @param id
     * @returns string
     * @throws ApiError
     */
    public static gameRepositoryControllerGetIconNamesForPlatformAbbreviationsV1(
        id: number,
    ): CancelablePromise<Array<string>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/repository/{id}/platforms/icon',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns GameRelatedGamesResponseDto
     * @throws ApiError
     */
    public static gameRepositoryControllerGetRelatedGamesV1(
        id: number,
    ): CancelablePromise<GameRelatedGamesResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/repository/{id}/related',
            path: {
                'id': id,
            },
        });
    }
    /**
     * TODO: Move this endpoint to {@link ExternalGameService}
     * @param id
     * @returns GameExternalStoreDto
     * @throws ApiError
     */
    public static gameRepositoryControllerGetExternalStoresForGameIdV1(
        id: number,
    ): CancelablePromise<Array<GameExternalStoreDto>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/repository/{id}/external-stores',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns Game
     * @throws ApiError
     */
    public static gameRepositoryControllerFindOneByIdV1(
        id: number,
        requestBody: GameRepositoryFindOneDto,
    ): CancelablePromise<Game> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/game/repository/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns Game
     * @throws ApiError
     */
    public static gameRepositoryControllerFindAllByIdsV1(
        requestBody: GameRepositoryFindAllDto,
    ): CancelablePromise<Array<Game>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/game/repository',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
