/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type SteamImportItemDto = {
    filename: string;
    publishedFileId: string;
    steamAppId: number;
    /**
     * Full-size JPEG on Steam's CDN
     */
    imageUrl: string;
    thumbnailUrl?: string | null;
    width?: number | null;
    height?: number | null;
    sizeBytes?: number | null;
    caption?: string | null;
    isSpoiler: boolean;
    /**
     * True when this profile already imported the screenshot
     */
    alreadyImported: boolean;
    gameId?: number | null;
    gameName?: string | null;
    gameCoverUrl?: string | null;
    capturedAt?: string | null;
    playtimeMinutes?: number | null;
    achievementName?: string | null;
};

