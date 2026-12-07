/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureAuthorSummaryDto } from './CaptureAuthorSummaryDto';
import type { CaptureGameSummaryDto } from './CaptureGameSummaryDto';
import type { CaptureResponseDto } from './CaptureResponseDto';
export type CaptureFeedGroupDto = {
    /**
     * Stable group key for the feed page
     */
    id: string;
    author: CaptureAuthorSummaryDto;
    game?: CaptureGameSummaryDto | null;
    createdAt: string;
    playtimeMinutesAtCapture?: number | null;
    captures: Array<CaptureResponseDto>;
};

