/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type PickerSuggestionRequestDto = {
    gameId: number;
    playtime?: PickerSuggestionRequestDto.playtime;
};
export namespace PickerSuggestionRequestDto {
    export enum playtime {
        ANY = 'any',
        SHORT = 'short',
        MEDIUM = 'medium',
        LONG = 'long',
    }
}

