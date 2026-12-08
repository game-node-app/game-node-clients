/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureResponseDto } from './CaptureResponseDto';
export type CaptureAlbumItemResponseDto = {
    id: string;
    albumId: string;
    captureId: string;
    position: number;
    chapterTitle?: string | null;
    narrativeText?: string | null;
    createdAt: string;
    capture: CaptureResponseDto;
};

