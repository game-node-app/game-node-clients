/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type PickerReasonDto = {
    type: PickerReasonDto.type;
    since?: string;
    playtime?: PickerReasonDto.playtime;
    similarGameId?: number;
    similarGameName?: string;
    /**
     * The user's rating of the similar game; absent when it was only finished or favorited.
     */
    rating?: number;
    /**
     * Followed users that finished the game.
     */
    count?: number;
    averageRating?: number | null;
};
export namespace PickerReasonDto {
    export enum type {
        QUEUED = 'queued',
        FITS_PLAYTIME = 'fits_playtime',
        SIMILAR = 'similar',
        FRIENDS_FINISHED = 'friends_finished',
    }
    export enum playtime {
        ANY = 'any',
        SHORT = 'short',
        MEDIUM = 'medium',
        LONG = 'long',
    }
}

