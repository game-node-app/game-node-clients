/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type PickerDailyItemDto = {
    gameId: number;
    ttbMainSeconds: number | null;
    /**
     * Platforms of this library entry, e.g. `["PC", "PS5"]`.
     */
    platformAbbreviations: Array<string>;
    /**
     * `plannedAt`, falling back to the entry's `createdAt`, ISO 8601.
     */
    plannedAt: string;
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

