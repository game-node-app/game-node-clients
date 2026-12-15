/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Profile } from './Profile';
import type { ReviewFeedAuthorContextDto } from './ReviewFeedAuthorContextDto';
import type { ReviewFeedGameDto } from './ReviewFeedGameDto';
export type ReviewFeedItemDto = {
    id: string;
    content: string | null;
    rating: number;
    gameId: number;
    profileUserId: string;
    profile: Profile;
    game: ReviewFeedGameDto;
    /**
     * Author's library context, omitted when the viewer cannot see the entry.
     */
    authorContext: ReviewFeedAuthorContextDto | null;
    createdAt: string;
    updatedAt: string;
    statisticsTargetId: number | null;
};

