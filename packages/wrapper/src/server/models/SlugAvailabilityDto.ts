/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type SlugAvailabilityDto = {
    /**
     * False for a taken or reserved address; an out-of-rule length is reported as invalid.
     */
    available: boolean;
    /**
     * Normalised username; null when it has no latin characters.
     */
    slug: string | null;
    reason: SlugAvailabilityDto.reason | null;
};
export namespace SlugAvailabilityDto {
    export enum reason {
        TAKEN = 'taken',
        RESERVED = 'reserved',
        INVALID = 'invalid',
    }
}

