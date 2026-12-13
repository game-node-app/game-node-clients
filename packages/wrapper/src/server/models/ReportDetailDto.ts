/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ReportTargetReportDto } from './ReportTargetReportDto';
import type { ReportTargetSnapshotDto } from './ReportTargetSnapshotDto';
export type ReportDetailDto = {
    id: number;
    sourceType: ReportDetailDto.sourceType;
    targetId: string;
    /**
     * Author of the reported content.
     */
    targetProfileUserId: string;
    targetSnapshot: ReportTargetSnapshotDto | null;
    /**
     * Whether the reported content still exists; false for deleted content and migrated lost-* targets.
     */
    contentExists: boolean;
    isClosed: boolean;
    contentAction: ReportDetailDto.contentAction | null;
    userAction: ReportDetailDto.userAction | null;
    /**
     * Staff member who closed the reports.
     */
    closeProfileUserId: string | null;
    /**
     * When the decision was recorded; null while open.
     */
    decidedAt: string | null;
    /**
     * Every report on the same target with the same open or closed state.
     */
    reports: Array<ReportTargetReportDto>;
};
export namespace ReportDetailDto {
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
    export enum contentAction {
        KEEP = 'keep',
        REMOVE = 'remove',
    }
    export enum userAction {
        NONE = 'none',
        ALERT = 'alert',
        SUSPEND = 'suspend',
        BAN = 'ban',
    }
}

