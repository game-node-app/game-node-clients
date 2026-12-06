/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Collection } from './Collection';
import type { CollectionEntryListItemGameDto } from './CollectionEntryListItemGameDto';
import type { CollectionEntryToCollection } from './CollectionEntryToCollection';
import type { GamePlatform } from './GamePlatform';
import type { Library } from './Library';
export type CollectionEntryListItemDto = {
    /**
     * Collections this entry belongs to
     */
    collections: Array<Collection>;
    visibility: CollectionEntryListItemDto.visibility;
    game: CollectionEntryListItemGameDto;
    rating: number | null;
    playtimeSeconds: number;
    id: string;
    gameId: number;
    /**
     * The platforms on which the user owns the game.
     */
    ownedPlatforms: Array<GamePlatform>;
    collectionsMap: Array<CollectionEntryToCollection>;
    isFavorite: boolean;
    isJournalPrivate: boolean;
    status: CollectionEntryListItemDto.status;
    library: Library;
    libraryUserId: string;
    finishedAt: string | null;
    startedAt: string | null;
    droppedAt: string | null;
    plannedAt: string | null;
    createdAt: string;
    updatedAt: string;
};
export namespace CollectionEntryListItemDto {
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
    export enum status {
        PLAYING = 'playing',
        FINISHED = 'finished',
        PLANNED = 'planned',
        DROPPED = 'dropped',
        ONGOING = 'ongoing',
    }
}

