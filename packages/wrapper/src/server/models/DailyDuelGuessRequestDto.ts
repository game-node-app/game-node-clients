/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type DailyDuelGuessRequestDto = {
    /**
     * The guessed game, or `null` to skip. Ignored with `hint`.
     */
    gameId?: number | null;
    /**
     * The game being played, so a late request can't count on the next one.
     */
    round: number;
    /**
     * Specs only: reveals a column at the cost of an attempt.
     */
    hint?: boolean;
};

