/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type PickerFiltersDto = {
    statuses?: Array<'planned' | 'playing' | 'dropped'>;
    /**
     * Restricts the draw to entries of this collection of the signed-in user.
     */
    collectionId?: string;
    /**
     * Main story time-to-beat: short <= 10h, medium 10-30h, long >= 30h. Unknown TTB only matches 'any'.
     */
    playtime?: PickerFiltersDto.playtime;
    /**
     * Entries owned on any of these platforms.
     */
    platformIds?: Array<number>;
    /**
     * Maps to IGDB genre/theme ids.
     */
    mood?: PickerFiltersDto.mood;
    /**
     * Games already shown to the user ("Sortear outro").
     */
    excludeGameIds?: Array<number>;
};
export namespace PickerFiltersDto {
    /**
     * Main story time-to-beat: short <= 10h, medium 10-30h, long >= 30h. Unknown TTB only matches 'any'.
     */
    export enum playtime {
        ANY = 'any',
        SHORT = 'short',
        MEDIUM = 'medium',
        LONG = 'long',
    }
    /**
     * Maps to IGDB genre/theme ids.
     */
    export enum mood {
        ANY = 'any',
        RELAX = 'relax',
        STORY = 'story',
        CHALLENGE = 'challenge',
        ACTION = 'action',
    }
}

