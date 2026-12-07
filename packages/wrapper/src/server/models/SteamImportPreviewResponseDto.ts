/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { SteamImportItemDto } from './SteamImportItemDto';
export type SteamImportPreviewResponseDto = {
    connected: boolean;
    steamUsername?: string | null;
    items: Array<SteamImportItemDto>;
    message?: string | null;
    /**
     * Echoes the requested page
     */
    page: number;
    /**
     * Public screenshots on the profile
     */
    totalCount: number;
    hasNextPage: boolean;
};

