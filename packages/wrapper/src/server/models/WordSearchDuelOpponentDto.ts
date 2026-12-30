/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type WordSearchDuelOpponentDto = {
    userId: string;
    ready: boolean;
    found: number;
    cards: number;
    /**
     * Set while they are away from a running match.
     */
    forfeitAt: string | null;
};

