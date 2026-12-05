/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { FindTranslationsRequestDto } from '../models/FindTranslationsRequestDto';
import type { TranslationPreferencesResponseDto } from '../models/TranslationPreferencesResponseDto';
import type { TranslationResponseDto } from '../models/TranslationResponseDto';
import type { UpdateTranslationPreferencesDto } from '../models/UpdateTranslationPreferencesDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class TranslationsService {
    /**
     * @param requestBody
     * @returns TranslationResponseDto
     * @throws ApiError
     */
    public static translationControllerFindTranslationsV1(
        requestBody: FindTranslationsRequestDto,
    ): CancelablePromise<Array<TranslationResponseDto>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/translations',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns TranslationPreferencesResponseDto
     * @throws ApiError
     */
    public static translationControllerGetPreferencesV1(): CancelablePromise<TranslationPreferencesResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/translations/preferences',
        });
    }
    /**
     * @param requestBody
     * @returns TranslationPreferencesResponseDto
     * @throws ApiError
     */
    public static translationControllerUpdatePreferencesV1(
        requestBody: UpdateTranslationPreferencesDto,
    ): CancelablePromise<TranslationPreferencesResponseDto> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/v1/translations/preferences',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
