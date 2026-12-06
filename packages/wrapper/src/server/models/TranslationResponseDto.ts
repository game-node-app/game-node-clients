/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type TranslationResponseDto = {
    sourceId: string;
    /**
     * Detected BCP-47 code of the source text.
     */
    sourceLanguage: string;
    targetLocale: TranslationResponseDto.targetLocale;
    content: string;
};
export namespace TranslationResponseDto {
    export enum targetLocale {
        EN = 'en',
        PT_BR = 'pt-BR',
    }
}

