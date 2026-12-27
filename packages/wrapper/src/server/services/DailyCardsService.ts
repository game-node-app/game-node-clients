/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DailyCardPlayRequestDto } from '../models/DailyCardPlayRequestDto';
import type { DailyCardsResponseDto } from '../models/DailyCardsResponseDto';
import type { DailyCardVoteRequestDto } from '../models/DailyCardVoteRequestDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class DailyCardsService {
    /**
     * @returns DailyCardsResponseDto
     * @throws ApiError
     */
    public static dailyCardsControllerFindTodayV1(): CancelablePromise<DailyCardsResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/daily-cards',
        });
    }
    /**
     * @param requestBody
     * @returns DailyCardsResponseDto
     * @throws ApiError
     */
    public static dailyCardsControllerPlayV1(
        requestBody: DailyCardPlayRequestDto,
    ): CancelablePromise<DailyCardsResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/daily-cards/play',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns DailyCardsResponseDto
     * @throws ApiError
     */
    public static dailyCardsControllerVoteV1(
        requestBody: DailyCardVoteRequestDto,
    ): CancelablePromise<DailyCardsResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/daily-cards/vote',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
