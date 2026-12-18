/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ProfileAvatar } from './ProfileAvatar';
import type { ProfileBanner } from './ProfileBanner';
import type { ProfileCoverCaptureResponseDto } from './ProfileCoverCaptureResponseDto';
import type { ProfileVideoResponseDto } from './ProfileVideoResponseDto';
import type { ProfileVideoUploadsResponseDto } from './ProfileVideoUploadsResponseDto';
import type { SupporterPreferencesResponseDto } from './SupporterPreferencesResponseDto';
export type ProfileResponseDto = {
    customCoverMode: ProfileResponseDto.customCoverMode;
    libraryVisibility: ProfileResponseDto.libraryVisibility;
    /**
     * The profile's GameNode staff/user roles; role 'user' means no staff badge.
     */
    roles: Array<'admin' | 'user' | 'mod' | 'editor'>;
    /**
     * Public profile address, also returned by GET /v1/profile/by-slug/:slug.
     */
    slug: string | null;
    /**
     * Equipped Guild cosmetic keys; permanent unlocks, independent of supporter status.
     */
    guildTitleKey: string | null;
    guildFrameKey: string | null;
    /**
     * Whether the current viewer may see this profile's library games.
     */
    canViewLibrary: boolean;
    /**
     * Whether the profile owner has supporter entitlement.
     */
    isSupporter: boolean;
    /**
     * Null while isSupporter is false.
     */
    supporterPreferences: SupporterPreferencesResponseDto | null;
    avatarVideo: ProfileVideoResponseDto | null;
    bannerVideo: ProfileVideoResponseDto | null;
    /**
     * Active cover capture chosen in the profile's showcase, when visible to the viewer.
     */
    coverCapture: ProfileCoverCaptureResponseDto | null;
    /**
     * Owner-only; absent from `GET /v1/profile/:id`.
     */
    videoUploads?: ProfileVideoUploadsResponseDto;
    /**
     * Shareable string ID
     *
     * Same as the Better Auth user id.
     */
    userId: string;
    username: string;
    bio: string;
    avatar: ProfileAvatar | null;
    banner: ProfileBanner | null;
    usernameLastUpdatedAt: string | null;
    createdAt: string;
    updatedAt: string;
};
export namespace ProfileResponseDto {
    export enum customCoverMode {
        ANY = 'any',
        PREFER_YOURS = 'prefer_yours',
        NONE = 'none',
    }
    export enum libraryVisibility {
        PUBLIC = 'public',
        FOLLOWERS = 'followers',
        PRIVATE = 'private',
    }
}

