/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Game } from './Game';
export type GameReleaseCalendarDayDto = {
    /**
     * YYYY-MM-DD
     */
    date: string;
    /**
     * Every release of the day, not only the ones in `games`.
     */
    count: number;
    /**
     * The day's first releases, in the order of the `upcoming` collection.
     */
    games: Array<Game>;
};

