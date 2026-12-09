/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PickerCollectionOptionDto } from './PickerCollectionOptionDto';
import type { PickerPlatformOptionDto } from './PickerPlatformOptionDto';
import type { PickerStatusCountsDto } from './PickerStatusCountsDto';
export type PickerOptionsResponseDto = {
    plannedCount: number;
    statusCounts: PickerStatusCountsDto;
    collections: Array<PickerCollectionOptionDto>;
    platforms: Array<PickerPlatformOptionDto>;
};

