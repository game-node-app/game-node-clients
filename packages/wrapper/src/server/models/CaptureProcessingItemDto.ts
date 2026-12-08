/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type CaptureProcessingItemDto = {
    id: string;
    originalFilename?: string | null;
    gameId?: number | null;
    processingStatus: CaptureProcessingItemDto.processingStatus;
    processingError?: CaptureProcessingItemDto.processingError | null;
    createdAt: string;
};
export namespace CaptureProcessingItemDto {
    export enum processingStatus {
        PROCESSING = 'processing',
        FAILED = 'failed',
    }
    export enum processingError {
        INVALID_IMAGE = 'invalid_image',
        PROCESSING_FAILED = 'processing_failed',
    }
}

