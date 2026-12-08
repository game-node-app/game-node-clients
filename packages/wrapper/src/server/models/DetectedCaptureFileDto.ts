/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type DetectedCaptureFileDto = {
    filename: string;
    gameId?: number | null;
    gameName?: string | null;
    gameCoverUrl?: string | null;
    platformLabel?: string | null;
    capturedAt?: string | null;
    playtimeMinutes?: number | null;
    achievementName?: string | null;
    detectionMethod: DetectedCaptureFileDto.detectionMethod;
};
export namespace DetectedCaptureFileDto {
    export enum detectionMethod {
        STEAM_FILENAME = 'steam_filename',
        TITLE_MATCH = 'title_match',
        UNRECOGNIZED = 'unrecognized',
    }
}

