/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReportTargetSnapshotDto } from './ReportTargetSnapshotDto';
export type ReportQueueEntryDto = {
    /**
     * Id of the representative report.
     */
    id: number;
    reportCount: number;
    sourceType: ReportQueueEntryDto.sourceType;
    targetId: string;
    /**
     * Null only for reports filed before snapshots were stored.
     */
    targetSnapshot: ReportTargetSnapshotDto | null;
    /**
     * Author of the reported content.
     */
    targetProfileUserId: string;
    category: ReportQueueEntryDto.category;
    reason: string | null;
    /**
     * User who filed the representative report.
     */
    profileUserId: string;
    isClosed: boolean;
    createdAt: string;
};
export namespace ReportQueueEntryDto {
    export enum sourceType {
        REVIEW = 'review',
        PROFILE = 'profile',
        POST = 'post',
        REVIEW_COMMENT = 'review_comment',
        ACTIVITY_COMMENT = 'activity_comment',
        POST_COMMENT = 'post_comment',
        CAPTURE = 'capture',
        CAPTURE_COMMENT = 'capture_comment',
    }
    export enum category {
        SPAM = 'spam',
        PERSONAL = 'personal',
        NUDITY = 'nudity',
        SPOILER = 'spoiler',
        SENSITIVE = 'sensitive',
        OTHER = 'other',
    }
}

