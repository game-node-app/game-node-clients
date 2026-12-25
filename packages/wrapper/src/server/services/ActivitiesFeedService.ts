/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ActivitiesFeedPaginatedResponseDto } from '../models/ActivitiesFeedPaginatedResponseDto';
import type { ActivityGroupsResponseDto } from '../models/ActivityGroupsResponseDto';
import type { ActivityHighlightsResponseDto } from '../models/ActivityHighlightsResponseDto';
import type { Object } from '../models/Object';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ActivitiesFeedService {
    /**
     * @param criteria
     * @param offset
     * @param limit
     * @param orderBy
     * @returns ActivitiesFeedPaginatedResponseDto
     * @throws ApiError
     */
    public static activitiesFeedControllerBuildActivitiesFeedV1(
        criteria: 'following' | 'all',
        offset?: number,
        limit: number = 20,
        orderBy?: Object,
    ): CancelablePromise<ActivitiesFeedPaginatedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/activities/feed',
            query: {
                'criteria': criteria,
                'offset': offset,
                'limit': limit,
                'orderBy': orderBy,
            },
        });
    }
    /**
     * Activities grouped by person, kind and day. Not cached: a new activity shows at once.
     * @param criteria
     * @param limit Groups per page
     * @param cursor Opaque keyset cursor returned by the previous page's `nextCursor`
     * @param timeZone IANA time zone of the viewer. A group never crosses a day of this zone; send the same value on every page
     * @returns ActivityGroupsResponseDto
     * @throws ApiError
     */
    public static activitiesFeedControllerFindGroupsV1(
        criteria: 'following' | 'all' = 'all',
        limit: number = 10,
        cursor?: string,
        timeZone: string = 'UTC',
    ): CancelablePromise<ActivityGroupsResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/activities/feed/groups',
            query: {
                'criteria': criteria,
                'limit': limit,
                'cursor': cursor,
                'timeZone': timeZone,
            },
        });
    }
    /**
     * @param criteria
     * @returns ActivityHighlightsResponseDto
     * @throws ApiError
     */
    public static activitiesFeedControllerFindHighlightsV1(
        criteria: 'following' | 'all' = 'all',
    ): CancelablePromise<ActivityHighlightsResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/activities/feed/highlights',
            query: {
                'criteria': criteria,
            },
        });
    }
}
