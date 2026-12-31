/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type HandleReportRequestDto = {
    contentAction: HandleReportRequestDto.contentAction;
    userAction: HandleReportRequestDto.userAction;
    /**
     * Profile parts to clear. Required when removing from a reported profile, rejected otherwise.
     */
    profileFields?: Array<'bio' | 'avatar' | 'banner' | 'username'>;
    /**
     * Plain text shown to the author in the moderation notification. Rejected for a dismissal, which sends none.
     */
    authorMessage?: string;
};
export namespace HandleReportRequestDto {
    export enum contentAction {
        KEEP = 'keep',
        REMOVE = 'remove',
    }
    export enum userAction {
        NONE = 'none',
        ALERT = 'alert',
        SUSPEND = 'suspend',
        BAN = 'ban',
    }
}

