/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureCropDto } from './CaptureCropDto';
import type { CaptureResponseDto } from './CaptureResponseDto';
export type ShowcaseSlotResponseDto = {
    /**
     * Zero-based slot position
     */
    position: number;
    capture: CaptureResponseDto;
    crop?: CaptureCropDto | null;
};

