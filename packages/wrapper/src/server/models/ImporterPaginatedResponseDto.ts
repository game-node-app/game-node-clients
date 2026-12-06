/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ImporterResponseItemDto } from './ImporterResponseItemDto';
import type { ImporterSummaryDto } from './ImporterSummaryDto';
import type { PaginationInfo } from './PaginationInfo';
export type ImporterPaginatedResponseDto = {
    summary?: ImporterSummaryDto;
    data: Array<ImporterResponseItemDto>;
    pagination: PaginationInfo;
};

