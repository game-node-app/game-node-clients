/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CompleteOnboardingDto } from '../models/CompleteOnboardingDto';
import type { OnboardingCompletionDto } from '../models/OnboardingCompletionDto';
import type { OnboardingGamesDto } from '../models/OnboardingGamesDto';
import type { OnboardingGamesResultDto } from '../models/OnboardingGamesResultDto';
import type { OnboardingStateDto } from '../models/OnboardingStateDto';
import type { UpdateOnboardingDto } from '../models/UpdateOnboardingDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class OnboardingService {
    /**
     * @returns OnboardingStateDto
     * @throws ApiError
     */
    public static onboardingControllerFindStateV1(): CancelablePromise<OnboardingStateDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/onboarding',
        });
    }
    /**
     * @param requestBody
     * @returns OnboardingStateDto
     * @throws ApiError
     */
    public static onboardingControllerUpdateV1(
        requestBody: UpdateOnboardingDto,
    ): CancelablePromise<OnboardingStateDto> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/v1/onboarding',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns OnboardingGamesResultDto
     * @throws ApiError
     */
    public static onboardingControllerSaveGamesV1(
        requestBody: OnboardingGamesDto,
    ): CancelablePromise<OnboardingGamesResultDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/onboarding/games',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns OnboardingCompletionDto
     * @throws ApiError
     */
    public static onboardingControllerCompleteV1(
        requestBody: CompleteOnboardingDto,
    ): CancelablePromise<OnboardingCompletionDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/onboarding/complete',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
