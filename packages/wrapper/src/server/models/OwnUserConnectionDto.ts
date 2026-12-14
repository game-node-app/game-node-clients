/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Collection } from './Collection';
export type OwnUserConnectionDto = {
    unprocessedCount?: number;
    lastSyncedAt?: string | null;
    lastSyncOutcome?: OwnUserConnectionDto.lastSyncOutcome;
    authStatus: OwnUserConnectionDto.authStatus;
    isImporterViable: boolean;
    isImporterWatchViable: boolean;
    isPlaytimeImportViable: boolean;
    isAchievementImportViable: boolean;
    id: number;
    type: OwnUserConnectionDto.type;
    profileUserId: string;
    sourceUserId: string;
    sourceUsername: string;
    isAutoImportEnabled: boolean;
    autoImportCollection: Collection | null;
    autoImportCollectionId: string | null;
};
export namespace OwnUserConnectionDto {
    export enum lastSyncOutcome {
        UNKNOWN = 'unknown',
        COMPLETE = 'complete',
        EMPTY = 'empty',
        UNSUPPORTED = 'unsupported',
        UNAVAILABLE = 'unavailable',
        THROTTLED = 'throttled',
        INCOMPLETE = 'incomplete',
        FAILED = 'failed',
        REAUTH_REQUIRED = 'reauth_required',
    }
    export enum authStatus {
        CONNECTED = 'connected',
        REAUTH_REQUIRED = 'reauth_required',
    }
    export enum type {
        STEAM = 'steam',
        PSN = 'psn',
        XBOX = 'xbox',
        EPICGAMES = 'epicgames',
        NINTENDO = 'nintendo',
        GOG = 'gog',
        AMAZONGAMES = 'amazongames',
        RETROACHIEVEMENTS = 'retroachievements',
    }
}

