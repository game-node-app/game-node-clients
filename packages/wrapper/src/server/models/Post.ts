/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureResponseDto } from './CaptureResponseDto';
import type { Game } from './Game';
import type { Profile } from './Profile';
import type { StatisticsTarget } from './StatisticsTarget';
export type Post = {
    /**
     * Public captures attached to the post, in position order
     */
    captures?: Array<CaptureResponseDto>;
    id: string;
    /**
     * The post HTML content
     */
    content: string;
    profile: Profile;
    profileUserId: string;
    game: Game;
    gameId: number;
    statisticsTarget: StatisticsTarget | null;
    statisticsTargetId: number | null;
    /**
     * Author's total playtime for the game, in minutes, when the post was created.
     */
    playtimeMinutesAtPost: number | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
};

