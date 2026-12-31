/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DailyDuelCreateRequestDto } from '../models/DailyDuelCreateRequestDto';
import type { DailyDuelDto } from '../models/DailyDuelDto';
import type { DailyDuelGuessRequestDto } from '../models/DailyDuelGuessRequestDto';
import type { DailyDuelHistoryItemDto } from '../models/DailyDuelHistoryItemDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class DailyDuelsService {
    /**
     * Draws the games and opens an invite.
     * @param requestBody
     * @returns DailyDuelDto
     * @throws ApiError
     */
    public static dailyDuelControllerCreateV1(
        requestBody: DailyDuelCreateRequestDto,
    ): CancelablePromise<DailyDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/daily-duels',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * The player's ended matches.
     * @returns DailyDuelHistoryItemDto
     * @throws ApiError
     */
    public static dailyDuelControllerHistoryV1(): CancelablePromise<Array<DailyDuelHistoryItemDto>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/daily-duels',
        });
    }
    /**
     * Polled while the duel is open.
     * @param id
     * @returns DailyDuelDto
     * @throws ApiError
     */
    public static dailyDuelControllerFindOneV1(
        id: string,
    ): CancelablePromise<DailyDuelDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/daily-duels/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns DailyDuelDto
     * @throws ApiError
     */
    public static dailyDuelControllerJoinV1(
        id: string,
    ): CancelablePromise<DailyDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/daily-duels/{id}/join',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns DailyDuelDto
     * @throws ApiError
     */
    public static dailyDuelControllerReadyV1(
        id: string,
    ): CancelablePromise<DailyDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/daily-duels/{id}/ready',
            path: {
                'id': id,
            },
        });
    }
    /**
     * Withdraws an invite, or forfeits a running match.
     * @param id
     * @returns DailyDuelDto
     * @throws ApiError
     */
    public static dailyDuelControllerLeaveV1(
        id: string,
    ): CancelablePromise<DailyDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/daily-duels/{id}/leave',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns DailyDuelDto
     * @throws ApiError
     */
    public static dailyDuelControllerGuessV1(
        id: string,
        requestBody: DailyDuelGuessRequestDto,
    ): CancelablePromise<DailyDuelDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/daily-duels/{id}/guess',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
