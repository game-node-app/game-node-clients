/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CreateLibraryViewDto } from '../models/CreateLibraryViewDto';
import type { LibraryView } from '../models/LibraryView';
import type { UpdateLibraryViewDto } from '../models/UpdateLibraryViewDto';
import type { UpdateLibraryViewOrderDto } from '../models/UpdateLibraryViewOrderDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class LibraryViewsService {
    /**
     * @returns LibraryView
     * @throws ApiError
     */
    public static libraryViewsControllerFindOwnV1(): CancelablePromise<Array<LibraryView>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/libraries/views',
        });
    }
    /**
     * @param requestBody
     * @returns LibraryView
     * @throws ApiError
     */
    public static libraryViewsControllerCreateV1(
        requestBody: CreateLibraryViewDto,
    ): CancelablePromise<LibraryView> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/libraries/views',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param requestBody
     * @returns void
     * @throws ApiError
     */
    public static libraryViewsControllerSaveOrderV1(
        requestBody: UpdateLibraryViewOrderDto,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/v1/libraries/views/order',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns LibraryView
     * @throws ApiError
     */
    public static libraryViewsControllerUpdateV1(
        id: string,
        requestBody: UpdateLibraryViewDto,
    ): CancelablePromise<LibraryView> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/v1/libraries/views/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static libraryViewsControllerDeleteV1(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/libraries/views/{id}',
            path: {
                'id': id,
            },
        });
    }
}
