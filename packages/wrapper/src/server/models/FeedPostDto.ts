/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureAuthorSummaryDto } from './CaptureAuthorSummaryDto';
import type { CaptureGameSummaryDto } from './CaptureGameSummaryDto';
import type { CaptureResponseDto } from './CaptureResponseDto';
export type FeedPostDto = {
    id: string;
    content: string;
    profileUserId: string;
    gameId: number;
    createdAt: string;
    author?: CaptureAuthorSummaryDto | null;
    game?: CaptureGameSummaryDto | null;
    playtimeMinutesAtPost?: number | null;
    captures: Array<CaptureResponseDto>;
    likesCount: number;
    commentsCount: number;
    isLiked: boolean;
    /**
     * Up to two people the viewer follows who liked it
     */
    likedByFollowing: Array<CaptureAuthorSummaryDto>;
};

