/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { WordSearchDuelCardRequestDto } from '../models/WordSearchDuelCardRequestDto';
import type { WordSearchDuelCreateRequestDto } from '../models/WordSearchDuelCreateRequestDto';
import type { WordSearchDuelDto } from '../models/WordSearchDuelDto';
import type { WordSearchDuelHistoryItemDto } from '../models/WordSearchDuelHistoryItemDto';
import type { WordSearchDuelSelectRequestDto } from '../models/WordSearchDuelSelectRequestDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class WordSearchDuelsService {
    /**
     * @param requestBody
     * @returns WordSearchDuelDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerCreateV1(
        requestBody: WordSearchDuelCreateRequestDto,
    ): CancelablePromise<WordSearchDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/word-search-duels',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns WordSearchDuelHistoryItemDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerHistoryV1(): CancelablePromise<Array<WordSearchDuelHistoryItemDto>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/word-search-duels',
        });
    }
    /**
     * @param id
     * @returns WordSearchDuelDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerFindOneV1(
        id: string,
    ): CancelablePromise<WordSearchDuelDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/word-search-duels/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns WordSearchDuelDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerJoinV1(
        id: string,
    ): CancelablePromise<WordSearchDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/word-search-duels/{id}/join',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns WordSearchDuelDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerReadyV1(
        id: string,
    ): CancelablePromise<WordSearchDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/word-search-duels/{id}/ready',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns WordSearchDuelDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerLeaveV1(
        id: string,
    ): CancelablePromise<WordSearchDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/word-search-duels/{id}/leave',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns WordSearchDuelDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerSelectV1(
        id: string,
        requestBody: WordSearchDuelSelectRequestDto,
    ): CancelablePromise<WordSearchDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/word-search-duels/{id}/select',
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
     * @returns WordSearchDuelDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerUsePowerV1(
        id: string,
        requestBody: WordSearchDuelCardRequestDto,
    ): CancelablePromise<WordSearchDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/word-search-duels/{id}/power',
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
     * @returns WordSearchDuelDto
     * @throws ApiError
     */
    public static wordSearchDuelControllerDiscardV1(
        id: string,
        requestBody: WordSearchDuelCardRequestDto,
    ): CancelablePromise<WordSearchDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/word-search-duels/{id}/discard',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
