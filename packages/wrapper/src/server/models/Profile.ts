/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ProfileAvatar } from './ProfileAvatar';
import type { ProfileBanner } from './ProfileBanner';
export type Profile = {
    customCoverMode: Profile.customCoverMode;
    libraryVisibility: Profile.libraryVisibility;
    /**
     * Shareable string ID
     *
     * Same as the Better Auth user id.
     */
    userId: string;
    username: string;
    /**
     * Public profile address (`gamenode.app/:slug`). Null when the username has no latin characters,
     * and unique so two usernames cannot share an address. Wider than the username because NFKD
     * expansion and the `-2` backfill suffix add characters.
     */
    slug: string | null;
    bio: string;
    avatar: ProfileAvatar | null;
    banner: ProfileBanner | null;
    usernameLastUpdatedAt: string | null;
    /**
     * Equipped Guild cosmetic keys; permanent unlocks, independent of supporter status.
     */
    guildTitleKey: string | null;
    guildFrameKey: string | null;
    createdAt: string;
    updatedAt: string;
};
export namespace Profile {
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

