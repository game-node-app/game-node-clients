/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ReportTargetReportDto = {
    id: number;
    /**
     * User who filed the report.
     */
    profileUserId: string;
    category: ReportTargetReportDto.category;
    reason: string | null;
    createdAt: string;
};
export namespace ReportTargetReportDto {
    export enum category {
        SPAM = 'spam',
        PERSONAL = 'personal',
        NUDITY = 'nudity',
        SPOILER = 'spoiler',
        SENSITIVE = 'sensitive',
        OTHER = 'other',
    }
}

