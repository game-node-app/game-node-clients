/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ReportCaptureDto = {
    category: ReportCaptureDto.category;
    reason?: string;
};
export namespace ReportCaptureDto {
    export enum category {
        SPAM = 'spam',
        SPOILER = 'spoiler',
        SENSITIVE = 'sensitive',
        PERSONAL = 'personal',
        OTHER = 'other',
    }
}

