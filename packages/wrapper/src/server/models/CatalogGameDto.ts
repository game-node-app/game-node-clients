/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CatalogGameCoverDto } from './CatalogGameCoverDto';
export type CatalogGameDto = {
    id: number;
    name: string;
    slug: string;
    category: CatalogGameDto.category;
    status: CatalogGameDto.status;
    firstReleaseDate: string | null;
    cover: CatalogGameCoverDto | null;
    source: CatalogGameDto.source;
};
export namespace CatalogGameDto {
    export enum category {
        '_0' = 0,
        '_1' = 1,
        '_2' = 2,
        '_3' = 3,
        '_4' = 4,
        '_5' = 5,
        '_6' = 6,
        '_7' = 7,
        '_8' = 8,
        '_9' = 9,
        '_10' = 10,
        '_11' = 11,
        '_12' = 12,
        '_13' = 13,
        '_14' = 14,
    }
    export enum status {
        '_0' = 0,
        '_2' = 2,
        '_3' = 3,
        '_4' = 4,
        '_5' = 5,
        '_6' = 6,
        '_7' = 7,
        '_8' = 8,
    }
    export enum source {
        MYSQL = 'MYSQL',
        MANTICORE = 'MANTICORE',
    }
}

