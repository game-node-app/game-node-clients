/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type FindTranslationsRequestDto = {
    sourceType: FindTranslationsRequestDto.sourceType;
    /**
     * 1-50 source ids matching sourceType.
     */
    sourceIds: Array<string>;
    targetLocale: FindTranslationsRequestDto.targetLocale;
};
export namespace FindTranslationsRequestDto {
    export enum sourceType {
        REVIEW = 'review',
        POST = 'post',
        REVIEW_COMMENT = 'review_comment',
        ACTIVITY_COMMENT = 'activity_comment',
        POST_COMMENT = 'post_comment',
        PROFILE_BIO = 'profile_bio',
        COLLECTION_DESCRIPTION = 'collection_description',
    }
    export enum targetLocale {
        EN = 'en',
        PT_BR = 'pt-BR',
    }
}

