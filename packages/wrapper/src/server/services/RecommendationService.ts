/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PickerCountResponseDto } from '../models/PickerCountResponseDto';
import type { PickerDailyResponseDto } from '../models/PickerDailyResponseDto';
import type { PickerDrawResponseDto } from '../models/PickerDrawResponseDto';
import type { PickerDuelResponseDto } from '../models/PickerDuelResponseDto';
import type { PickerFiltersDto } from '../models/PickerFiltersDto';
import type { PickerOptionsResponseDto } from '../models/PickerOptionsResponseDto';
import type { PickerSnoozeRequestDto } from '../models/PickerSnoozeRequestDto';
import type { PickerSuggestionDto } from '../models/PickerSuggestionDto';
import type { PickerSuggestionRequestDto } from '../models/PickerSuggestionRequestDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class RecommendationService {
    /**
     * @param criteria Criteria to be used for deciding on what to recommend.
     * E.g. finished games, genre of played games, etc.
     * @param limit
     * @returns any
     * @throws ApiError
     */
    public static recommendationControllerGetRecommendationsV1(
        criteria: 'played' | 'finished' | 'genre' | 'theme',
        limit: number = 20,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/recommendation',
            query: {
                'criteria': criteria,
                'limit': limit,
            },
        });
    }
    /**
     * @returns PickerOptionsResponseDto
     * @throws ApiError
     */
    public static recommendationPickerControllerGetOptionsV1(): CancelablePromise<PickerOptionsResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/recommendation/picker/options',
        });
    }
    /**
     * @param requestBody
     * @returns PickerCountResponseDto
     * @throws ApiError
     */
    public static recommendationPickerControllerCountV1(
        requestBody: PickerFiltersDto,
    ): CancelablePromise<PickerCountResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/recommendation/picker/count',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns PickerDrawResponseDto
     * @throws ApiError
     */
    public static recommendationPickerControllerDrawV1(
        requestBody: PickerFiltersDto,
    ): CancelablePromise<PickerDrawResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/recommendation/picker/draw',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns PickerDuelResponseDto
     * @throws ApiError
     */
    public static recommendationPickerControllerDuelV1(
        requestBody: PickerFiltersDto,
    ): CancelablePromise<PickerDuelResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/recommendation/picker/duel',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns PickerDailyResponseDto
     * @throws ApiError
     */
    public static recommendationPickerControllerDailyV1(): CancelablePromise<PickerDailyResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/recommendation/picker/daily',
        });
    }
    /**
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static recommendationPickerControllerSnoozeV1(
        requestBody: PickerSnoozeRequestDto,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/recommendation/picker/snooze',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns PickerSuggestionDto
     * @throws ApiError
     */
    public static recommendationPickerControllerSuggestionV1(
        requestBody: PickerSuggestionRequestDto,
    ): CancelablePromise<PickerSuggestionDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/recommendation/picker/suggestion',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
