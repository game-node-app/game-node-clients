/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureAuthorSummaryDto } from './CaptureAuthorSummaryDto';
export type CaptureCommentResponseDto = {
    id: string;
    captureId: string;
    profileUserId: string;
    content: string;
    createdAt: string;
    updatedAt: string;
    author?: CaptureAuthorSummaryDto | null;
};

