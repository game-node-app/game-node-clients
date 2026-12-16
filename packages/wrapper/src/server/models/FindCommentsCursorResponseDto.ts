/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ActivityCommentDto } from './ActivityCommentDto';
import type { PostCommentDto } from './PostCommentDto';
import type { ReviewCommentDto } from './ReviewCommentDto';
export type FindCommentsCursorResponseDto = {
    data: Array<(ReviewCommentDto | ActivityCommentDto | PostCommentDto)>;
    nextCursor: string | null;
    hasNextPage: boolean;
    totalItems: number;
};

