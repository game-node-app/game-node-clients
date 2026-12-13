/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type HandleReportRequestDto = {
    contentAction: HandleReportRequestDto.contentAction;
    userAction: HandleReportRequestDto.userAction;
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

