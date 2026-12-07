/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureProcessingItemDto } from './CaptureProcessingItemDto';
export type CaptureProcessingStatusResponseDto = {
    processing: Array<CaptureProcessingItemDto>;
    failed: Array<CaptureProcessingItemDto>;
    processingCount: number;
    failedCount: number;
    maxProcessing: number;
};

