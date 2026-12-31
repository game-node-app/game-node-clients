/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { DailyDuelOpponentDto } from './DailyDuelOpponentDto';
import type { DailyPlayStateDto } from './DailyPlayStateDto';
export type DailyDuelDto = {
    mode: DailyDuelDto.mode;
    id: string;
    status: DailyDuelDto.status;
    /**
     * To read the other times against, whatever the device clock says.
     */
    serverTime: string;
    isHost: boolean;
    joined: boolean;
    ready: boolean;
    opponent: DailyDuelOpponentDto | null;
    /**
     * The viewer isn't in the match and may join it.
     */
    open: boolean;
    hostId: string;
    expiresAt: string | null;
    startsAt: string | null;
    endsAt: string | null;
    /**
     * Games in the match.
     */
    total: number;
    /**
     * The viewer's games so far, the last one being played; all of them once over.
     */
    rounds: Array<DailyPlayStateDto>;
    winnerId: string | null;
    reason: DailyDuelDto.reason | null;
};
export namespace DailyDuelDto {
    export enum mode {
        COVER = 'cover',
        ARTWORK = 'artwork',
        KEYWORDS = 'keywords',
        SPECS = 'specs',
    }
    export enum status {
        FINISHED = 'finished',
        ACTIVE = 'active',
        WAITING = 'waiting',
        CANCELLED = 'cancelled',
    }
    export enum reason {
        TIME = 'time',
        FORFEIT = 'forfeit',
        SOLVED = 'solved',
    }
}

