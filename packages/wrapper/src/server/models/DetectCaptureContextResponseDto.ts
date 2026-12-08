/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureGameSummaryDto } from './CaptureGameSummaryDto';
import type { DetectedCaptureFileDto } from './DetectedCaptureFileDto';
export type DetectCaptureContextResponseDto = {
    files: Array<DetectedCaptureFileDto>;
    quickSuggestions: Array<CaptureGameSummaryDto>;
};

