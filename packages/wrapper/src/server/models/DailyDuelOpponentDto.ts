/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type DailyDuelOpponentDto = {
    /**
     * How each game they finished ended, in order.
     */
    results: Array<'in_progress' | 'won' | 'lost'>;
    userId: string;
    ready: boolean;
    /**
     * Set while they are away from a running match.
     */
    forfeitAt: string | null;
};

