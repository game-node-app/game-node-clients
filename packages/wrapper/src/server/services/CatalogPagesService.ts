/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CatalogGamesPaginatedResponseDto } from '../models/CatalogGamesPaginatedResponseDto';
import type { CompanyDetailsResponseDto } from '../models/CompanyDetailsResponseDto';
import type { FranchiseDetailsResponseDto } from '../models/FranchiseDetailsResponseDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CatalogPagesService {
    /**
     * @param id
     * @returns CompanyDetailsResponseDto
     * @throws ApiError
     */
    public static gameCatalogPagesControllerGetCompanyDetailsV1(
        id: number,
    ): CancelablePromise<CompanyDetailsResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/companies/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param role Company role a game matches; either role when omitted.
     * @param offset
     * @param limit
     * @returns CatalogGamesPaginatedResponseDto
     * @throws ApiError
     */
    public static gameCatalogPagesControllerGetCompanyGamesV1(
        id: number,
        role: 'developer' | 'publisher' | 'any' = 'any',
        offset?: number,
        limit: number = 20,
    ): CancelablePromise<CatalogGamesPaginatedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/companies/{id}/games',
            path: {
                'id': id,
            },
            query: {
                'role': role,
                'offset': offset,
                'limit': limit,
            },
        });
    }
    /**
     * @param id
     * @returns FranchiseDetailsResponseDto
     * @throws ApiError
     */
    public static gameCatalogPagesControllerGetFranchiseDetailsV1(
        id: number,
    ): CancelablePromise<FranchiseDetailsResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/franchises/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param offset
     * @param limit
     * @returns CatalogGamesPaginatedResponseDto
     * @throws ApiError
     */
    public static gameCatalogPagesControllerGetFranchiseGamesV1(
        id: number,
        offset?: number,
        limit: number = 20,
    ): CancelablePromise<CatalogGamesPaginatedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/game/franchises/{id}/games',
            path: {
                'id': id,
            },
            query: {
                'offset': offset,
                'limit': limit,
            },
        });
    }
}
