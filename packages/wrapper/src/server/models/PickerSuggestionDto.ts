/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { PickerReasonDto } from './PickerReasonDto';
export type PickerSuggestionDto = {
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
    reasons: Array<PickerReasonDto>;
};

