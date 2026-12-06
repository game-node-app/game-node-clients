/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type ImporterBatchStatusRequestDto = {
    source: ImporterBatchStatusRequestDto.source;
    externalGameIds?: Array<number>;
    status: ImporterBatchStatusRequestDto.status;
    applyToAll?: boolean;
    excludeExternalGameIds?: Array<number>;
};
export namespace ImporterBatchStatusRequestDto {
    export enum source {
        STEAM = 'steam',
        PSN = 'psn',
        XBOX = 'xbox',
        EPICGAMES = 'epicgames',
        NINTENDO = 'nintendo',
        GOG = 'gog',
        AMAZONGAMES = 'amazongames',
    }
    export enum status {
        PROCESSED = 'processed',
        IGNORED = 'ignored',
    }
}

