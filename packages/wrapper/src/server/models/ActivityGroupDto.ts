/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ActivityResponseDto } from './ActivityResponseDto';
export type ActivityGroupDto = {
    /**
     * Oldest activity of the group: likes and comments belong to it, so they stay when newer activities join
     */
    id: string;
    /**
     * Calendar day of the group in the requested time zone
     */
    day: string;
    /**
     * Newest first; a preview when the group is large
     */
    activities: Array<ActivityResponseDto>;
    /**
     * Everything in the group: games added, achievements obtained, or activities for the other types
     */
    totalCount: number;
};

