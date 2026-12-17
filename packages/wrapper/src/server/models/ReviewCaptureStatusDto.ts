/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ReviewCaptureStatusDto = {
    id: string;
    processingStatus: ReviewCaptureStatusDto.processingStatus;
};
export namespace ReviewCaptureStatusDto {
    export enum processingStatus {
        PROCESSING = 'processing',
        FAILED = 'failed',
    }
}

