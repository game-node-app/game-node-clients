/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { FeedHighlightsResponseDto } from '../models/FeedHighlightsResponseDto';
import type { FeedResponseDto } from '../models/FeedResponseDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class FeedService {
    /**
     * @param criteria `following` limits the feed to the viewer and followed profiles
     * @param limit
     * @param cursor Opaque keyset cursor returned by the previous page's `nextCursor`
     * @param postId Pin this live post first on page 1 and exclude it from scans
     * @returns FeedResponseDto
     * @throws ApiError
     */
    public static feedControllerGetFeedV1(
        criteria: 'all' | 'following' = 'all',
        limit: number = 10,
        cursor?: string,
        postId?: string,
    ): CancelablePromise<FeedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/feed',
            query: {
                'criteria': criteria,
                'limit': limit,
                'cursor': cursor,
                'postId': postId,
            },
        });
    }
    /**
     * Only posts, with the same items as the feed: game discussion and profile.
     * @param limit
     * @param cursor Opaque keyset cursor returned by the previous page's `nextCursor`
     * @param gameId Posts about this game
     * @param profileUserId Posts by this profile
     * @returns FeedResponseDto
     * @throws ApiError
     */
    public static feedControllerGetPostsV1(
        limit: number = 10,
        cursor?: string,
        gameId?: number,
        profileUserId?: string,
    ): CancelablePromise<FeedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/feed/posts',
            query: {
                'limit': limit,
                'cursor': cursor,
                'gameId': gameId,
                'profileUserId': profileUserId,
            },
        });
    }
    /**
     * Featured games and recent authors, the same on every page of the feed.
     * @param criteria `following` limits the feed to the viewer and followed profiles
     * @returns FeedHighlightsResponseDto
     * @throws ApiError
     */
    public static feedControllerGetHighlightsV1(
        criteria: 'all' | 'following' = 'all',
    ): CancelablePromise<FeedHighlightsResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/feed/highlights',
            query: {
                'criteria': criteria,
            },
        });
    }
}
