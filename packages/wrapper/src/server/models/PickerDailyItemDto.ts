/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type PickerDailyItemDto = {
    gameId: number;
    ttbMainSeconds: number | null;
    /**
     * Platforms owned in the library entry, e.g. `["PC", "PS5"]`; for a game outside the
     * library, the platforms it was released for.
     */
    platformAbbreviations: Array<string>;
    /**
     * `plannedAt`, falling back to the entry's `createdAt`, ISO 8601.
     * Null for a game outside the library.
     */
    plannedAt: string | null;
    kind: PickerDailyItemDto.kind;
    similarGameId?: number;
    similarGameName?: string;
    rating?: number;
};
export namespace PickerDailyItemDto {
    export enum kind {
        SHORT_SESSION = 'short_session',
        LONGEST_QUEUED = 'longest_queued',
        MATCHES_YOU = 'matches_you',
    }
}

