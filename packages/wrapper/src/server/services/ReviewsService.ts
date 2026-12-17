/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CreateReviewDto } from '../models/CreateReviewDto';
import type { FindAllReviewsByIdDto } from '../models/FindAllReviewsByIdDto';
import type { FindReviewPaginatedDto } from '../models/FindReviewPaginatedDto';
import type { GameReviewsFeedResponseDto } from '../models/GameReviewsFeedResponseDto';
import type { Object } from '../models/Object';
import type { ProfileReviewsFeedResponseDto } from '../models/ProfileReviewsFeedResponseDto';
import type { Review } from '../models/Review';
import type { ReviewFeedPaginatedResponseDto } from '../models/ReviewFeedPaginatedResponseDto';
import type { ReviewFeedSummaryDto } from '../models/ReviewFeedSummaryDto';
import type { ReviewScoreResponseDto } from '../models/ReviewScoreResponseDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ReviewsService {
    /**
     * @param requestBody
     * @returns any
     * @throws ApiError
     */
    public static reviewsControllerCreateOrUpdateV1(
        requestBody: CreateReviewDto,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/reviews',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param gameId
     * @returns Review
     * @throws ApiError
     */
    public static reviewsControllerFindOneByUserIdAndGameIdV1(
        id: string,
        gameId: number,
    ): CancelablePromise<Review> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews',
            query: {
                'id': id,
                'gameId': gameId,
            },
        });
    }
    /**
     * @param requestBody
     * @returns Review
     * @throws ApiError
     */
    public static reviewsControllerFindAllByIdV1(
        requestBody: FindAllReviewsByIdDto,
    ): CancelablePromise<Array<Review>> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/reviews/all',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param gameId
     * @returns ReviewScoreResponseDto
     * @throws ApiError
     */
    public static reviewsControllerGetScoreForGameIdV1(
        gameId: number,
    ): CancelablePromise<ReviewScoreResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews/score',
            query: {
                'gameId': gameId,
            },
        });
    }
    /**
     * @param criteria
     * @param rating
     * @param withContent
     * @param cursor
     * @param offset Legacy offset fallback for clients that do not send a cursor yet.
     * @param limit
     * @returns ReviewFeedPaginatedResponseDto
     * @throws ApiError
     */
    public static reviewsControllerFindFeedV1(
        criteria: 'all' | 'following' | 'trending' = 'all',
        rating?: number,
        withContent?: boolean,
        cursor?: string,
        offset?: number,
        limit: number = 30,
    ): CancelablePromise<ReviewFeedPaginatedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews/feed',
            query: {
                'criteria': criteria,
                'rating': rating,
                'withContent': withContent,
                'cursor': cursor,
                'offset': offset,
                'limit': limit,
            },
        });
    }
    /**
     * @returns ReviewFeedSummaryDto
     * @throws ApiError
     */
    public static reviewsControllerGetFeedSummaryV1(): CancelablePromise<ReviewFeedSummaryDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews/feed/summary',
        });
    }
    /**
     * @param id
     * @param sort
     * @param rating
     * @param withContent
     * @param cursor
     * @param limit
     * @returns GameReviewsFeedResponseDto
     * @throws ApiError
     */
    public static reviewsControllerFindGameFeedV1(
        id: number,
        sort: 'trending' | 'recent' | 'rating' = 'trending',
        rating?: number,
        withContent?: boolean,
        cursor?: string,
        limit: number = 20,
    ): CancelablePromise<GameReviewsFeedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews/game/{id}/feed',
            path: {
                'id': id,
            },
            query: {
                'sort': sort,
                'rating': rating,
                'withContent': withContent,
                'cursor': cursor,
                'limit': limit,
            },
        });
    }
    /**
     * @param userId
     * @param sort
     * @param rating
     * @param withContent
     * @param cursor
     * @param limit
     * @returns ProfileReviewsFeedResponseDto
     * @throws ApiError
     */
    public static reviewsControllerFindProfileFeedV1(
        userId: string,
        sort: 'recent' | 'rating' = 'recent',
        rating?: 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 4.5 | 5,
        withContent?: boolean,
        cursor?: string,
        limit: number = 20,
    ): CancelablePromise<ProfileReviewsFeedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews/profile/{userId}/feed',
            path: {
                'userId': userId,
            },
            query: {
                'sort': sort,
                'rating': rating,
                'withContent': withContent,
                'cursor': cursor,
                'limit': limit,
            },
        });
    }
    /**
     * @param userId
     * @param offset
     * @param limit
     * @param orderBy
     * @returns FindReviewPaginatedDto
     * @throws ApiError
     */
    public static reviewsControllerFindAllByUserIdV1(
        userId: string,
        offset?: number,
        limit: number = 20,
        orderBy?: Object,
    ): CancelablePromise<FindReviewPaginatedDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews/profile/{userId}',
            path: {
                'userId': userId,
            },
            query: {
                'offset': offset,
                'limit': limit,
                'orderBy': orderBy,
            },
        });
    }
    /**
     * @param id
     * @param offset
     * @param limit
     * @param orderBy
     * @returns FindReviewPaginatedDto
     * @throws ApiError
     */
    public static reviewsControllerFindAllByGameIdV1(
        id: number,
        offset?: number,
        limit: number = 20,
        orderBy?: Object,
    ): CancelablePromise<FindReviewPaginatedDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews/game/{id}',
            path: {
                'id': id,
            },
            query: {
                'offset': offset,
                'limit': limit,
                'orderBy': orderBy,
            },
        });
    }
    /**
     * @param id
     * @returns Review
     * @throws ApiError
     */
    public static reviewsControllerFindOneByIdV1(
        id: string,
    ): CancelablePromise<Review> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/reviews/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns any
     * @throws ApiError
     */
    public static reviewsControllerDeleteV1(
        id: string,
    ): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/reviews/{id}',
            path: {
                'id': id,
            },
        });
    }
}
