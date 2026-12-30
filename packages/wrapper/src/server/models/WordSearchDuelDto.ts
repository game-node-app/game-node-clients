/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { WordSearchDuelEffectDto } from './WordSearchDuelEffectDto';
import type { WordSearchDuelOpponentDto } from './WordSearchDuelOpponentDto';
import type { WordSearchDuelWordDto } from './WordSearchDuelWordDto';
export type WordSearchDuelDto = {
    id: string;
    status: WordSearchDuelDto.status;
    serverTime: string;
    isHost: boolean;
    joined: boolean;
    ready: boolean;
    opponent: WordSearchDuelOpponentDto | null;
    open: boolean;
    hostId: string;
    expiresAt?: string | null;
    startsAt: string | null;
    endsAt: string | null;
    theme: string | null;
    rows: Array<string>;
    words: Array<WordSearchDuelWordDto>;
    hand: Array<'fog' | 'hint' | 'freeze' | 'blank' | 'shield' | 'shuffle' | 'antidote' | 'compass' | 'spin' | 'mirror'>;
    cooldownUntil: string | null;
    effect: WordSearchDuelEffectDto | null;
    shielded: boolean;
    blockedAt: string | null;
    winnerId: string | null;
    reason: WordSearchDuelDto.reason | null;
    mirrored: boolean;
    reflectedAt: string | null;
    penaltyUntil: string | null;
    difficulty: WordSearchDuelDto.difficulty;
    size: number;
};
export namespace WordSearchDuelDto {
    export enum status {
        WAITING = 'waiting',
        ACTIVE = 'active',
        FINISHED = 'finished',
        CANCELLED = 'cancelled',
    }
    export enum reason {
        WORDS = 'words',
        TIME = 'time',
        FORFEIT = 'forfeit',
    }
    export enum difficulty {
        EASY = 'easy',
        MEDIUM = 'medium',
        HARD = 'hard',
    }
}

