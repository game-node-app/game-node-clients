/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type CreateCommentDto = {
    /**
     * UUID of the target entity. Comments can only be attributed to
     * UUID based entities.
     */
    sourceId: string;
    sourceType: CreateCommentDto.sourceType;
    content: string;
    childOf?: string;
    /**
     * Comment of the `childOf` thread being answered, when it is itself a reply.
     * The thread stays one level deep; this only decides who is notified.
     */
    replyToId?: string;
};
export namespace CreateCommentDto {
    export enum sourceType {
        REVIEW = 'review',
        ACTIVITY = 'activity',
        POST = 'post',
    }
}

