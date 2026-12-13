/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type OnboardingGamesResultDto = {
    /**
     * Games created or changed by this request.
     */
    savedCount: number;
    /**
     * Games in the user's library after the request.
     */
    totalGames: number;
    /**
     * Entries this call created. The client may only undo these; the rest was already in the library.
     */
    createdGameIds: Array<number>;
};

