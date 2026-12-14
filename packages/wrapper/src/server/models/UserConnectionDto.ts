/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Collection } from './Collection';
export type UserConnectionDto = {
    authStatus: UserConnectionDto.authStatus;
    isImporterViable: boolean;
    isImporterWatchViable: boolean;
    isPlaytimeImportViable: boolean;
    isAchievementImportViable: boolean;
    id: number;
    type: UserConnectionDto.type;
    profileUserId: string;
    sourceUserId: string;
    sourceUsername: string;
    isAutoImportEnabled: boolean;
    autoImportCollection: Collection | null;
    autoImportCollectionId: string | null;
};
export namespace UserConnectionDto {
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

