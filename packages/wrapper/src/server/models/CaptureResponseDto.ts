/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CaptureAuthorSummaryDto } from './CaptureAuthorSummaryDto';
import type { CaptureCropDto } from './CaptureCropDto';
import type { CaptureGameSummaryDto } from './CaptureGameSummaryDto';
import type { PostCaptureUsageDto } from './PostCaptureUsageDto';
import type { ReviewCaptureUsageDto } from './ReviewCaptureUsageDto';
export type CaptureResponseDto = {
    id: string;
    profileUserId: string;
    gameId?: number | null;
    platformId?: number | null;
    platformLabel?: string | null;
    /**
     * Object key of the stored image
     */
    storageKey: string;
    /**
     * Renderable image URL (the storage key)
     */
    imageUrl: string;
    /**
     * Storage key of the link-preview JPEG (at most 1200px and 300 KB)
     */
    previewImageUrl?: string | null;
    originalFilename?: string | null;
    originalFormat: string;
    mimeType: string;
    /**
     * Stored file size in bytes
     */
    sizeBytes: number;
    width: number;
    height: number;
    capturedAt?: string | null;
    playtimeMinutesAtCapture?: number | null;
    playtimeSource?: string | null;
    achievementName?: string | null;
    achievementUnlockedOffsetMinutes?: number | null;
    caption?: string | null;
    moments: Array<'landscape' | 'boss' | 'photo_mode' | 'build' | 'achievement' | 'funny' | 'endgame'>;
    crop?: CaptureCropDto | null;
    /**
     * Six dominant colors as `#RRGGBB`
     */
    palette: Array<string>;
    isSpoiler: boolean;
    spoilerThresholdMinutes?: number | null;
    communitySpoilerFlags: number;
    visibility: CaptureResponseDto.visibility;
    source: CaptureResponseDto.source;
    detectionNote?: string | null;
    likesCount: number;
    commentsCount: number;
    /**
     * Only the capture's owner sees this; null for everyone else
     */
    savesCount: number | null;
    createdAt: string;
    updatedAt: string;
    game?: CaptureGameSummaryDto | null;
    author?: CaptureAuthorSummaryDto | null;
    isLikedByViewer: boolean;
    /**
     * Up to two people the viewer follows who liked it; only in the feed
     */
    likedByFollowing?: Array<CaptureAuthorSummaryDto>;
    isSavedByViewer: boolean;
    isPinnedInShowcase: boolean;
    /**
     * True when the viewer still has to reveal a spoiler before seeing the image
     */
    viewerShouldBlur: boolean;
    /**
     * Viewer's playtime in the game, so spoiler thresholds can be compared
     */
    viewerPlaytimeMinutes?: number | null;
    hasViewerFlaggedSpoiler: boolean;
    /**
     * Owner-only reviews that reference this capture, latest review first
     */
    reviewUsages?: Array<ReviewCaptureUsageDto>;
    /**
     * Owner-only live posts that reference this capture, newest post first
     */
    postUsages?: Array<PostCaptureUsageDto>;
    /**
     * Owner-only: uploaded for a post that is not published yet; the post publishes it without `makeCapturesPublic`
     */
    isAwaitingPost?: boolean;
};
export namespace CaptureResponseDto {
    export enum visibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
    export enum source {
        UPLOAD = 'upload',
        STEAM_PUBLIC = 'steam_public',
        CONSOLE = 'console',
        MOBILE = 'mobile',
    }
}

