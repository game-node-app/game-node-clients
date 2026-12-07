/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type CaptureUploadAcceptedDto = {
    id: string;
    processingStatus: CaptureUploadAcceptedDto.processingStatus;
    originalFilename?: string | null;
    /**
     * Original upload size
     */
    sizeBytes: number;
};
export namespace CaptureUploadAcceptedDto {
    export enum processingStatus {
        PROCESSING = 'processing',
    }
}

